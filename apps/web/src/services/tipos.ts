// Tipos de dominio de la capa de servicios. Son los que usarán también las implementaciones
// de Supabase, así que no dependen de localStorage ni de ningún detalle del mock.

import type { CategoriaProductoId, ItemCatalogo, SeccionMenuId } from '@/data';
import type { DireccionEntrega } from '@/lib/entrega';
import type { DeliveryMethod, LineaPedido, OrderStatus } from '@/types';

export type { DeliveryMethod, DireccionEntrega, LineaPedido, OrderStatus };

// ── Usuarios y sesión ────────────────────────────────────────────────────────

export type Rol = 'cliente' | 'admin';

export interface Usuario {
  id: string;
  nombre: string;
  email: string;
  telefono?: string;
  /** Dirección de entrega por defecto */
  direccion?: string;
  rol: Rol;
}

export interface DatosRegistro {
  nombre: string;
  email: string;
  telefono?: string;
  password: string;
}

export type CambiosPerfil = Partial<Pick<Usuario, 'nombre' | 'telefono' | 'direccion'>>;

// ── Pedidos ──────────────────────────────────────────────────────────────────

/** Línea guardada en el pedido: copia nombre y precio del momento de la compra */
export interface LineaPedidoGuardada extends LineaPedido {
  nombre: string;
  /** Precio unitario con IVA incluido */
  precio: number;
  imagen: string;
}

/**
 * Estado del pago del pedido. "simulado": pedidos de la demo (localStorage), sin cobro. El resto son
 * los de la tabla estado_pago, que la API actualiza con Mollie (modo de pruebas).
 */
export type EstadoPago = 'simulado' | 'pendiente' | 'pagado' | 'fallido' | 'expirado' | 'cancelado' | 'reembolsado';

export interface CambioEstado {
  estado: OrderStatus;
  /** Fecha y hora ISO */
  fecha: string;
  /** Nombre de quien hizo el cambio */
  por: string;
}

export interface Pedido {
  /** PSB-AAAA-NNNN */
  id: string;
  /** Fecha y hora ISO de creación */
  fecha: string;
  estado: OrderStatus;
  entrega: DeliveryMethod;
  /** Sin valor: pedido de invitado (compra sin cuenta) */
  clienteId?: string;
  cliente: string;
  email: string;
  telefono?: string;
  /** Día de entrega o de recogida (YYYY-MM-DD) */
  fechaEntrega: string;
  /** Franja horaria elegida, p. ej. "10:00 – 13:00" (ver src/config/entrega.ts) */
  franja: string;
  /** Solo en pedidos a domicilio */
  direccion?: DireccionEntrega;
  notas?: string;
  /** Opcional solo por los pedidos guardados antes de añadirlo (todos eran simulados) */
  estadoPago?: EstadoPago;
  /** Costo de envío del momento de la compra, € con IVA (0 en recogida). Ver envioDe() */
  envio?: number;
  lineas: LineaPedidoGuardada[];
  historial: CambioEstado[];
}

/**
 * Lo que devuelve la consulta pública de seguimiento (/seguimiento). Es la misma forma que
 * devolverá la función de Supabase obtener_pedido_publico(p_id, p_email): solo el estado y el
 * contenido del pedido, sin datos de contacto ni quién hizo cada cambio.
 */
export interface PedidoPublico {
  id: string;
  fecha: string;
  estado: OrderStatus;
  entrega: DeliveryMethod;
  fechaEntrega: string;
  franja: string;
  estadoPago: EstadoPago;
  envio?: number;
  lineas: LineaPedidoGuardada[];
  historial: Pick<CambioEstado, 'estado' | 'fecha'>[];
}

export interface NuevoPedido {
  /** Sin valor: compra sin cuenta */
  clienteId?: string;
  cliente: string;
  email: string;
  telefono?: string;
  entrega: DeliveryMethod;
  fechaEntrega: string;
  franja: string;
  direccion?: DireccionEntrega;
  notas?: string;
  lineas: LineaPedido[];
}

export interface FiltroPedidos {
  clienteId?: string;
}

// ── Inventario ───────────────────────────────────────────────────────────────

/** Secciones de la carta (tabla menu) o categorías de producto (tabla producto) */
export type CategoriaInventario = SeccionMenuId | CategoriaProductoId;

/** Ítem del catálogo con su stock, tal como lo gestiona el admin */
export interface ItemInventario extends ItemCatalogo {
  categoria: CategoriaInventario;
  /** Unidades disponibles (entero ≥ 0). null = sin control de stock (los platos no llevan stock) */
  stock: number | null;
  /** Código de barras del envase (solo productos envasados) */
  codigoBarras?: string;
}

export interface DatosItemInventario {
  nombre: string;
  categoria: CategoriaInventario;
  /** Precio con IVA incluido */
  precio: number;
  /** null = sin control de stock */
  stock: number | null;
  descripcion?: string;
  disponible: boolean;
  /** Foto nueva elegida en el formulario (se sube al guardar). Sin foto se conserva la actual */
  foto?: File | null;
  /** Código de barras del envase; vacío = sin código. Los platos no llevan */
  codigoBarras?: string | null;
  /** Volumen elegido en la lista del panel; vacío o null = sin volumen */
  volumen?: string | null;
}

// ── Catering ─────────────────────────────────────────────────────────────────

export type ReservationStatus = 'pendiente' | 'confirmada' | 'cancelada' | 'realizada';

export type TipoEvento = 'cumpleanos' | 'familiar' | 'boda' | 'corporativo' | 'cultural' | 'concierto' | 'institucional' | 'otro';

/** Línea de una reserva: copia nombre y precio del momento de la solicitud (snapshot) */
export interface LineaReserva {
  itemId: string;
  nombre: string;
  /** Precio por porción con IVA incluido */
  precioUnit: number;
  cantidad: number;
  precioEstimado: boolean;
}

export interface Reserva {
  /** Id interno (para URLs) */
  id: string;
  /** RES-AAAA-NNNN, el que ve el cliente */
  codigo: string;
  estado: ReservationStatus;
  /** Fecha y hora ISO de la solicitud */
  creada: string;
  tipoEvento: TipoEvento;
  /** Texto tal como llegó si no es uno de los tipos conocidos (reservas antiguas o de prueba) */
  tipoEventoTexto?: string;
  invitados: number;
  /** Fecha del evento (YYYY-MM-DD) */
  fecha: string;
  /** HH:MM, si el cliente la indicó */
  hora?: string;
  /** Ciudad del evento */
  ciudad: string;
  /** "1234 AB". Opcional solo por las reservas guardadas antes de pedirlo */
  codigoPostal?: string;
  nombre: string;
  email: string;
  telefono?: string;
  comentarios?: string;
  items: LineaReserva[];
  subtotal: number;
  base: number;
  iva: number;
  total: number;
  clienteId?: string;
}

export interface NuevaReserva {
  tipoEvento: TipoEvento;
  invitados: number;
  fecha: string;
  hora?: string;
  ciudad: string;
  codigoPostal: string;
  nombre: string;
  email: string;
  telefono?: string;
  comentarios?: string;
  items: { id: string; cantidad: number }[];
  clienteId?: string;
}

export interface MenuCatering {
  id: string;
  nombre: string;
  descripcion: string;
  /** Precio por persona con IVA incluido */
  precioPorPersona: number;
  /** true mientras el precio por persona no esté confirmado */
  precioEstimado?: boolean;
  /** ids de platos del catálogo que incluye */
  platos: string[];
  activo: boolean;
}

export type CambiosMenu = Partial<Pick<MenuCatering, 'nombre' | 'descripcion' | 'precioPorPersona'>>;
