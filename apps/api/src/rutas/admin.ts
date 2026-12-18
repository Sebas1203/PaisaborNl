// Panel de administración: pedidos y stock. Todas las rutas exigen es_admin() en la base.
import { ESTADOS_PEDIDO, TIPOS_AJUSTE_STOCK } from '@paisabor/shared';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Contexto } from '../app.js';
import { exigirAdmin } from '../auth.js';
import { enTransaccion } from '../db.js';
import { ErrorHttp } from '../errores.js';
import { EsquemaId } from './pedidos.js';

const EsquemaFiltro = z.object({
  estado: z.enum(ESTADOS_PEDIDO).optional(),
  limite: z.coerce.number().int().min(1).max(200).default(50),
});

const EsquemaCambioEstado = z.object({ estado: z.enum(ESTADOS_PEDIDO) });

const EsquemaAjusteStock = z.object({
  cantidad: z.number().refine((n) => n !== 0, 'La cantidad no puede ser 0'),
  tipo: z.enum(TIPOS_AJUSTE_STOCK),
  nota: z.string().trim().min(1).max(300).optional(),
});

export function rutasAdmin(app: FastifyInstance, ctx: Contexto) {
  // Lista de pedidos y reservas, opcionalmente filtrada por estado
  app.get('/admin/pedidos', async (request) => {
    const admin = await exigirAdmin(ctx.db, request);
    const { estado, limite } = EsquemaFiltro.parse(request.query);
    return enTransaccion(ctx.db, admin.id, async (c) => {
      const { rows } = await c.query(
        `select p.id_pedido, p.codigo, e.codigo as estado, p.tipo_pedido, p.tipo_entrega,
                p.nombre_contacto, p.email_contacto, p.telefono_contacto, p.total,
                p.hay_precio_estimado, p.fecha_evento, p.notas, p.notas_internas, p.fecha_pedido
           from public.pedido p join public.estado_pedido e using (id_estado_pedido)
          where $1::text is null or e.codigo = $1
          order by p.fecha_pedido desc
          limit $2`,
        [estado ?? null, limite],
      );
      return rows;
    });
  });

  // Cambiar el estado de un pedido. Las transiciones válidas y el descuento de stock los hace la base.
  app.patch('/admin/pedidos/:id/estado', async (request) => {
    const admin = await exigirAdmin(ctx.db, request);
    const { id } = EsquemaId.parse(request.params);
    const { estado } = EsquemaCambioEstado.parse(request.body);
    const pedido = await enTransaccion(ctx.db, admin.id, async (c) => {
      const { rows } = await c.query(
        `update public.pedido
            set id_estado_pedido = (select id_estado_pedido from public.estado_pedido where codigo = $2)
          where id_pedido = $1
          returning id_pedido, codigo`,
        [id, estado],
      );
      return rows[0];
    });
    if (!pedido) throw new ErrorHttp(404, 'Pedido no encontrado');
    return { ...pedido, estado };
  });

  // Ajustar el stock de un producto (compra, merma o ajuste manual)
  app.post('/admin/productos/:id/stock', async (request) => {
    const admin = await exigirAdmin(ctx.db, request);
    const { id } = EsquemaId.parse(request.params);
    const { cantidad, tipo, nota } = EsquemaAjusteStock.parse(request.body);
    return enTransaccion(ctx.db, admin.id, async (c) => {
      const { rows } = await c.query(
        `select id_producto, slug, nombre, stock, estado
           from public.admin_ajustar_stock($1::integer, $2::numeric, $3::text, $4::text)`,
        [id, cantidad, tipo, nota ?? null],
      );
      return rows[0];
    });
  });
}
