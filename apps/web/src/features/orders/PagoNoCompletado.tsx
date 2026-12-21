'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { mensajeDeError, pagosService } from '@/services';
import type { ResultadoPago } from '@/services/api/pagos';
import { leerPedidoCreado } from './PedidoCreado';

// Vuelta de Mollie sin pago (/checkout/error): Mollie llega aquí al cancelar, y /checkout/exito
// redirige aquí cuando el pago falla o caduca. El pedido sigue «pendiente» y el carrito intacto,
// así que se puede reintentar: «Pagar» reutiliza el mismo pedido y crea un pago nuevo.

type Motivo = NonNullable<ResultadoPago['estadoPago']>;

const MOTIVOS: Partial<Record<Motivo, string>> = {
  cancelado: 'Cancelaste el pago en la página de Mollie.',
  fallido: 'El pago fue rechazado.',
  expirado: 'Se agotó el tiempo para completar el pago.',
};

export function PagoNoCompletado() {
  const router = useRouter();
  const [codigo, setCodigo] = useState<string | null>(null);
  const [motivo, setMotivo] = useState<Motivo | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const codigoUrl = params.get('pedido');
    const motivoUrl = params.get('motivo') as Motivo | null;
    setCodigo(codigoUrl);
    if (motivoUrl) {
      setMotivo(motivoUrl);
      return;
    }
    // Al cancelar, Mollie no avisa a la tienda en local (sin webhook): se comprueba aquí para que el
    // pago quede guardado como cancelado. Si resulta que sí se pagó, se va a la confirmación.
    const guardado = leerPedidoCreado();
    if (!pagosService || !guardado || !codigoUrl || codigoUrl.toUpperCase() !== guardado.id.toUpperCase()) return;
    let activo = true;
    pagosService
      .comprobar(guardado.id, guardado.email)
      .then(({ estadoPago }) => {
        if (!activo) return;
        if (estadoPago === 'pagado') router.replace(`/checkout/exito?pedido=${encodeURIComponent(guardado.id)}`);
        else setMotivo(estadoPago);
      })
      .catch((e) => activo && setAviso(mensajeDeError(e)));
    return () => {
      activo = false;
    };
  }, [router]);

  return (
    <div className="px-8 py-8 space-y-6">
      <p className="text-base text-on-surface leading-relaxed">
        {(motivo && MOTIVOS[motivo]) ?? 'El pago no se completó.'} No se ha cobrado nada.{' '}
        {codigo ? (
          <>
            Tu pedido <strong className="font-mono text-primary">#{codigo}</strong> sigue guardado como pendiente
          </>
        ) : (
          'Tu pedido sigue guardado como pendiente'
        )}{' '}
        y los productos siguen en tu canasta.
      </p>
      {pagosService && (
        <p className="rounded-lg bg-surface-container-low p-4 text-sm text-on-surface-variant leading-relaxed">
          La tienda está en modo de pruebas: en la página de Mollie el pago se simula y nunca se cobra dinero real.
        </p>
      )}
      {aviso && (
        <p role="alert" className="text-sm font-semibold text-error">
          {aviso}
        </p>
      )}
      <div className="pt-2 flex flex-col sm:flex-row gap-3">
        <Link
          className="flex-1 group inline-flex items-center justify-center gap-3 px-6 py-4 rounded-lg bg-linear-to-r from-primary via-primary-container to-secondary text-on-primary font-label text-sm font-bold shadow-md hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200"
          href="/checkout/pago"
        >
          <span className="material-symbols-outlined text-lg transition-transform group-hover:rotate-180 duration-500">replay</span>
          <span>Reintentar el pago</span>
        </Link>
        <Link
          className="inline-flex items-center justify-center gap-2 px-5 py-4 rounded-lg bg-surface-container hover:bg-surface-container-high text-primary font-label text-sm font-semibold transition-colors duration-200"
          href="/checkout"
        >
          <span className="material-symbols-outlined text-lg">edit</span>
          <span>Cambiar datos de entrega</span>
        </Link>
      </div>
    </div>
  );
}
