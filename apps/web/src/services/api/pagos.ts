// Pagos con Mollie a través de la API propia (apps/api), siempre en modo de pruebas.
// La tienda nunca ve datos bancarios: pide a la API la página de pago de Mollie y lleva al cliente allí.
import { llamarApi } from './cliente';

export const apiPagosService = {
  /** Crea (o reutiliza si sigue abierto) el pago del pedido y devuelve la URL de la página de Mollie */
  async iniciar(codigo: string, email: string): Promise<string> {
    const { checkout_url } = await llamarApi<{ checkout_url: string }>('/pagos', {
      method: 'POST',
      body: { codigo, email },
    });
    return checkout_url;
  },
};
