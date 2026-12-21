// Panel de administración: reservas de catering (pedidos con tipo_pedido = 'catering').
// El panel trabaja con cuatro estados (pendiente, confirmada, realizada, cancelada); aquí se
// traducen a los estados de pedido de la base y se validan las transiciones.
import type { FastifyInstance } from 'fastify';
import type pg from 'pg';
import { z } from 'zod';
import type { Contexto } from '../app.js';
import { exigirAdmin } from '../auth.js';
import { enTransaccion } from '../db.js';
import { ErrorHttp } from '../errores.js';
import { euros, fechaLarga } from './catering.js';
import { EsquemaId } from './pedidos.js';

/** Estado del panel -> estado de pedido en la base */
const A_BASE = { confirmada: 'confirmado', realizada: 'entregado', cancelada: 'cancelado' } as const;
type EstadoPanel = keyof typeof A_BASE;

/** Desde qué estados de la base se puede pasar a cada estado del panel */
const DESDE: Record<EstadoPanel, string[]> = {
  confirmada: ['pendiente'],
  realizada: ['confirmado', 'en_preparacion', 'listo', 'enviado'],
  cancelada: ['pendiente', 'confirmado', 'en_preparacion', 'listo', 'enviado'],
};

/** Estado de la base tal como lo nombra el panel (para los mensajes de error) */
const COMO_PANEL: Record<string, string> = {
  pendiente: 'pendiente',
  confirmado: 'confirmada',
  en_preparacion: 'confirmada',
  listo: 'confirmada',
  enviado: 'confirmada',
  entregado: 'realizada',
  cancelado: 'cancelada',
};

const EsquemaCambio =z.object({ estado: z.enum(['confirmada', 'realizada', 'cancelada']) });

const SELECT_RESERVAS = `
  select p.id_pedido, p.codigo, e.codigo as estado, p.fecha_pedido, p.tipo_evento, p.numero_personas,
         p.fecha_evento, p.hora_por_confirmar, p.ubicacion_evento, p.nombre_contacto, p.email_contacto,
         p.telefono_contacto, p.notas, p.subtotal, p.base, p.iva, p.total, p.hay_precio_estimado,
         coalesce((
           select json_agg(json_build_object(
                    'slug', coalesce(m.slug, pr.slug), 'nombre', d.nombre, 'cantidad', d.cantidad,
                    'precio_unitario', d.precio_unitario, 'precio_estimado', d.precio_estimado)
                  order by d.id_detalle_pedido)
             from public.detalle_pedido d
             left join public.menu m on m.id_menu = d.id_menu
             left join public.producto pr on pr.id_producto = d.id_producto
            where d.id_pedido = p.id_pedido), '[]'::json) as items
    from public.pedido p join public.estado_pedido e using (id_estado_pedido)
   where p.tipo_pedido = 'catering'`;

interface FilaReserva {
  codigo: string;
  tipo_evento: string | null;
  numero_personas: number | null;
  fecha_evento: string | Date;
  hora_por_confirmar: boolean;
  ubicacion_evento: string | null;
  nombre_contacto: string | null;
  email_contacto: string;
  total: string;
  hay_precio_estimado: boolean;
  items: { nombre: string; cantidad: number; precio_unitario: string | number; precio_estimado: boolean }[];
}

async function leerReserva(c: pg.PoolClient, id: number) {
  const { rows } = await c.query<FilaReserva>(`${SELECT_RESERVAS} and p.id_pedido = $1`, [id]);
  return rows[0]!;
}

// ── Avisos al cliente ────────────────────────────────────────────────────────

const fechaDe = (r: FilaReserva) => fechaLarga(new Date(r.fecha_evento).toISOString(), !r.hora_por_confirmar);

function correoConfirmada(r: FilaReserva) {
  const platos = r.items
    .map((l) => `  - ${l.cantidad} × ${l.nombre} (${euros(l.precio_unitario)} c/u${l.precio_estimado ? ', precio provisional' : ''})`)
    .join('\n');
  return {
    asunto: `Tu reserva de catering ${r.codigo} está confirmada`,
    texto: [
      `Hola ${r.nombre_contacto ?? ''}:`.replace(' :', ':'),
      '',
      'Hemos confirmado tu reserva de catering. ¡Gracias por confiar en nosotros!',
      '',
      `Código: ${r.codigo}`,
      `Evento: ${r.tipo_evento ?? 'catering'}${r.numero_personas ? `, ${r.numero_personas} personas` : ''}`,
      `Fecha: ${fechaDe(r)}`,
      ...(r.ubicacion_evento ? [`Lugar: ${r.ubicacion_evento}`] : []),
      '',
      'Platos:',
      platos,
      '',
      `Total${r.hay_precio_estimado ? ' estimado' : ''}: ${euros(r.total)} (IVA incluido)`,
      ...(r.hay_precio_estimado ? ['', 'Algunos precios son provisionales; te confirmaremos el total final antes del evento.'] : []),
      ...(r.hora_por_confirmar ? ['', 'Te escribiremos para acordar la hora del evento.'] : []),
      '',
      'Si necesitas cambiar algo, responde a este correo.',
    ].join('\n'),
  };
}

