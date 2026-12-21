// Datos de entrega que el cliente rellena en /checkout y que /checkout/exito usa para crear el pedido.
// Viven en sessionStorage: se borran al cerrar la pestaña y nunca se mezclan entre clientes.

import type { DireccionEntrega } from '@/lib/entrega';
import type { DeliveryMethod } from '@/types';

const CLAVE = 'paisabor:checkout';
const CLAVE_ENTREGA = 'paisabor:entrega-elegida';
const CLAVE_EN_PAGO = 'paisabor:pedido-en-pago';

export interface DatosCheckout {
  entrega: DeliveryMethod;
  nombre: string;
  email: string;
  telefono: string;
  /** Día de entrega o recogida (YYYY-MM-DD) */
  fechaEntrega: string;
  franja: string;
  /** Solo en domicilio */
  direccion?: DireccionEntrega;
  notas?: string;
}

export function guardarDatosCheckout(datos: DatosCheckout): void {
  try {
    sessionStorage.setItem(CLAVE, JSON.stringify(datos));
  } catch {
    // sin sessionStorage el pedido no se podrá crear y la confirmación lo indicará
  }
}

export function leerDatosCheckout(): DatosCheckout | null {
  try {
    const raw = sessionStorage.getItem(CLAVE);
    const datos = raw ? (JSON.parse(raw) as DatosCheckout) : null;
    // Datos de una versión anterior (sin fecha de entrega): se vuelven a pedir
    return datos?.fechaEntrega ? datos : null;
  } catch {
    return null;
  }
}

export function borrarDatosCheckout(): void {
  try {
    sessionStorage.removeItem(CLAVE);
    sessionStorage.removeItem(CLAVE_EN_PAGO);
  } catch {
    // nada que borrar
  }
}

/** Método de entrega elegido en el carrito, para que el checkout empiece con el mismo */
export function guardarEntregaElegida(entrega: DeliveryMethod): void {
  try {
    sessionStorage.setItem(CLAVE_ENTREGA, entrega);
  } catch {
    // sin sessionStorage el checkout empieza con su valor por defecto
  }
}

export function leerEntregaElegida(): DeliveryMethod | null {
  try {
    const valor = sessionStorage.getItem(CLAVE_ENTREGA);
    return valor === 'domicilio' || valor === 'recogida' ? valor : null;
  } catch {
    return null;
  }
}

/**
 * Pedido ya creado para un carrito y unos datos concretos (huella) mientras se paga en Mollie: si el
 * cliente vuelve atrás o el pago falla y lo reintenta, se reutiliza en lugar de crear otro pedido.
 */
export interface PedidoEnPago {
  id: string;
  email: string;
  nombre: string;
  huella: string;
}

/** El pedido en pago si corresponde a esta huella (mismo carrito y mismos datos), o null */
export function leerPedidoEnPago(huella: string): PedidoEnPago | null {
  try {
    const dato = JSON.parse(sessionStorage.getItem(CLAVE_EN_PAGO) ?? 'null') as PedidoEnPago | null;
    return dato?.huella === huella ? dato : null;
  } catch {
    return null;
  }
}

export function guardarPedidoEnPago(dato: PedidoEnPago | null): void {
  try {
    if (dato) sessionStorage.setItem(CLAVE_EN_PAGO, JSON.stringify(dato));
    else sessionStorage.removeItem(CLAVE_EN_PAGO);
  } catch {
    // sin sessionStorage solo se pierde reutilizar el pedido
  }
}
