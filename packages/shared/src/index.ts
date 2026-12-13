// Contrato compartido entre apps/web y apps/api.
// Los códigos coinciden con las tablas de referencia de la base (columna "codigo"); los id numéricos
// viven solo en la base y nunca se escriben a mano en el código.

export const ESTADOS_PEDIDO = [
  'pendiente',
  'confirmado',
  'en_preparacion',
  'listo',
  'enviado',
  'entregado',
  'cancelado',
] as const;
export type EstadoPedido = (typeof ESTADOS_PEDIDO)[number];

export const ESTADOS_PAGO = ['pendiente', 'pagado', 'fallido', 'expirado', 'cancelado', 'reembolsado'] as const;
export type EstadoPago = (typeof ESTADOS_PAGO)[number];

export const TIPOS_ENTREGA = ['domicilio', 'recoger'] as const;
export type TipoEntrega = (typeof TIPOS_ENTREGA)[number];

export const TIPOS_ITEM = ['menu', 'producto'] as const;
export type TipoItem = (typeof TIPOS_ITEM)[number];

export const TIPOS_AJUSTE_STOCK = ['compra', 'merma', 'ajuste'] as const;
export type TipoAjusteStock = (typeof TIPOS_AJUSTE_STOCK)[number];

/** Una línea del carrito tal como la recibe la API (el precio siempre lo pone la base). */
export interface ItemPedido {
  tipo: TipoItem;
  slug: string;
  cantidad: number;
}
