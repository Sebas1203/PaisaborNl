// Pedidos de la tienda en el panel de administración, con la API propia (apps/api).
// El panel identifica los pedidos por su número (PB-AAAA-NNNN); la API, por su id interno: se guarda
// la correspondencia al listar. Las transiciones válidas las comprueba la base.
import type { OrderStatus } from '@/types';
import type { PedidosAdminService } from '../pedidos';
import type { CambioEstado, EstadoPago, Pedido } from '../tipos';
import { ServiceError } from '../errores';
import { llamarApi } from './cliente';
import { deEntregaApi, dinero, leerNotas, lineasDeApi } from './pedidos';

interface PedidoAdminApi {
  id_pedido: string;
  codigo: string;
  estado: OrderStatus;
  tipo_entrega: 'domicilio' | 'recoger';
  id_info_usuario: string | null;
  nombre_contacto: string | null;
  email_contacto: string | null;
  telefono_contacto: string | null;
  notas: string | null;
  subtotal: string;
  total: string;
  fecha_pedido: string;
  direccion: string | null;
  codigo_postal: string | null;
  ciudad: string | null;
  costo_envio: string | null;
  estado_pago: Exclude<EstadoPago, 'simulado'> | null;
  items: { nombre: string; cantidad: number; precio_unitario: string | number }[];
  historial: CambioEstado[];
}

const idPorCodigo = new Map<string, string>();

function aPedido(f: PedidoAdminApi): Pedido {
  idPorCodigo.set(f.codigo, f.id_pedido);
  const entrega = deEntregaApi(f.tipo_entrega);
  const { fechaEntrega, franja, notas } = leerNotas(f.notas);
  return {
    id: f.codigo,
    fecha: f.fecha_pedido,
    estado: f.estado,
    entrega,
    clienteId: f.id_info_usuario ?? undefined,
    cliente: f.nombre_contacto ?? '',
    email: f.email_contacto ?? '',
    telefono: f.telefono_contacto ?? undefined,
    fechaEntrega,
    franja,
    direccion:
      entrega === 'domicilio' && f.direccion
        ? { calle: f.direccion, codigoPostal: f.codigo_postal ?? '', ciudad: f.ciudad ?? '' }
        : undefined,
    notas,
    estadoPago: f.estado_pago ?? 'pendiente',
    envio: f.costo_envio !== null ? dinero(f.costo_envio) : dinero(f.total) - dinero(f.subtotal),
    lineas: lineasDeApi(f.items),
    historial: f.historial,
  };
}

async function idDe(codigo: string): Promise<string> {
  if (!idPorCodigo.has(codigo)) await apiPedidosAdminService.listar();
  const id = idPorCodigo.get(codigo);
  if (!id) throw new ServiceError(`No existe el pedido ${codigo}.`);
  return id;
}

export const apiPedidosAdminService: PedidosAdminService = {
  async listar() {
    const filas = await llamarApi<PedidoAdminApi[]>('/admin/pedidos');
    return filas.map(aPedido);
  },

  async cambiarEstado(codigo, estado) {
    const id = await idDe(codigo);
    await llamarApi(`/admin/pedidos/${id}/estado`, { method: 'PATCH', body: { estado } });
    return aPedido(await llamarApi<PedidoAdminApi>(`/admin/pedidos/${id}`));
  },

  async cancelar(codigo, por) {
    return apiPedidosAdminService.cambiarEstado(codigo, 'cancelado', por);
  },
};
