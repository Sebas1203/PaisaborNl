// Pagos con Mollie a través de la API propia (apps/api), siempre en modo de pruebas.
// La tienda nunca ve datos bancarios: pide a la API la página de pago de Mollie y lleva al cliente allí.
import type { OrderStatus } from '@/types';
import type { EstadoPago } from '../tipos';
import { llamarApi } from './cliente';

/** Cómo quedó el pago al volver de Mollie (null: Mollie no reconoce el pago) */
export interface ResultadoPago {
  estadoPago: Exclude<EstadoPago, 'simulado'> | null;
  estadoPedido: OrderStatus | null;
}

export const apiPagosService = {
  /** Crea (o reutiliza si sigue abierto) el pago del pedido y devuelve la URL de la página de Mollie */
  async iniciar(codigo: string, email: string): Promise<string> {
    const { checkout_url } = await llamarApi<{ checkout_url: string }>('/pagos', {
      method: 'POST',
      body: { codigo, email },
    });
    return checkout_url;
  },

  /** Pregunta (vía la API) a Mollie por el último pago del pedido y lo guarda en la base */
  async comprobar(codigo: string, email: string): Promise<ResultadoPago> {
    const r = await llamarApi<{ estado_pago: ResultadoPago['estadoPago']; estado_pedido?: OrderStatus }>('/pagos/estado', {
      method: 'POST',
      body: { codigo, email },
    });
    return { estadoPago: r.estado_pago, estadoPedido: r.estado_pedido ?? null };
  },
};
