// «Mis pedidos» con la API propia (apps/api): solo los pedidos de la cuenta con la que se ha entrado.
// La API filtra por el usuario de la sesión, así que no hace falta pasarle el cliente.
import type { PedidosService } from '../pedidos';
import { ServiceError } from '../errores';
import { ErrorApi, llamarApi } from './cliente';
import { aPedido, idPorCodigo, type FilaPedidoApi } from './filaPedido';

async function idDe(codigo: string): Promise<string | null> {
  if (!idPorCodigo.has(codigo)) await apiMisPedidosService.listar();
  return idPorCodigo.get(codigo) ?? null;
}

export const apiMisPedidosService: Pick<PedidosService, 'listar' | 'obtener' | 'cancelar'> = {
  async listar() {
    const filas = await llamarApi<FilaPedidoApi[]>('/pedidos');
    return filas.map(aPedido);
  },

  async obtener(codigo) {
    const id = await idDe(codigo);
    if (!id) return null;
    try {
      return aPedido(await llamarApi<FilaPedidoApi>(`/pedidos/${id}`));
    } catch (error) {
      if (error instanceof ErrorApi && error.status === 404) return null;
      throw error;
    }
  },

  async cancelar(codigo) {
    const id = await idDe(codigo);
    if (!id) throw new ServiceError(`No existe el pedido ${codigo}.`);
    await llamarApi(`/pedidos/${id}/cancelar`, { method: 'POST' });
    return aPedido(await llamarApi<FilaPedidoApi>(`/pedidos/${id}`));
  },
};
