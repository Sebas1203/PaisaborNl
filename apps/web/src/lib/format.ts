import type { ReservationStatus, TipoEvento } from '@/services/tipos';
import type { OrderStatus } from '@/types';

// "€ 17,00". Es el formato de nl-NL; es-NL formatearía "17,00 €".
const EUR = new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR' });

export function formatEUR(amount: number): string {
  return EUR.format(amount);
}

/** Texto que acompaña a los precios: el catálogo ya incluye el IVA (BTW) */
export const IVA_INCLUIDO = 'IVA 9% incluido';

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pendiente: 'Pendiente',
  confirmado: 'Confirmado',
  en_preparacion: 'En preparación',
  listo: 'Preparado',
  enviado: 'Enviado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
};

export const RESERVATION_STATUS_LABELS: Record<ReservationStatus, string> = {
  pendiente: 'Pendiente',
  confirmada: 'Confirmada',
  cancelada: 'Cancelada',
  realizada: 'Realizada',
};

export const TIPO_EVENTO_LABELS: Record<TipoEvento, string> = {
  cumpleanos: 'Cumpleaños',
  familiar: 'Reunión familiar',
  boda: 'Boda',
  corporativo: 'Evento empresarial',
  cultural: 'Evento cultural',
  concierto: 'Concierto',
  institucional: 'Evento institucional',
  otro: 'Otro',
};

/** "9 nov 2026, 14:05" a partir de una fecha ISO con hora */
export function formatFechaHora(iso: string): string {
  return new Date(iso).toLocaleString('es-ES', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function formatFecha(iso: string): string {
  return new Date(`${iso}T12:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
}

/** "330 ml · Refresco envasado." — volumen y descripción del ítem, lo que exista */
export const textoDescripcion = (item: { volumen?: string; descripcion?: string }) =>
  [item.volumen, item.descripcion].filter(Boolean).join(' · ');