function correoCancelada(r: FilaReserva) {
  return {
    asunto: `Tu reserva de catering ${r.codigo} ha sido cancelada`,
    texto: [
      `Hola ${r.nombre_contacto ?? ''}:`.replace(' :', ':'),
      '',
      `Tu reserva de catering ${r.codigo} para el ${fechaDe(r)} ha sido cancelada.`,
      '',
      'Si no esperabas este mensaje o quieres hacer una nueva solicitud, responde a este correo y lo vemos contigo.',
    ].join('\n'),
  };
}

function correoRealizada(r: FilaReserva) {
  return {
    asunto: `Gracias por celebrar con nosotros: reserva ${r.codigo}`,
    texto: [
      `Hola ${r.nombre_contacto ?? ''}:`.replace(' :', ':'),
      '',
      `Tu reserva de catering ${r.codigo} del ${fechaDe(r)} ya está completada.`,
      '',
      'Gracias por dejarnos ser parte de tu evento. Esperamos que tú y tus invitados hayáis disfrutado de la comida.',
      '',
      'Si quieres contarnos qué tal fue o preparar tu próximo evento, responde a este correo.',
    ].join('\n'),
  };
}

const AVISOS: Record<EstadoPanel, (r: FilaReserva) => { asunto: string; texto: string }> = {
  confirmada: correoConfirmada,
  realizada: correoRealizada,
  cancelada: correoCancelada,
};

// Inicio del día de hoy en Ámsterdam (para separar los eventos próximos de los pasados)
const HOY_EN_AMSTERDAM = "(date_trunc('day', now() at time zone 'Europe/Amsterdam') at time zone 'Europe/Amsterdam')";

export function rutasReservas(app: FastifyInstance, ctx: Contexto) {
  // Todas las reservas de catering: primero los eventos de hoy en adelante, el más próximo arriba;
  // después los ya pasados, el más reciente primero. «Hoy» es el día en Ámsterdam.
  app.get('/admin/reservas', async (request) => {
    const admin = await exigirAdmin(ctx.db, request);
    return enTransaccion(ctx.db, admin.id, async (c) => {
      const { rows } = await c.query(`${SELECT_RESERVAS}
          order by p.fecha_evento < ${HOY_EN_AMSTERDAM},
                   case when p.fecha_evento >= ${HOY_EN_AMSTERDAM} then p.fecha_evento end asc,
                   p.fecha_evento desc, p.id_pedido desc
          limit 500`);
      return rows;
    });
  });

  // Confirmar, marcar como realizada o cancelar una reserva. Devuelve la reserva actualizada.
  app.patch('/admin/reservas/:id/estado', async (request) => {
    const admin = await exigirAdmin(ctx.db, request);
    const { id } = EsquemaId.parse(request.params);
    const { estado } = EsquemaCambio.parse(request.body);
    const reserva = await enTransaccion(ctx.db, admin.id, async (c) => {
      const { rows } = await c.query<{ estado: string }>(
        `select e.codigo as estado
           from public.pedido p join public.estado_pedido e using (id_estado_pedido)
          where p.id_pedido = $1 and p.tipo_pedido = 'catering'
          for update of p`,
        [id],
      );
      const actual = rows[0];
      if (!actual) throw new ErrorHttp(404, 'Reserva no encontrada');
      if (!DESDE[estado].includes(actual.estado)) {
        throw new ErrorHttp(409, `La reserva ya está ${COMO_PANEL[actual.estado] ?? actual.estado} y no se puede marcar como ${estado}.`);
      }
      await c.query(
        `update public.pedido
            set id_estado_pedido = (select id_estado_pedido from public.estado_pedido where codigo = $2)
          where id_pedido = $1`,
        [id, A_BASE[estado]],
      );
      return leerReserva(c, id);
    });

    // Aviso al cliente (después de guardar: un correo que falla no deshace el cambio)
    const aviso = AVISOS[estado](reserva);
    await ctx.correo.enviar(reserva.email_contacto, aviso.asunto, aviso.texto, { responderA: ctx.config.EMAIL_AVISOS });
    return reserva;
  });
}
