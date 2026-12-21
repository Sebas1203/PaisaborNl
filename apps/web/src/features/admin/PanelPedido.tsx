'use client';

import { useState } from 'react';
import { EstadoBadge, HistorialEstados, LineaEstados } from '@/components/order/EstadoPedido';
import { ResumenPedido } from '@/components/order/ResumenPedido';
import { AvisoError } from '@/components/ui/Estados';
import { ConfirmDialog } from '@/components/ui/Modal';
import { DatosEntrega } from '@/components/order/DatosEntrega';
import { PagoDePrueba } from '@/components/order/PagoDePrueba';
import { API_ACTIVA } from '@/config/api';
import { formatFechaHora, ORDER_STATUS_LABELS } from '@/lib/format';
import { envioDe, lineasGuardadasConItem, puedeCancelar, siguienteEstado } from '@/lib/pedidos';
import { useAuth } from '@/providers/AuthProvider';
import { mensajeDeError, pedidosAdminService, type EstadoPago, type Pedido } from '@/services';
import type { OrderStatus } from '@/types';
import { botonPeligro, botonPrimario } from './ui';

// Detalle de pedido del admin: ítems con base e IVA, avance de estado en orden, cancelación e historial.
// Con la API, el pedido se confirma solo cuando el cliente paga con Mollie; después la administradora
// lo pasa a «en preparación», «preparado» y «entregado» (o recogido); con los dos últimos el cliente
// recibe un correo.

const PAGO: Record<Exclude<EstadoPago, 'simulado'>, string> = {
  pendiente: 'Pendiente de pago',
  pagado: 'Pagado con Mollie (modo de pruebas)',
  fallido: 'Pago fallido',
  expirado: 'Pago caducado',
  cancelado: 'Pago cancelado',
  reembolsado: 'Reembolsado',
};

