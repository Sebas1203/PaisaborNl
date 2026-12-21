'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { costeEnvio } from '@/config/envio';
import { guardarPedidoCreado } from '@/features/orders/PedidoCreado';
import { formatEUR } from '@/lib/format';
import { useAuth } from '@/providers/AuthProvider';
import { ErrorApi } from '@/services/api/cliente';
import { mensajeDeError, pagosService, pedidosService } from '@/services';
import type { DeliveryMethod } from '@/types';
import { useCart } from './CartProvider';
import { leerDatosCheckout, type DatosCheckout } from './datosCheckout';

// Con la API: crea el pedido («pendiente» en Supabase) y lleva al cliente a la página de pago de
// Mollie (modo de pruebas). El carrito no se vacía aquí: solo cuando el pago se confirma al volver.
// Sin la API se mantiene el pago simulado: guarda el carrito y /checkout/exito crea el pedido.

const CLAVE_EN_PAGO = 'paisabor:pedido-en-pago';

/** Pedido ya creado para este carrito y estos datos: si el cliente vuelve atrás desde Mollie y paga
 *  otra vez, se reutiliza en lugar de crear otro pedido pendiente. */
interface PedidoEnPago {
  id: string;
  email: string;
  nombre: string;
  huella: string;
}

function leerEnPago(huella: string): PedidoEnPago | null {
  try {
    const dato = JSON.parse(sessionStorage.getItem(CLAVE_EN_PAGO) ?? 'null') as PedidoEnPago | null;
    return dato?.huella === huella ? dato : null;
  } catch {
    return null;
  }
}

function guardarEnPago(dato: PedidoEnPago | null) {
  try {
    if (dato) sessionStorage.setItem(CLAVE_EN_PAGO, JSON.stringify(dato));
    else sessionStorage.removeItem(CLAVE_EN_PAGO);
  } catch {
    // sin sessionStorage solo se pierde reutilizar el pedido
  }
}

export function PagarButton({ className }: { className?: string }) {
  const { subtotal, lineas, checkout } = useCart();
  const { user } = useAuth();
  const router = useRouter();
  const [entrega, setEntrega] = useState<DeliveryMethod | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Los datos de entrega están en sessionStorage: se leen en el navegador
  useEffect(() => setEntrega(leerDatosCheckout()?.entrega ?? null), []);
  const total = subtotal + (entrega ? (costeEnvio(entrega) ?? 0) : 0);

  async function pagarConMollie(datos: DatosCheckout) {
    if (!pagosService) return;
    const lineasPedido = lineas.map(({ item, cantidad }) => ({ id: item.id, cantidad }));
    const huella = JSON.stringify({ lineasPedido, datos });

    async function pedidoParaPagar(): Promise<PedidoEnPago> {
      const previo = leerEnPago(huella);
      if (previo) return previo;
      const pedido = await pedidosService.crear({
        clienteId: user?.id,
        cliente: datos.nombre,
        email: datos.email,
        telefono: datos.telefono,
        entrega: datos.entrega,
        fechaEntrega: datos.fechaEntrega,
        franja: datos.franja,
        direccion: datos.direccion,
        notas: datos.notas,
        lineas: lineasPedido,
      });
      const nuevo = { id: pedido.id, email: pedido.email, nombre: pedido.cliente, huella };
      guardarEnPago(nuevo);
      return nuevo;
    }

    let pedido = await pedidoParaPagar();
    let url: string;
    try {
      url = await pagosService.iniciar(pedido.id, pedido.email);
    } catch (e) {
      // 409: el pedido guardado ya no está pendiente (pagado o cancelado): se crea uno nuevo
      if (!(e instanceof ErrorApi && e.status === 409)) throw e;
      guardarEnPago(null);
      pedido = await pedidoParaPagar();
      url = await pagosService.iniciar(pedido.id, pedido.email);
    }
    // Para que /checkout/exito y /checkout/error encuentren el pedido al volver de Mollie
    guardarPedidoCreado({ id: pedido.id, email: pedido.email, nombre: pedido.nombre });
    window.location.assign(url);
  }

  async function pagar() {
    const datos = leerDatosCheckout();
    if (!datos) {
      router.push('/checkout');
      return;
    }
    if (!pagosService) {
      checkout();
      router.push('/checkout/exito');
      return;
    }
    setError(null);
    setEnviando(true);
    try {
      await pagarConMollie(datos);
      // Se queda «enviando» mientras el navegador va a Mollie
    } catch (e) {
      setError(mensajeDeError(e));
      setEnviando(false);
    }
  }

  return (
    <>
      <button type="button" disabled={lineas.length === 0 || enviando} className={className} onClick={pagar} aria-busy={enviando}>
        <span className="material-symbols-outlined text-xl transition-transform group-hover:scale-110">
          {pagosService ? 'lock' : 'check_circle'}
        </span>{' '}
        <span>
          {enviando
            ? 'Preparando el pago…'
            : pagosService
              ? `Pagar ${formatEUR(total)} con Mollie`
              : `Confirmar pedido de prueba · ${formatEUR(total)}`}
        </span>
      </button>
      {error && (
        <p role="alert" className="text-center text-sm font-semibold text-error">
          {error}
        </p>
      )}
    </>
  );
}
