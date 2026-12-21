// Pedidos: interfaz + implementación mock. Las reglas de estados están en src/lib/pedidos.ts.
// Con Supabase: tabla pedidos + lineas_pedido + historial_estados, con RLS (el cliente solo ve
// los suyos) y los cambios de estado en una función SQL que también descuenta el stock.

import { costeEnvio } from '@/config/envio';
import { SUPABASE_ACTIVO } from '@/config/supabase';
import { itemPorId } from '@/data';
import { normalizarCodigoPostal, validarEntrega } from '@/lib/entrega';
import { ORDER_STATUS_LABELS } from '@/lib/format';
import { puedeCancelar, siguienteEstado } from '@/lib/pedidos';
import type { OrderStatus } from '@/types';
import { ServiceError } from './errores';
import { descontarStockMock, leerInventarioMock } from './inventario';
import { CLAVES, copia, espera, guardar, leer } from './mock/almacen';
import { semillaPedidos } from './mock/semilla';
import type { FiltroPedidos, NuevoPedido, Pedido, PedidoPublico } from './tipos';

export interface PedidosService {
  /** Más recientes primero. Con clienteId, solo los de ese cliente */
  listar(filtro?: FiltroPedidos): Promise<Pedido[]>;
  obtener(id: string): Promise<Pedido | null>;
  /**
   * Seguimiento sin cuenta: devuelve el pedido solo si el correo coincide. Con Supabase será la
   * función SQL obtener_pedido_publico(p_id, p_email) (security definer), con la misma respuesta
   * para "no existe" y "correo incorrecto" para no revelar qué pedidos existen.
   * TODO (backend): limitar intentos por IP para evitar que se prueben números a ciegas.
   */
  obtenerPublico(id: string, email: string): Promise<PedidoPublico | null>;
  /**
   * Al crear una cuenta, pasa a esa cuenta los pedidos de invitado hechos con su correo.
   * Con Supabase debe hacerse solo cuando el correo esté verificado (trigger en auth.users).
   */
  asociarPedidosInvitado(clienteId: string, email: string): Promise<number>;
  /** Crea el pedido en estado "pendiente" con los precios actuales del inventario */
  crear(datos: NuevoPedido): Promise<Pedido>;
  /** Avanza al siguiente estado del flujo; al confirmar descuenta el stock */
  cambiarEstado(id: string, estado: OrderStatus, por: string): Promise<Pedido>;
  /** Solo desde "pendiente" */
  cancelar(id: string, por: string): Promise<Pedido>;
}

/** Lo que usa el panel de administración: todos los pedidos de la tienda y sus cambios de estado */
export type PedidosAdminService = Pick<PedidosService, 'listar' | 'cambiarEstado' | 'cancelar'>;

// ── Implementación mock ──────────────────────────────────────────────────────

const tabla = () => leer<Pedido[]>(CLAVES.pedidos, semillaPedidos);
const etiqueta = (estado: OrderStatus) => `«${ORDER_STATUS_LABELS[estado]}»`;

function buscar(lista: Pedido[], id: string): Pedido {
  const pedido = lista.find((p) => p.id === id);
  if (!pedido) throw new ServiceError(`No existe el pedido ${id}.`);
  return pedido;
}

function siguienteId(lista: Pedido[]): string {
  const anio = new Date().getFullYear();
  const prefijo = `PSB-${anio}-`;
  const ultimo = Math.max(1000, ...lista.filter((p) => p.id.startsWith(prefijo)).map((p) => Number(p.id.slice(prefijo.length)) || 0));
  return `${prefijo}${ultimo + 1}`;
}

const normalizarCorreo = (email: string) => email.trim().toLowerCase();

/** Solo los campos de PedidoPublico: nada de contacto, dirección ni nombres del equipo */
export function aPedidoPublico(p: Pedido): PedidoPublico {
  return {
    id: p.id,
    fecha: p.fecha,
    estado: p.estado,
    entrega: p.entrega,
    fechaEntrega: p.fechaEntrega,
    franja: p.franja,
    estadoPago: p.estadoPago ?? 'simulado',
    envio: p.envio,
    lineas: p.lineas,
    historial: p.historial.map(({ estado, fecha }) => ({ estado, fecha })),
  };
}

function registrar(pedido: Pedido, estado: OrderStatus, por: string) {
  pedido.estado = estado;
  pedido.historial.push({ estado, fecha: new Date().toISOString(), por });
}

