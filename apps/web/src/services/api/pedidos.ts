// Pedidos de la tienda con la API propia (apps/api): el pedido se guarda en Supabase en estado
// "pendiente" con POST /pedidos, y se consulta sin cuenta (número + correo) con POST /seguimiento.
// Precios, IVA, envío y stock los decide la base (crear_pedido); aquí solo se traduce el formato.
// Con sesión, cliente.ts envía el token y el pedido queda en la cuenta del cliente.
import { itemPorId, itemPorNombre } from '@/data';
import { validarEntrega } from '@/lib/entrega';
import type { DeliveryMethod, OrderStatus } from '@/types';
import { ServiceError } from '../errores';
import type { PedidosService } from '../pedidos';
import type { EstadoPago, LineaPedidoGuardada, NuevoPedido, Pedido, PedidoPublico } from '../tipos';
import { ErrorApi, llamarApi } from './cliente';

interface PedidoCreadoApi {
  id_pedido: string;
  codigo: string;
  subtotal: string;
  total: string;
}

interface PedidoPublicoApi {
  codigo: string;
  fecha_pedido: string;
  estado: OrderStatus;
  tipo_entrega: 'domicilio' | 'recoger';
  notas: string | null;
  subtotal: string;
  total: string;
  items: { nombre: string; cantidad: number; precio_unitario: string | number }[];
  // Desde la migración 20261221180000; antes la base solo devolvía el estado actual
  historial?: { estado: OrderStatus; fecha: string }[];
  estado_pago?: Exclude<EstadoPago, 'simulado'> | null;
}

// La base solo guarda fecha y hora de entrega en los domicilios; para que la recogida no pierda el
// día y la franja, ambos van en la primera línea de las notas (también le sirve a la cocina).
const LINEA_ENTREGA = /^Entrega: (\d{4}-\d{2}-\d{2}) · (.+)$/m;
const MAX_NOTAS = 500;

function notasConEntrega(d: NuevoPedido): string {
  return [`Entrega: ${d.fechaEntrega} · ${d.franja}`, d.notas?.trim()].filter(Boolean).join('\n').slice(0, MAX_NOTAS);
}

const aEntregaApi = (entrega: DeliveryMethod) => (entrega === 'recogida' ? 'recoger' : 'domicilio');
export const dinero = (valor: string | number) => Number(valor);
export const deEntregaApi = (tipo: 'domicilio' | 'recoger'): DeliveryMethod => (tipo === 'recoger' ? 'recogida' : 'domicilio');

/** Día y franja guardados en la primera línea de las notas, y el resto de las notas (las del cliente) */
export function leerNotas(notas: string | null | undefined): { fechaEntrega: string; franja: string; notas?: string } {
  const entrega = notas?.match(LINEA_ENTREGA);
  const resto = notas?.replace(LINEA_ENTREGA, '').trim();
  return { fechaEntrega: entrega?.[1] ?? '', franja: entrega?.[2] ?? '', notas: resto || undefined };
}

/** Líneas guardadas en la base (nombre, no slug) con la imagen del catálogo cuando se encuentra */
export function lineasDeApi(items: { nombre: string; cantidad: number; precio_unitario: string | number }[]): LineaPedidoGuardada[] {
  return items.map((l) => {
    const item = itemPorNombre(l.nombre);
    return { id: item?.id ?? l.nombre, cantidad: l.cantidad, nombre: l.nombre, precio: dinero(l.precio_unitario), imagen: item?.imagen ?? '' };
  });
}

function lineasDelCarrito(d: NuevoPedido): LineaPedidoGuardada[] {
  return d.lineas.map(({ id, cantidad }) => {
    const item = itemPorId(id);
    if (!item) throw new ServiceError('Uno de los productos del carrito ya no está en el catálogo.');
    if (!item.disponible) throw new ServiceError(`${item.nombre} no está disponible ahora mismo.`);
    return { id, cantidad, nombre: item.nombre, precio: item.precio, imagen: item.imagen ?? '' };
  });
}

export const apiPedidosService: Pick<PedidosService, 'crear' | 'obtenerPublico'> = {
  async crear(d) {
    if (!d.lineas.length) throw new ServiceError('El carrito está vacío.');
    const errorEntrega = validarEntrega(d);
    if (errorEntrega) throw new ServiceError(errorEntrega);
    const lineas = lineasDelCarrito(d);

    const creado = await llamarApi<PedidoCreadoApi>('/pedidos', {
      method: 'POST',
      body: {
        items: lineas.map((l) => ({ tipo: itemPorId(l.id)?.tipo ?? 'menu', slug: l.id, cantidad: l.cantidad })),
        tipo_entrega: aEntregaApi(d.entrega),
        nombre: d.cliente.trim(),
        email: d.email.trim(),
        telefono: d.telefono?.trim() || undefined,
        direccion: d.entrega === 'domicilio' ? d.direccion?.calle.trim() : undefined,
        codigo_postal: d.entrega === 'domicilio' ? d.direccion?.codigoPostal : undefined,
        ciudad: d.entrega === 'domicilio' ? d.direccion?.ciudad.trim() : undefined,
        fecha_entrega: d.fechaEntrega,
        hora_entrega: d.franja.match(/^\d{2}:\d{2}/)?.[0],
        notas: notasConEntrega(d),
      },
    });

    const fecha = new Date().toISOString();
    const pedido: Pedido = {
      id: creado.codigo,
      fecha,
      estado: 'pendiente',
      entrega: d.entrega,
      clienteId: d.clienteId,
      cliente: d.cliente.trim(),
      email: d.email.trim().toLowerCase(),
      telefono: d.telefono?.trim() || undefined,
      fechaEntrega: d.fechaEntrega,
      franja: d.franja,
      direccion: d.entrega === 'domicilio' ? d.direccion : undefined,
      notas: d.notas?.trim() || undefined,
      estadoPago: 'pendiente',
      envio: dinero(creado.total) - dinero(creado.subtotal),
      lineas,
      historial: [{ estado: 'pendiente', fecha, por: d.cliente.trim() }],
    };
    return pedido;
  },

  async obtenerPublico(id, email) {
    let fila: PedidoPublicoApi;
    try {
      fila = await llamarApi<PedidoPublicoApi>('/seguimiento', {
        method: 'POST',
        body: { codigo: id.trim().replace(/^#/, ''), email: email.trim() },
      });
    } catch (error) {
      // Misma respuesta para "no existe" y "correo incorrecto": no se revela qué pedidos existen
      if (error instanceof ErrorApi && error.status === 404) return null;
      throw error;
    }
    const { fechaEntrega, franja } = leerNotas(fila.notas);
    const publico: PedidoPublico = {
      id: fila.codigo,
      fecha: fila.fecha_pedido,
      estado: fila.estado,
      entrega: deEntregaApi(fila.tipo_entrega),
      fechaEntrega,
      franja,
      estadoPago: fila.estado_pago ?? 'pendiente',
      envio: dinero(fila.total) - dinero(fila.subtotal),
      lineas: lineasDeApi(fila.items),
      historial: fila.historial?.length ? fila.historial : [{ estado: fila.estado, fecha: fila.fecha_pedido }],
    };
    return publico;
  },
};
