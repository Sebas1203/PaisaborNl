// Reservas de catering: no necesitan cuenta. Si hay sesión, la reserva queda asociada al cliente.
// Al crearla se envían dos correos: acuse al cliente y aviso al negocio (EMAIL_AVISOS).
import { TIPOS_ENTREGA, type TipoEntrega } from '@paisabor/shared';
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
  // El cliente no indicó hora: se guarda una orientativa y los correos muestran solo el día
  hora_por_confirmar: z.boolean().default(false),
});

type DatosReserva = z.infer<typeof EsquemaReserva>;

interface ReservaCreada {
  id_pedido: string;
  codigo: string;
  subtotal: string;
  total: string;
  hay_precio_estimado: boolean;
}

interface LineaReserva {
  nombre: string;
  cantidad: number;
  precio_unitario: string;
  precio_estimado: boolean;
}

// ── Texto de los correos ─────────────────────────────────────────────────────

const ZONA = 'Europe/Amsterdam';
export const euros = (valor: string | number) =>
  new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(Number(valor));
export const fechaLarga = (iso: string, conHora: boolean) =>
  new Intl.DateTimeFormat('es-ES', { dateStyle: 'full', ...(conHora ? { timeStyle: 'short' as const } : {}), timeZone: ZONA }).format(
    new Date(iso),
  ) + (conHora ? '' : ' (hora por confirmar)');
const ENTREGA: Record<TipoEntrega, string> = { domicilio: 'Entrega en el lugar del evento', recoger: 'Recogida en tienda' };

function resumen(d: DatosReserva, reserva: ReservaCreada, lineas: LineaReserva[]): string {
  const platos = lineas
    .map((l) => `  - ${l.cantidad} × ${l.nombre} (${euros(l.precio_unitario)} c/u${l.precio_estimado ? ', precio provisional' : ''})`)
    .join('\n');
  return [
    `Código: ${reserva.codigo}`,
    `Evento: ${d.tipo_evento}, ${d.numero_personas} ${d.numero_personas === 1 ? 'persona' : 'personas'}`,
    `Fecha: ${fechaLarga(d.fecha_evento, !d.hora_por_confirmar)}`,
    `Lugar: ${d.ubicacion_evento}`,
    `Entrega: ${ENTREGA[d.tipo_entrega]}`,
    '',
    'Platos:',
    platos,
    '',
    `Total${reserva.hay_precio_estimado ? ' estimado' : ''}: ${euros(reserva.total)} (IVA incluido)`,
  ].join('\n');
}

function correoCliente(d: DatosReserva, reserva: ReservaCreada, lineas: LineaReserva[]) {
  return {
    asunto: `Hemos recibido tu solicitud de catering ${reserva.codigo}`,
    texto: [
      `Hola ${d.nombre}:`,
      '',
      'Hemos recibido tu solicitud de catering. Todavía no está confirmada: la revisamos y te escribimos para confirmarla.',
      '',
      resumen(d, reserva, lineas),
      ...(reserva.hay_precio_estimado ? ['', 'Algunos precios son provisionales; te confirmaremos el total final.'] : []),
      '',
      'Si necesitas cambiar algo, responde a este correo.',
      '',
      '¡Gracias!',
    ].join('\n'),
  };
}

function correoAviso(d: DatosReserva, reserva: ReservaCreada, lineas: LineaReserva[], webUrl: string) {
  return {
    asunto: `Nueva reserva de catering ${reserva.codigo}: ${d.tipo_evento}, ${d.numero_personas} personas`,
    texto: [
      'Ha entrado una nueva solicitud de catering.',
      '',
      resumen(d, reserva, lineas),
      '',
      'Cliente:',
      `  Nombre: ${d.nombre}`,
      `  Correo: ${d.email}`,
      `  Teléfono: ${d.telefono ?? 'no indicado'}`,
      ...(d.notas ? ['', 'Notas del cliente:', d.notas] : []),
      '',
      `Panel de reservas: ${webUrl}/admin/reservas`,
      'Si respondes a este correo, la respuesta le llega al cliente.',
    ].join('\n'),
  };
}

// ── Ruta ─────────────────────────────────────────────────────────────────────

export function rutasCatering(app: FastifyInstance, ctx: Contexto) {
  app.post('/catering', { config: { rateLimit: { max: 5, timeWindow: '1 minute' } } }, async (request, reply) => {
    const d = EsquemaReserva.parse(request.body);

    const { reserva, lineas } = await enTransaccion(ctx.db, request.usuario?.id ?? null, async (c) => {
      const { rows } = await c.query<ReservaCreada>(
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
      const creada = rows[0]!;
      if (d.hora_por_confirmar) {
        await c.query('update public.pedido set hora_por_confirmar = true where id_pedido = $1', [creada.id_pedido]);
      }
      const detalle = await c.query<LineaReserva>(
        `select nombre, cantidad, precio_unitario, precio_estimado
           from public.detalle_pedido where id_pedido = $1 order by id_detalle_pedido`,
        [creada.id_pedido],
      );
      return { reserva: creada, lineas: detalle.rows };
    });

    // Los correos nunca hacen fallar la reserva (ya está guardada): Correo registra los errores.
    const cliente = correoCliente(d, reserva, lineas);
    const envios = [ctx.correo.enviar(d.email, cliente.asunto, cliente.texto, { responderA: ctx.config.EMAIL_AVISOS })];
    if (ctx.config.EMAIL_AVISOS) {
      const aviso = correoAviso(d, reserva, lineas, ctx.config.WEB_URL);
      envios.push(ctx.correo.enviar(ctx.config.EMAIL_AVISOS, aviso.asunto, aviso.texto, { responderA: d.email }));
    } else {
      request.log.warn({ codigo: reserva.codigo }, 'Reserva sin aviso al negocio: falta EMAIL_AVISOS');
    }
    await Promise.all(envios);

    return reply.code(201).send(reserva);
  });
}