export const mockPedidosService: PedidosService = {
  async listar(filtro) {
    await espera();
    const lista = tabla().filter((p) => !filtro?.clienteId || p.clienteId === filtro.clienteId);
    return copia(lista.sort((a, b) => b.fecha.localeCompare(a.fecha)));
  },

  async obtener(id) {
    await espera();
    return copia(tabla().find((p) => p.id === id) ?? null);
  },

  async obtenerPublico(id, email) {
    await espera();
    const numero = id.trim().replace(/^#/, '').toUpperCase();
    const pedido = tabla().find((p) => p.id === numero && normalizarCorreo(p.email) === normalizarCorreo(email));
    return pedido ? copia(aPedidoPublico(pedido)) : null;
  },

  async asociarPedidosInvitado(clienteId, email) {
    await espera();
    const lista = tabla();
    const suyos = lista.filter((p) => !p.clienteId && normalizarCorreo(p.email) === normalizarCorreo(email));
    suyos.forEach((p) => (p.clienteId = clienteId));
    if (suyos.length) guardar(CLAVES.pedidos, lista);
    return suyos.length;
  },

  async crear(datos) {
    await espera();
    if (!datos.lineas.length) throw new ServiceError('El carrito está vacío.');
    const errorEntrega = validarEntrega(datos);
    if (errorEntrega) throw new ServiceError(errorEntrega);
    // Con Supabase se valida contra el catálogo real que ve la tienda; sin él, contra el inventario mock
    const inventario = SUPABASE_ACTIVO ? null : leerInventarioMock();
    const lineas = datos.lineas.map(({ id, cantidad }) => {
      const item = inventario ? inventario.find((i) => i.id === id) : itemPorId(id);
      if (!item) throw new ServiceError('Uno de los productos del carrito ya no está en el catálogo.');
      if (!item.disponible) throw new ServiceError(`${item.nombre} no está disponible ahora mismo.`);
      if (!Number.isInteger(cantidad) || cantidad < 1) throw new ServiceError(`Cantidad no válida para ${item.nombre}.`);
      return { id, cantidad, nombre: item.nombre, precio: item.precio, imagen: item.imagen };
    });
    const lista = tabla();
    const ahora = new Date().toISOString();
    const pedido: Pedido = {
      id: siguienteId(lista),
      fecha: ahora,
      estado: 'pendiente',
      entrega: datos.entrega,
      clienteId: datos.clienteId,
      cliente: datos.cliente,
      email: datos.email,
      telefono: datos.telefono?.trim() || undefined,
      fechaEntrega: datos.fechaEntrega,
      franja: datos.franja,
      direccion:
        datos.entrega === 'domicilio' && datos.direccion
          ? {
              calle: datos.direccion.calle.trim(),
              codigoPostal: normalizarCodigoPostal(datos.direccion.codigoPostal) ?? datos.direccion.codigoPostal,
              ciudad: datos.direccion.ciudad.trim(),
            }
          : undefined,
      notas: datos.notas?.trim() || undefined,
      // PROTOTIPO: sin pasarela, el pago siempre es de prueba (no se cobra nada)
      estadoPago: 'simulado',
      // Se guarda el envío del momento (como los precios) para que el total no cambie después
      envio: costeEnvio(datos.entrega) ?? 0,
      lineas,
      historial: [{ estado: 'pendiente', fecha: ahora, por: datos.cliente }],
    };
    lista.push(pedido);
    guardar(CLAVES.pedidos, lista);
    return copia(pedido);
  },

  async cambiarEstado(id, estado, por) {
    if (estado === 'cancelado') return mockPedidosService.cancelar(id, por);
    await espera();
    const lista = tabla();
    const pedido = buscar(lista, id);
    const siguiente = siguienteEstado(pedido);
    if (!siguiente) throw new ServiceError(`El pedido está ${etiqueta(pedido.estado)} y ya no admite cambios.`);
    if (estado !== siguiente) {
      throw new ServiceError(
        `No se puede pasar de ${etiqueta(pedido.estado)} a ${etiqueta(estado)}. El siguiente paso es ${etiqueta(siguiente)}.`,
      );
    }
    // Si no hay stock suficiente lanza el error y el pedido se queda como estaba
    // Con Supabase el stock real lo descontará la API al conectar el checkout; aquí solo el mock
    if (estado === 'confirmado' && !SUPABASE_ACTIVO) descontarStockMock(pedido.lineas);
    registrar(pedido, estado, por);
    guardar(CLAVES.pedidos, lista);
    return copia(pedido);
  },

  async cancelar(id, por) {
    await espera();
    const lista = tabla();
    const pedido = buscar(lista, id);
    if (!puedeCancelar(pedido)) {
      throw new ServiceError(`Solo se pueden cancelar pedidos pendientes; este está ${etiqueta(pedido.estado)}.`);
    }
    registrar(pedido, 'cancelado', por);
    guardar(CLAVES.pedidos, lista);
    return copia(pedido);
  },
};
