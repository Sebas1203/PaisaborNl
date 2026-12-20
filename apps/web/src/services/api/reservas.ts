// Reservas de catering con la API real: POST /catering guarda la reserva en Supabase, calcula el
// total con los precios de la base y envía los correos (acuse al cliente y aviso al negocio).
// La confirmación se pinta con lo que devolvió la API, guardado en sessionStorage: quien reserva sin
// cuenta no puede leer la reserva de la base. El panel lista y cambia estados con /admin/reservas.
import { normalizarCodigoPostal } from '@/lib/entrega';
import { validarSolicitudCatering } from '@/lib/catering';
import { TIPO_EVENTO_LABELS } from '@/lib/format';
import { ServiceError } from '../errores';
import { lineasReserva, totalesReserva, type ReservasService } from '../reservas';
import type { Reserva, ReservationStatus, TipoEvento } from '../tipos';
import { llamarApi } from './cliente';

const ZONA = 'Europe/Amsterdam';
const CLAVE_ENVIADAS = 'paisabor:reservas-enviadas';
/** Hora orientativa cuando el cliente no la indica (los correos dicen "hora por confirmar") */
const HORA_POR_DEFECTO = '12:00';

interface RespuestaCatering {
  id_pedido: string;
  codigo: string;
  subtotal: string;
  total: string;
  hay_precio_estimado: boolean;
}

const dosCifras = (n: number) => String(n).padStart(2, '0');

