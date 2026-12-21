// Pedidos de la tienda en el panel de administración, con la API propia (apps/api).
// Las transiciones válidas las comprueba la base.
import type { PedidosAdminService } from '../pedidos';
import { ServiceError } from '../errores';
import { llamarApi } from './cliente';
import { aPedido, idPorCodigo, type FilaPedidoApi } from './filaPedido';

async function idDe(codigo: string): Promise<string> {
  if (!idPorCodigo.has(codigo)) await apiPedidosAdminService.listar();
  const id = idPorCodigo.get(codigo);
  if (!id) throw new ServiceError(`No existe el pedido ${codigo}.`);
  return id;
}

export const apiPedidosAdminService: PedidosAdminService = {
  async listar() {
    const filas = await llamarApi<FilaPedidoApi[]>('/admin/pedidos');
    return filas.map(aPedido);
  },

  async cambiarEstado(codigo, estado) {
    const id = await idDe(codigo);
    await llamarApi(`/admin/pedidos/${id}/estado`, { method: 'PATCH', body: { estado } });
    return aPedido(await llamarApi<FilaPedidoApi>(`/admin/pedidos/${id}`));
  },

  async cancelar(codigo, por) {
    return apiPedidosAdminService.cambiarEstado(codigo, 'cancelado', por);
  },
};
