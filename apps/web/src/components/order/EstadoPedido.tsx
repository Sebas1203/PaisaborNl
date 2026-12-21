import { API_ACTIVA } from '@/config/api';
import { flujoDe } from '@/lib/pedidos';
import { formatFechaHora, ORDER_STATUS_LABELS } from '@/lib/format';
import type { CambioEstado, PedidoPublico } from '@/services';
import type { DeliveryMethod, OrderStatus } from '@/types';

// Etiqueta de estado y línea de estados de un pedido (cliente y admin).

const COLORES: Record<OrderStatus, string> = {
  pendiente: 'bg-tertiary-fixed text-on-tertiary-fixed',
  confirmado: 'bg-secondary-fixed text-on-secondary-fixed',
  en_preparacion: 'bg-secondary-fixed text-on-secondary-fixed',
  listo: 'bg-primary-fixed text-on-primary-fixed',
  enviado: 'bg-primary-fixed text-on-primary-fixed',
  entregado: 'bg-surface-container-highest text-primary',
  cancelado: 'bg-error-container text-on-error-container',
};

/**
 * Nombre del estado para el cliente y el panel. Con pagos reales (API) un pedido solo se confirma al
 * pagarse, así que «confirmado» se muestra como «Pagado»; un pedido para recoger termina «Recogido».
 */
export function etiquetaEstado(estado: OrderStatus, entrega?: DeliveryMethod): string {
  if (estado === 'confirmado' && API_ACTIVA) return 'Pagado';
  if (estado === 'entregado' && entrega === 'recogida') return 'Recogido';
  return ORDER_STATUS_LABELS[estado];
}

export function EstadoBadge({ estado, entrega }: { estado: OrderStatus; entrega?: DeliveryMethod }) {
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-label font-semibold whitespace-nowrap ${COLORES[estado]}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70" />
      {etiquetaEstado(estado, entrega)}
    </span>
  );
}

/**
 * Pasos del pedido: los completados con su fecha, el actual resaltado y los siguientes en gris.
 * Un paso cuenta como hecho si el pedido ya llegó a él o lo pasó, aunque no tenga fecha (los pedidos
 * antiguos solo guardaban el estado actual).
 */
export function LineaEstados({ pedido }: { pedido: Pick<PedidoPublico, 'estado' | 'entrega' | 'historial'> }) {
  const fechaDe = (estado: OrderStatus) => [...pedido.historial].reverse().find((h) => h.estado === estado)?.fecha;
  const cancelado = pedido.estado === 'cancelado';
  const flujo = flujoDe(pedido.entrega);
  const pasos: OrderStatus[] = cancelado ? pedido.historial.map((h) => h.estado) : flujo;
  const posicion = flujo.indexOf(pedido.estado);
  const ultimo = flujo[flujo.length - 1];

  return (
    <ol className="relative space-y-5">
      {pasos.map((paso, i) => {
        const fecha = fechaDe(paso);
        const hecho = cancelado || posicion < 0 ? Boolean(fecha) : i <= posicion;
        // El último paso (entregado o recogido) ya no se resalta como «en curso»: está terminado
        const actual = paso === pedido.estado && paso !== ultimo;
        return (
          <li key={`${paso}-${i}`} className="flex items-start gap-4">
            <span
              className={`mt-0.5 w-7 h-7 shrink-0 rounded-full flex items-center justify-center ${
                paso === 'cancelado'
                  ? 'bg-error text-on-error'
                  : actual
                    ? 'bg-secondary text-on-secondary ring-4 ring-secondary/20'
                    : hecho
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-high text-outline'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">
                {paso === 'cancelado' ? 'close' : hecho ? 'check' : 'radio_button_unchecked'}
              </span>
            </span>
            <div>
              <p className={`font-headline font-bold text-sm ${hecho ? 'text-primary' : 'text-outline'}`}>
                {/* En la línea, el primer paso es el registro del pedido (en la etiqueta sigue siendo «Pendiente») */}
                {paso === 'pendiente' ? 'Pedido registrado' : etiquetaEstado(paso, pedido.entrega)}
              </p>
              <p className="text-xs text-on-surface-variant">{fecha ? formatFechaHora(fecha) : hecho ? 'Hecho' : 'Pendiente'}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** Historial completo de cambios (estado, fecha y hora, quién) */
export function HistorialEstados({ historial }: { historial: CambioEstado[] }) {
  return (
    <ul className="divide-y divide-surface-container">
      {[...historial].reverse().map((cambio, i) => (
        <li key={`${cambio.estado}-${i}`} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <EstadoBadge estado={cambio.estado} />
          <span className="text-on-surface-variant">
            {formatFechaHora(cambio.fecha)} · {cambio.por}
          </span>
        </li>
      ))}
    </ul>
  );
}
