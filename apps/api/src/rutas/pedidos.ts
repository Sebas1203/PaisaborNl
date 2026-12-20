// Pedidos de la tienda: crear, ver los míos, cancelar y la consulta pública (número + correo).
import { TIPOS_ENTREGA, TIPOS_ITEM } from '@paisabor/shared';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Contexto } from '../app.js';
import { exigirUsuario } from '../auth.js';
import { enTransaccion } from '../db.js';
import { ErrorHttp } from '../errores.js';

// ── Esquemas de entrada ──────────────────────────────────────────────────────
export const EsquemaItems = z
  .array(
    z.object({
      tipo: z.enum(TIPOS_ITEM),
      slug: z.string().trim().min(1).max(100),
      cantidad: z.number().int().min(1).max(1000),
    }),
  )
  .min(1)
  .max(50);

export const textoOpcional = (maximo: number) => z.string().trim().min(1).max(maximo).optional();
// El correo se guarda siempre en minúsculas (la consulta pública lo compara así)
export const correo = z.string().trim().toLowerCase().pipe(z.email());

const EsquemaNuevoPedido = z.object({
  items: EsquemaItems,
  tipo_entrega: z.enum(TIPOS_ENTREGA),
  id_sede: z.number().int().positive().optional(),
  nombre: textoOpcional(120),
  telefono: textoOpcional(30),
  email: correo.optional(),
  direccion: textoOpcional(200),
  codigo_postal: textoOpcional(10),
  ciudad: textoOpcional(100),
  fecha_entrega: z.iso.date().optional(),
  hora_entrega: z.iso.time({ precision: -1 }).optional(), // HH:MM
  notas: textoOpcional(500),
});

export const EsquemaId = z.object({ id: z.coerce.number().int().positive() });

// Número de pedido + correo: con esto se identifica un pedido sin cuenta (seguimiento y pagos)
export const EsquemaConsulta = z.object({
  codigo: z.string().trim().min(1).max(20),
  email: correo,
});

// ── Rutas ────────────────────────────────────────────────────────────────────
export function rutasPedidos(app: FastifyInstance, ctx: Contexto) {
  // Crear un pedido, con o sin cuenta. Precios, IVA, envío, stock y código los decide la base
  // (crear_pedido). Sin sesión, nombre y correo son obligatorios: lo comprueba la base.
  app.post('/pedidos', { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } }, async (request, reply) => {
    const d = EsquemaNuevoPedido.parse(request.body);

    const pedido = await enTransaccion(ctx.db, request.usuario?.id ?? null, async (c) => {
      const { rows } = await c.query(
        `select id_pedido, codigo, subtotal, base, iva, total, hay_precio_estimado
           from public.crear_pedido(
             p_items         => $1::jsonb,
             p_tipo_entrega  => $2::public.tipo_entrega,
             p_id_sede       => $3::integer,
             p_nombre        => $4::text,
             p_telefono      => $5::text,
             p_email         => $6::text,
             p_direccion     => $7::text,
             p_codigo_postal => $8::text,
             p_ciudad        => $9::text,
             p_fecha_entrega => $10::date,
             p_hora_entrega  => $11::time,
             p_notas         => $12::text)`,
        [
          JSON.stringify(d.items), d.tipo_entrega, d.id_sede ?? null, d.nombre ?? null, d.telefono ?? null,
          d.email ?? null, d.direccion ?? null, d.codigo_postal ?? null, d.ciudad ?? null,
          d.fecha_entrega ?? null, d.hora_entrega ?? null, d.notas ?? null,
        ],
      );
      return rows[0];
    });

    return reply.code(201).send(pedido);
  });

  // Mis pedidos (los más recientes primero)
  app.get('/pedidos', async (request) => {
    const usuario = exigirUsuario(request);
    return enTransaccion(ctx.db, usuario.id, async (c) => {
      const { rows } = await c.query(
        `select p.id_pedido, p.codigo, e.codigo as estado, p.tipo_pedido, p.tipo_entrega,
                p.total, p.hay_precio_estimado, p.fecha_pedido
           from public.pedido p
           join public.estado_pedido e using (id_estado_pedido)
          where p.id_info_usuario = public.mi_info_usuario_id()
          order by p.fecha_pedido desc
          limit 100`,
      );
      return rows;
    });
  });

  // Detalle de uno de mis pedidos, con sus líneas
  app.get('/pedidos/:id', async (request) => {
    const usuario = exigirUsuario(request);
    const { id } = EsquemaId.parse(request.params);
    const pedido = await enTransaccion(ctx.db, usuario.id, async (c) => {
      const { rows } = await c.query(
        `select p.id_pedido, p.codigo, e.codigo as estado, p.tipo_pedido, p.tipo_entrega, p.id_sede,
                p.nombre_contacto, p.email_contacto, p.telefono_contacto, p.notas,
                p.subtotal, p.base, p.iva, p.total, p.hay_precio_estimado, p.fecha_pedido,
                coalesce((select jsonb_agg(jsonb_build_object(
                            'nombre', d.nombre, 'cantidad', d.cantidad, 'precio_unitario', d.precio_unitario,
                            'subtotal', d.subtotal, 'precio_estimado', d.precio_estimado) order by d.nombre)
                            from public.detalle_pedido d where d.id_pedido = p.id_pedido), '[]') as items
           from public.pedido p
           join public.estado_pedido e using (id_estado_pedido)
          where p.id_pedido = $1 and p.id_info_usuario = public.mi_info_usuario_id()`,
        [id],
      );
      return rows[0];
    });
    if (!pedido) throw new ErrorHttp(404, 'Pedido no encontrado');
    return pedido;
  });

  // Cancelar uno de mis pedidos (solo si sigue pendiente; lo comprueba cancelar_pedido)
  app.post('/pedidos/:id/cancelar', async (request) => {
    const usuario = exigirUsuario(request);
    const { id } = EsquemaId.parse(request.params);
    return enTransaccion(ctx.db, usuario.id, async (c) => {
      const { rows } = await c.query('select id_pedido, codigo from public.cancelar_pedido($1)', [id]);
      return { ...rows[0], estado: 'cancelado' };
    });
  });

  // Consulta pública del estado de un pedido o reserva, sin cuenta (número + correo).
  // Es POST para que el correo no quede en las URL ni en los logs; con límite contra la fuerza bruta.
  app.post('/seguimiento', { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } }, async (request) => {
    const { codigo, email } = EsquemaConsulta.parse(request.body);
    const pedido = await enTransaccion(ctx.db, null, async (c) => {
      const { rows } = await c.query<{ pedido: Record<string, unknown> | null }>(
        'select public.obtener_pedido_publico($1, $2) as pedido',
        [codigo, email],
      );
      return rows[0]?.pedido ?? null;
    });
    if (!pedido) throw new ErrorHttp(404, 'No encontramos un pedido con ese número y correo');

    // La función devuelve la fila completa: fuera los datos internos antes de responder
    delete pedido.notas_internas;
    delete pedido.id_info_usuario;
    return pedido;
  });
}
