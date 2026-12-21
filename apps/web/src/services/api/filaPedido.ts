// Fila de pedido que devuelven /admin/pedidos y /pedidos (apps/api, consultaPedido.ts) y su
// traducción al formato de la tienda. El panel y «Mis pedidos» identifican los pedidos por su número
// (PB-AAAA-NNNN); la API, por su id interno: la correspondencia se guarda al leer cada fila.
import type { OrderStatus } from '@/types';
import type { CambioEstado, EstadoPago, Pedido } from '../tipos';
import { deEntregaApi, dinero, leerNotas, lineasDeApi } from './pedidos';

export interface FilaPedidoApi {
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
  // En «Mis pedidos» el historial no dice quién hizo cada cambio
  historial: (Omit<CambioEstado, 'por'> & { por?: string })[];
}

export const idPorCodigo = new Map<string, string>();

export function aPedido(f: FilaPedidoApi): Pedido {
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
    historial: f.historial.map((h) => ({ ...h, por: h.por ?? '' })),
  };
}
