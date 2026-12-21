// Panel de administración: pedidos y stock. Todas las rutas exigen es_admin() en la base.
// Pedidos de la tienda: una vez pagados (confirmado) pasan a «en preparación» y después a «entregado»
// (o «recogido» si el cliente lo recoge). Al marcarlo entregado se avisa al cliente por correo.
import { ESTADOS_PEDIDO, TIPOS_AJUSTE_STOCK } from '@paisabor/shared';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Contexto } from '../app.js';
import { exigirAdmin } from '../auth.js';
import { enTransaccion } from '../db.js';
import { ErrorHttp } from '../errores.js';
import { selectPedido } from './consultaPedido.js';
import { EsquemaId } from './pedidos.js';

const EsquemaFiltro = z.object({
  estado: z.enum(ESTADOS_PEDIDO).optional(),
  limite: z.coerce.number().int().min(1).max(500).default(200),
});

const EsquemaCambioEstado = z.object({ estado: z.enum(ESTADOS_PEDIDO) });

interface PedidoAvisado {
  id_pedido: string;
  codigo: string;
  tipo_pedido: string;
  tipo_entrega: 'domicilio' | 'recoger';
  nombre_contacto: string | null;
  email_contacto: string | null;
}

/** Correo al cliente cuando su pedido de la tienda se marca como entregado (o recogido) */
function correoEntregado(p: PedidoAvisado) {
  const recogido = p.tipo_entrega === 'recoger';
  return {
    asunto: recogido ? `Tu pedido ${p.codigo} ya está recogido` : `Tu pedido ${p.codigo} ha sido entregado`,
    texto: [
      `Hola ${p.nombre_contacto ?? ''}:`.replace(' :', ':'),
      '',
      recogido ? `Ya recogiste tu pedido ${p.codigo}. ¡Que lo disfrutes!` : `Tu pedido ${p.codigo} ha sido entregado. ¡Que lo disfrutes!`,
      '',
      'Gracias por tu compra. Si algo no está bien o quieres contarnos qué tal, responde a este correo.',
    ].join('\n'),
  };
}

// Aviso de «preparado»: en recogida, que ya puede pasar; a domicilio, que saldrá pronto
function correoPreparado(p: PedidoAvisado) {
  const recogida = p.tipo_entrega === 'recoger';
  return {
    asunto: recogida ? `Tu pedido ${p.codigo} está listo para recoger` : `Tu pedido ${p.codigo} está listo`,
    texto: [
      `Hola ${p.nombre_contacto ?? ''}:`.replace(' :', ':'),
      '',
      recogida
        ? `Tu pedido ${p.codigo} ya está preparado. Puedes pasar a recogerlo en el día y la franja que elegiste.`
        : `Tu pedido ${p.codigo} ya está preparado y saldrá pronto hacia tu dirección en el día y la franja que elegiste.`,
      '',
      'Si tienes cualquier duda, responde a este correo.',
    ].join('\n'),
  };
}

const AVISOS: Partial<Record<string, (p: PedidoAvisado) => { asunto: string; texto: string }>> = {
  listo: correoPreparado,
  entregado: correoEntregado,
};

const EsquemaAjusteStock = z.object({
  cantidad: z.number().refine((n) => n !== 0, 'La cantidad no puede ser 0'),
  tipo: z.enum(TIPOS_AJUSTE_STOCK),
  nota: z.string().trim().min(1).max(300).optional(),
});

const SELECT_PEDIDO_ADMIN = selectPedido({ conAutor: true });

export function rutasAdmin(app: FastifyInstance, ctx: Contexto) {
  // Pedidos de la tienda (las reservas de catering están en /admin/reservas), más recientes primero,
  // opcionalmente filtrados por estado
  app.get('/admin/pedidos', async (request) => {
    const admin = await exigirAdmin(ctx.db, request);
    const { estado, limite } = EsquemaFiltro.parse(request.query);
    return enTransaccion(ctx.db, admin.id, async (c) => {
      const { rows } = await c.query(
        `${SELECT_PEDIDO_ADMIN}
          where p.tipo_pedido = 'normal' and ($1::text is null or e.codigo = $1)
          order by p.fecha_pedido desc
          limit $2`,
        [estado ?? null, limite],
      );
      return rows;
    });
  });

  // Detalle de un pedido para el panel (misma forma que la lista)
  app.get('/admin/pedidos/:id', async (request) => {
    const admin = await exigirAdmin(ctx.db, request);
    const { id } = EsquemaId.parse(request.params);
    const pedido = await enTransaccion(ctx.db, admin.id, async (c) => {
      const { rows } = await c.query(`${SELECT_PEDIDO_ADMIN} where p.id_pedido = $1`, [id]);
      return rows[0];
    });
    if (!pedido) throw new ErrorHttp(404, 'Pedido no encontrado');
    return pedido;
  });

  // Cambiar el estado de un pedido. Las transiciones válidas y el descuento de stock los hace la base.
  app.patch('/admin/pedidos/:id/estado', async (request) => {
    const admin = await exigirAdmin(ctx.db, request);
    const { id } = EsquemaId.parse(request.params);
    const { estado } = EsquemaCambioEstado.parse(request.body);
    const pedido = await enTransaccion(ctx.db, admin.id, async (c) => {
      const { rows } = await c.query<PedidoAvisado>(
        `update public.pedido
            set id_estado_pedido = (select id_estado_pedido from public.estado_pedido where codigo = $2)
          where id_pedido = $1
          returning id_pedido, codigo, tipo_pedido, tipo_entrega, nombre_contacto, email_contacto`,
        [id, estado],
      );
      return rows[0];
    });
    if (!pedido) throw new ErrorHttp(404, 'Pedido no encontrado');

    // Aviso al cliente (después de guardar: un correo que falla no deshace el cambio). Las reservas de
    // catering tienen sus propios avisos en /admin/reservas.
    const redactar = AVISOS[estado];
    if (redactar && pedido.tipo_pedido === 'normal' && pedido.email_contacto) {
      const aviso = redactar(pedido);
      await ctx.correo.enviar(pedido.email_contacto, aviso.asunto, aviso.texto, { responderA: ctx.config.EMAIL_AVISOS });
    }
    return { id_pedido: pedido.id_pedido, codigo: pedido.codigo, estado };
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
