// Reservas de catering: no necesitan cuenta. Si hay sesión, la reserva queda asociada al cliente.
import { TIPOS_ENTREGA } from '@paisabor/shared';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Contexto } from '../app.js';
import { enTransaccion } from '../db.js';
import { correo, EsquemaItems, textoOpcional } from './pedidos.js';

const EsquemaReserva = z.object({
  items: EsquemaItems,
  tipo_evento: z.string().trim().min(1).max(60),
  numero_personas: z.number().int().min(1).max(5000),
  fecha_evento: z.iso.datetime({ offset: true }),
  ubicacion_evento: z.string().trim().min(1).max(200),
  nombre: z.string().trim().min(1).max(120),
  email: correo,
  telefono: textoOpcional(30),
  notas: textoOpcional(1000),
  tipo_entrega: z.enum(TIPOS_ENTREGA).default('domicilio'),
});

export function rutasCatering(app: FastifyInstance, ctx: Contexto) {
  app.post('/catering', { config: { rateLimit: { max: 5, timeWindow: '1 minute' } } }, async (request, reply) => {
    const d = EsquemaReserva.parse(request.body);

    const reserva = await enTransaccion(ctx.db, request.usuario?.id ?? null, async (c) => {
      const { rows } = await c.query(
        `select id_pedido, codigo, subtotal, total, hay_precio_estimado
           from public.crear_pedido_catering(
             p_items            => $1::jsonb,
             p_tipo_evento      => $2::text,
             p_numero_personas  => $3::integer,
             p_fecha_evento     => $4::timestamptz,
             p_ubicacion_evento => $5::text,
             p_nombre           => $6::text,
             p_email            => $7::text,
             p_telefono         => $8::text,
             p_notas            => $9::text,
             p_tipo_entrega     => $10::public.tipo_entrega)`,
        [
          JSON.stringify(d.items), d.tipo_evento, d.numero_personas, d.fecha_evento, d.ubicacion_evento,
          d.nombre, d.email, d.telefono ?? null, d.notas ?? null, d.tipo_entrega,
        ],
      );
      return rows[0];
    });

    return reply.code(201).send(reserva);
  });
}
