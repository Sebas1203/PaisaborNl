// MOCK: datos semilla de la demo. El catálogo (precios, nombres, fotos) es el real de src/data;
// los clientes, pedidos, reservas y cantidades de stock son ficticios y se generan con fechas
// relativas a hoy para que el resumen del admin tenga datos.

import { DEMO_CLIENTE, ID_CLIENTE_DEMO } from '@/config/demo';
import { FRANJAS } from '@/config/entrega';
import { costeEnvio } from '@/config/envio';
import { itemPorId, PLATOS, PRODUCTOS } from '@/data';
import { direccionTexto, type DireccionEntrega } from '@/lib/entrega';
import { flujoDe } from '@/lib/pedidos';
import { calcularTotales } from '@/lib/precios';
import type { DeliveryMethod, OrderStatus } from '@/types';
import type { ItemInventario, MenuCatering, Pedido, Reserva, TipoEvento, Usuario } from '../tipos';

const DIA = 24 * 60 * 60 * 1000;
const MINUTO = 60 * 1000;
const ANIO = new Date().getFullYear();

/** YYYY-MM-DD en hora local */
export function isoDia(fecha: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${fecha.getFullYear()}-${p(fecha.getMonth() + 1)}-${p(fecha.getDate())}`;
}

// ── Clientes ficticios ───────────────────────────────────────────────────────

interface ClienteSemilla {
  id: string;
  nombre: string;
  email: string;
  direccion: DireccionEntrega;
}

const direccionFicticia = (n: number, letras: string): DireccionEntrega => ({
  calle: `Calle de ejemplo ${n}`,
  codigoPostal: `1000 ${letras}`,
  ciudad: 'Ámsterdam',
});

const CLIENTE_DEMO: ClienteSemilla = {
  id: ID_CLIENTE_DEMO,
  nombre: 'Cliente Demo',
  email: DEMO_CLIENTE.email || 'cliente.demo@example.com',
  direccion: direccionFicticia(1, 'AA'),
};
const CLIENTE_2: ClienteSemilla = {
  id: 'u-cliente-demo-2',
  nombre: 'Cliente demo 2',
  email: 'cliente.demo2@example.com',
  direccion: direccionFicticia(2, 'AB'),
};
const CLIENTE_3: ClienteSemilla = {
  id: 'u-cliente-demo-3',
  nombre: 'Cliente demo 3',
  email: 'cliente.demo3@example.com',
  direccion: direccionFicticia(3, 'AC'),
};

/** Usuarios sin contraseña (no pueden iniciar sesión): solo dan nombre a los pedidos semilla */
export function semillaUsuarios(): (Usuario & { passwordHash: string | null })[] {
  return [CLIENTE_2, CLIENTE_3].map(({ id, nombre, email, direccion }) => ({
    id,
    nombre,
    email,
    direccion: direccionTexto(direccion),
    rol: 'cliente',
    passwordHash: null,
  }));
}

// ── Inventario ───────────────────────────────────────────────────────────────

// MOCK: unidades de ejemplo. Algunas quedan bajo el umbral para ver la alerta de stock bajo.
const STOCK_SEMILLA: Record<string, number> = {
  'empanada-de-carne': 40,
  'empanada-de-pollo': 12,
  'empanada-de-queso': 6,
  'papa-rellena': 18,
  'hit-lulo': 3,
  'pony-malta': 24,
};
const STOCK_POR_DEFECTO = 20;

export function semillaInventario(): ItemInventario[] {
  const stock = (id: string) => STOCK_SEMILLA[id] ?? STOCK_POR_DEFECTO;
  return [
    ...PLATOS.map((plato) => ({ ...plato, categoria: plato.seccion, stock: stock(plato.id) }) as ItemInventario),
    ...PRODUCTOS.map((producto) => ({ ...producto, stock: stock(producto.id) })),
  ];
}

// ── Pedidos ──────────────────────────────────────────────────────────────────

const POR_EQUIPO = 'Equipo Paisabor';

function pedidoSemilla(
  numero: number,
  cliente: ClienteSemilla,
  diasAtras: number,
  entrega: DeliveryMethod,
  estado: OrderStatus,
  lineas: [string, number][],
): Pedido {
  const creado = Date.now() - diasAtras * DIA - 45 * MINUTO;
  const pasos = estado === 'cancelado' ? (['pendiente', 'cancelado'] as OrderStatus[]) : flujoDe(entrega).slice(0, flujoDe(entrega).indexOf(estado) + 1);
  return {
    id: `PSB-${ANIO}-${numero}`,
    fecha: new Date(creado).toISOString(),
    estado,
    entrega,
    clienteId: cliente.id,
    cliente: cliente.nombre,
    email: cliente.email,
    // Entrega el día siguiente a la compra, en la franja del medio
    fechaEntrega: isoDia(new Date(creado + DIA)),
    franja: FRANJAS[entrega][1],
    direccion: entrega === 'domicilio' ? cliente.direccion : undefined,
    estadoPago: 'simulado',
    envio: costeEnvio(entrega) ?? 0,
    lineas: lineas.flatMap(([id, cantidad]) => {
      const item = itemPorId(id);
      return item ? [{ id, cantidad, nombre: item.nombre, precio: item.precio, imagen: item.imagen }] : [];
    }),
    historial: pasos.map((paso, i) => ({
      estado: paso,
      fecha: new Date(creado + i * 8 * MINUTO).toISOString(),
      por: i === 0 ? cliente.nombre : POR_EQUIPO,
    })),
  };
}

export function semillaPedidos(): Pedido[] {
  return [
    pedidoSemilla(1001, CLIENTE_DEMO, 0, 'domicilio', 'pendiente', [['bandeja-paisa', 2], ['empanada-de-carne', 4], ['hit-lulo', 1]]),
    pedidoSemilla(1002, CLIENTE_DEMO, 2, 'recogida', 'entregado', [['sobrebarriga', 1], ['papa-rellena', 2], ['pony-malta', 1]]),
    pedidoSemilla(1003, CLIENTE_DEMO, 6, 'domicilio', 'cancelado', [['empanada-de-queso', 2], ['bunuelo', 4]]),
    pedidoSemilla(1004, CLIENTE_2, 0, 'recogida', 'confirmado', [['picada-x1-persona', 2], ['coca-cola', 2]]),
    pedidoSemilla(1005, CLIENTE_3, 0, 'domicilio', 'en_preparacion', [['porcion-de-lechona', 1], ['almojabana', 3], ['agua', 1]]),
    pedidoSemilla(1006, CLIENTE_2, 1, 'domicilio', 'en_preparacion', [['bandeja-paisa', 1], ['empanada-de-pollo', 3]]),
    pedidoSemilla(1007, CLIENTE_3, 3, 'domicilio', 'entregado', [['cazuela-de-frijoles', 2], ['pony-malta', 2]]),
    // Pide más empanadas de queso de las que hay: sirve para enseñar el error de stock al confirmar
    pedidoSemilla(1008, CLIENTE_2, 0, 'recogida', 'pendiente', [['empanada-de-queso', 8], ['hit-lulo', 2]]),
  ];
}

// ── Catering ─────────────────────────────────────────────────────────────────

// TODO: los menús de catering reales (composición y precio por persona) están por confirmar con Diana.
// Mientras tanto hay un menú por plato principal de la carta y el precio por persona es el del plato, marcado como estimado.
export function semillaMenus(): MenuCatering[] {
  return PLATOS.filter((plato) => plato.disponible && plato.seccion === 'platos-principales').map((plato) => ({
    id: `menu-${plato.id}`,
    nombre: `Menú ${plato.nombre}`,
    descripcion: plato.descripcion ?? '',
    precioPorPersona: plato.precio,
    precioEstimado: true,
    platos: [plato.id],
    activo: true,
  }));
}

// MOCK: solicitudes de ejemplo con varios platos; nombres y precios son los del catálogo real.
function reservaSemilla(
  numero: number,
  diasDesdeHoy: number,
  invitados: number,
  tipoEvento: TipoEvento,
  cliente: ClienteSemilla,
  estado: Reserva['estado'],
  platos: [string, number][],
): Reserva {
  const items = platos.flatMap(([id, cantidad]) => {
    const item = itemPorId(id);
    return item ? [{ itemId: id, nombre: item.nombre, precioUnit: item.precio, cantidad, precioEstimado: Boolean(item.precioEstimado) }] : [];
  });
  return {
    id: `r-semilla-${numero}`,
    codigo: `RES-${ANIO}-${String(numero).padStart(4, '0')}`,
    estado,
    creada: new Date(Date.now() - 2 * DIA).toISOString(),
    tipoEvento,
    invitados,
    fecha: isoDia(new Date(Date.now() + diasDesdeHoy * DIA)),
    ciudad: 'Ámsterdam',
    codigoPostal: cliente.direccion.codigoPostal,
    nombre: cliente.nombre,
    email: cliente.email,
    items,
    ...calcularTotales(items),
    clienteId: cliente.id,
  };
}

export function semillaReservas(): Reserva[] {
  return [
    reservaSemilla(1, 10, 25, 'corporativo', CLIENTE_2, 'pendiente', [['bandeja-paisa', 15], ['arroz-paisa', 10]]),
    reservaSemilla(2, 20, 40, 'boda', CLIENTE_3, 'confirmada', [['porcion-de-lechona', 25], ['picada-x1-persona', 15]]),
    reservaSemilla(3, -15, 15, 'cumpleanos', CLIENTE_DEMO, 'realizada', [['bandeja-paisa', 15]]),
  ];
}