/** Texto del botón que avanza el pedido al siguiente estado */
function textoAvanzar(siguiente: OrderStatus, pedido: Pedido): string {
  if (siguiente === 'en_preparacion') return 'Empezar a preparar';
  if (siguiente === 'listo') return 'Marcar como preparado';
  if (siguiente === 'entregado') return pedido.entrega === 'recogida' ? 'Marcar como recogido' : 'Marcar como entregado';
  if (siguiente === 'confirmado') return 'Confirmar pedido';
  return `Pasar a «${ORDER_STATUS_LABELS[siguiente]}»`;
}
export function PanelPedido({ pedido, onActualizado, onCerrar }: { pedido: Pedido; onActualizado: (p: Pedido) => void; onCerrar: () => void }) {
  const { user } = useAuth();
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmarCancelar, setConfirmarCancelar] = useState(false);
  const [confirmarEntrega, setConfirmarEntrega] = useState(false);
  // Con pagos reales, un pedido pendiente espera al pago: no se confirma a mano
  const esperandoPago = API_ACTIVA && pedido.estado === 'pendiente';
  const siguiente = esperandoPago ? null : siguienteEstado(pedido);
  const recogida = pedido.entrega === 'recogida';
  const por = user?.nombre ?? 'Admin';

  async function ejecutar(accion: () => Promise<Pedido>) {
    setProcesando(true);
    setError(null);
    try {
      onActualizado(await accion());
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      setProcesando(false);
      setConfirmarCancelar(false);
      setConfirmarEntrega(false);
    }
  }

  return (
    <article className="bg-surface-container-lowest rounded-xl shadow-xs p-5 sm:p-6 space-y-6">
      <header className="flex items-start justify-between gap-3">
        <div className="space-y-1.5">
          <span className="text-[11px] font-semibold tracking-widest uppercase text-on-surface-variant">Detalle del pedido</span>
          <h2 className="font-headline text-2xl font-bold text-primary">{pedido.id}</h2>
          <div className="flex flex-wrap items-center gap-2">
            <EstadoBadge estado={pedido.estado} entrega={pedido.entrega} />
            <span className="text-xs text-on-surface-variant">{formatFechaHora(pedido.fecha)}</span>
          </div>
        </div>
        <button type="button" aria-label="Cerrar detalle" onClick={onCerrar} className="text-on-surface-variant hover:text-primary">
          <span className="material-symbols-outlined">close</span>
        </button>
      </header>

      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
        <div className="bg-surface-container-low rounded-lg p-3.5 space-y-0.5">
          <p className="text-[11px] font-semibold tracking-widest uppercase text-on-surface-variant">Cliente</p>
          <p className="font-semibold text-primary">
            {pedido.cliente}
            {!pedido.clienteId && (
              <span className="ml-2 align-middle text-[10px] font-label font-semibold uppercase tracking-wider bg-surface-container-highest text-on-surface-variant px-1.5 py-0.5 rounded-sm">
                Sin cuenta
              </span>
            )}
          </p>
          <p className="text-xs text-on-surface-variant break-all">{pedido.email}</p>
          {pedido.telefono && <p className="text-xs text-on-surface-variant">{pedido.telefono}</p>}
        </div>
        <div className="bg-surface-container-low rounded-lg p-3.5">
          <DatosEntrega entrega={pedido.entrega} fechaEntrega={pedido.fechaEntrega} franja={pedido.franja} direccion={pedido.direccion} notas={pedido.notas} />
          <div className="mt-3">
            {pedido.estadoPago && pedido.estadoPago !== 'simulado' ? (
              <p className="flex items-center gap-2 text-xs font-semibold text-primary">
                <span className="material-symbols-outlined text-base text-secondary">payments</span>
                {PAGO[pedido.estadoPago]}
              </p>
            ) : (
              <PagoDePrueba estado={pedido.estadoPago} />
            )}
          </div>
        </div>
      </section>

      <section className="space-y-4 bg-surface-container rounded-xl p-4 sm:p-5">
        <ResumenPedido lineas={lineasGuardadasConItem(pedido.lineas)} titulo="Ítems" entrega={pedido.entrega} envio={envioDe(pedido)} />
      </section>

      <section className="space-y-3">
        <h3 className="font-headline font-bold text-primary">Estado</h3>
        <AvisoError mensaje={error} />
        <div className="flex flex-wrap gap-3">
          {siguiente ? (
            <button
              type="button"
              className={botonPrimario}
              disabled={procesando}
              onClick={() =>
                siguiente === 'entregado' ? setConfirmarEntrega(true) : void ejecutar(() => pedidosAdminService.cambiarEstado(pedido.id, siguiente, por))
              }
            >
              <span className="material-symbols-outlined text-base">{siguiente === 'entregado' ? (recogida ? 'storefront' : 'local_shipping') : siguiente === 'en_preparacion' ? 'skillet' : siguiente === 'listo' ? 'inventory_2' : 'arrow_forward'}</span>
              {procesando ? 'Guardando…' : textoAvanzar(siguiente, pedido)}
            </button>
          ) : esperandoPago ? (
            <p className="text-sm text-on-surface-variant">Esperando el pago del cliente: el pedido se confirma solo cuando paga con Mollie.</p>
          ) : (
            <p className="text-sm text-on-surface-variant">Este pedido ya no admite más cambios de estado.</p>
          )}
          {puedeCancelar(pedido) && (
            <button type="button" className={botonPeligro} disabled={procesando} onClick={() => setConfirmarCancelar(true)}>
              <span className="material-symbols-outlined text-base">cancel</span> Cancelar pedido
            </button>
          )}
        </div>
        {siguiente === 'listo' && (
          <p className="text-xs text-on-surface-variant">
            Cuando esté listo, márcalo como preparado{API_ACTIVA ? (recogida ? ': el cliente recibirá un correo de que ya puede pasar a recogerlo.' : ': el cliente recibirá un correo de que saldrá pronto.') : '.'}
          </p>
        )}
        {siguiente === 'entregado' && <p className="text-xs text-on-surface-variant">Cuando el cliente lo tenga, márcalo como {recogida ? 'recogido' : 'entregado'}: el cliente recibirá un correo.</p>}
        {siguiente === 'confirmado' && <p className="text-xs text-on-surface-variant">Al confirmar se descuenta el stock de cada ítem del inventario.</p>}
        <div className="pt-2">
          <LineaEstados pedido={pedido} />
        </div>
      </section>

      <section className="space-y-2">
        <h3 className="font-headline font-bold text-primary">Historial</h3>
        <HistorialEstados historial={pedido.historial} />
      </section>

      <ConfirmDialog
        abierto={confirmarEntrega}
        titulo={`¿Marcar el pedido ${pedido.id} como ${recogida ? 'recogido' : 'entregado'}?`}
        mensaje={
          API_ACTIVA
            ? `Se enviará un correo a ${pedido.email} avisando de que su pedido ${recogida ? 'ya está recogido' : 'ha sido entregado'}. No se puede deshacer.`
            : 'El pedido quedará como entregado. No se puede deshacer.'
        }
        textoConfirmar={recogida ? 'Sí, está recogido' : 'Sí, está entregado'}
        procesando={procesando}
        onConfirmar={() => void ejecutar(() => pedidosAdminService.cambiarEstado(pedido.id, 'entregado', por))}
        onCancelar={() => setConfirmarEntrega(false)}
      />

      <ConfirmDialog
        abierto={confirmarCancelar}
        titulo={`¿Cancelar el pedido ${pedido.id}?`}
        mensaje="El pedido pasará a «Cancelado» y no se podrá reactivar."
        textoConfirmar="Sí, cancelar"
        peligro
        procesando={procesando}
        onConfirmar={() => void ejecutar(() => pedidosAdminService.cancelar(pedido.id, por))}
        onCancelar={() => setConfirmarCancelar(false)}
      />
    </article>
  );
}