/** "2026-12-30" + "18:00" en Ámsterdam -> "2026-12-30T18:00:00+01:00" (con horario de verano) */
export function isoEnAmsterdam(fecha: string, hora: string): string {
  const [anio, mes, dia] = fecha.split('-').map(Number) as [number, number, number];
  const [h, min] = hora.split(':').map(Number) as [number, number];
  const comoUtc = Date.UTC(anio, mes - 1, dia, h, min);
  const partes = new Intl.DateTimeFormat('en-GB', {
    timeZone: ZONA,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(new Date(comoUtc));
  const valor = (tipo: Intl.DateTimeFormatPartTypes) => Number(partes.find((p) => p.type === tipo)?.value);
  const local = Date.UTC(valor('year'), valor('month') - 1, valor('day'), valor('hour'), valor('minute'));
  const desfase = Math.round((local - comoUtc) / 60000);
  const abs = Math.abs(desfase);
  return `${fecha}T${dosCifras(h)}:${dosCifras(min)}:00${desfase < 0 ? '-' : '+'}${dosCifras(Math.floor(abs / 60))}:${dosCifras(abs % 60)}`;
}

function leerEnviadas(): Record<string, Reserva> {
  try {
    return JSON.parse(sessionStorage.getItem(CLAVE_ENVIADAS) ?? '{}') as Record<string, Reserva>;
  } catch {
    return {};
  }
}

function guardarEnviada(reserva: Reserva) {
  try {
    sessionStorage.setItem(CLAVE_ENVIADAS, JSON.stringify({ ...leerEnviadas(), [reserva.id]: reserva }));
  } catch {
    // Sin sessionStorage la reserva sigue guardada en la base; solo no se verá el resumen al recargar
  }
}

// ── Panel: filas de GET /admin/reservas -> Reserva ──────────────────────────

interface FilaReserva {
  id_pedido: string;
  codigo: string;
  estado: string;
  fecha_pedido: string;
  tipo_evento: string | null;
  numero_personas: number | null;
  fecha_evento: string | null;
  hora_por_confirmar: boolean;
  ubicacion_evento: string | null;
  nombre_contacto: string | null;
  email_contacto: string | null;
  telefono_contacto: string | null;
  notas: string | null;
  subtotal: string;
  base: string;
  iva: string;
  total: string;
  items: { slug: string | null; nombre: string; cantidad: number; precio_unitario: string | number; precio_estimado: boolean }[];
}

/** Estado de pedido de la base -> estado de la reserva en el panel */
function estadoReserva(estado: string): ReservationStatus {
  if (estado === 'pendiente') return 'pendiente';
  if (estado === 'cancelado') return 'cancelada';
  if (estado === 'entregado') return 'realizada';
  return 'confirmada';
}

/** La API guarda el nombre del tipo de evento ("Quinceañera"); se recupera su id si es uno conocido */
function tipoEventoDe(texto: string | null): { tipoEvento: TipoEvento; tipoEventoTexto?: string } {
  const id = (Object.keys(TIPO_EVENTO_LABELS) as TipoEvento[]).find((t) => TIPO_EVENTO_LABELS[t] === texto);
  return id ? { tipoEvento: id } : { tipoEvento: 'otro', tipoEventoTexto: texto || undefined };
}

/** Fecha (YYYY-MM-DD) y hora (HH:MM) del evento en Ámsterdam */
function fechaYHora(iso: string): { fecha: string; hora: string } {
  const partes = new Intl.DateTimeFormat('en-GB', {
    timeZone: ZONA,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(new Date(iso));
  const valor = (tipo: Intl.DateTimeFormatPartTypes) => partes.find((p) => p.type === tipo)?.value ?? '';
  return { fecha: `${valor('year')}-${valor('month')}-${valor('day')}`, hora: `${valor('hour')}:${valor('minute')}` };
}

/** "Ámsterdam, 1011 AB" -> ciudad y código postal (si la última parte es un código postal) */
function lugarDe(ubicacion: string | null): { ciudad: string; codigoPostal?: string } {
  const texto = ubicacion?.trim() ?? '';
  const coma = texto.lastIndexOf(',');
  const posibleCp = coma >= 0 ? normalizarCodigoPostal(texto.slice(coma + 1).trim()) : null;
  return posibleCp ? { ciudad: texto.slice(0, coma).trim(), codigoPostal: posibleCp } : { ciudad: texto };
}

function desdeFila(f: FilaReserva): Reserva {
  const cuando = f.fecha_evento ? fechaYHora(f.fecha_evento) : { fecha: '', hora: '' };
  return {
    id: String(f.id_pedido),
    codigo: f.codigo,
    estado: estadoReserva(f.estado),
    creada: f.fecha_pedido,
    ...tipoEventoDe(f.tipo_evento),
    invitados: f.numero_personas ?? 0,
    fecha: cuando.fecha,
    hora: f.hora_por_confirmar || !cuando.hora ? undefined : cuando.hora,
    ...lugarDe(f.ubicacion_evento),
    nombre: f.nombre_contacto ?? '',
    email: f.email_contacto ?? '',
    telefono: f.telefono_contacto || undefined,
    comentarios: f.notas || undefined,
    items: f.items.map((i) => ({
      itemId: i.slug ?? '',
      nombre: i.nombre,
      precioUnit: Number(i.precio_unitario),
      cantidad: i.cantidad,
      precioEstimado: i.precio_estimado,
    })),
    subtotal: Number(f.subtotal),
    base: Number(f.base),
    iva: Number(f.iva),
    total: Number(f.total),
  };
}

export const apiReservasService: ReservasService = {
  async listar() {
    return (await llamarApi<FilaReserva[]>('/admin/reservas')).map(desdeFila);
  },

  async obtener(id) {
    // La confirmación de quien acaba de reservar; el panel trabaja con listar()
    return leerEnviadas()[id] ?? null;
  },

  async cambiarEstado(id, estado) {
    if (estado === 'pendiente') throw new ServiceError('Una reserva no puede volver a pendiente.');
    return desdeFila(await llamarApi<FilaReserva>(`/admin/reservas/${encodeURIComponent(id)}/estado`, { method: 'PATCH', body: { estado } }));
  },

  async crear(datos) {
    const primero = Object.values(validarSolicitudCatering(datos))[0];
    if (primero) throw new ServiceError(primero);
    // Comprueba que todo sigue en el menú (mensaje claro antes de ir a la API)
    const items = lineasReserva(datos.items);
    const codigoPostal = normalizarCodigoPostal(datos.codigoPostal) ?? datos.codigoPostal.trim();
    const hora = datos.hora?.trim() || undefined;

    const respuesta = await llamarApi<RespuestaCatering>('/catering', {
      method: 'POST',
      body: {
        items: datos.items.map(({ id, cantidad }) => ({ tipo: 'menu', slug: id, cantidad })),
        tipo_evento: TIPO_EVENTO_LABELS[datos.tipoEvento],
        numero_personas: datos.invitados,
        fecha_evento: isoEnAmsterdam(datos.fecha, hora ?? HORA_POR_DEFECTO),
        hora_por_confirmar: !hora,
        ubicacion_evento: `${datos.ciudad.trim()}, ${codigoPostal}`,
        nombre: datos.nombre.trim(),
        email: datos.email.trim(),
        telefono: datos.telefono?.trim() || undefined,
        notas: datos.comentarios?.trim() || undefined,
        tipo_entrega: 'domicilio',
      },
    });

    const reserva: Reserva = {
      id: respuesta.codigo,
      codigo: respuesta.codigo,
      estado: 'pendiente',
      creada: new Date().toISOString(),
      tipoEvento: datos.tipoEvento,
      invitados: datos.invitados,
      fecha: datos.fecha,
      hora,
      ciudad: datos.ciudad.trim(),
      codigoPostal,
      nombre: datos.nombre.trim(),
      email: datos.email.trim(),
      telefono: datos.telefono?.trim() || undefined,
      comentarios: datos.comentarios?.trim() || undefined,
      items,
      ...totalesReserva(items),
      // El total que manda es el de la base (precios del momento en el servidor)
      subtotal: Number(respuesta.subtotal),
      total: Number(respuesta.total),
      clienteId: datos.clienteId,
    };
    guardarEnviada(reserva);
    return reserva;
  },
};
