import type { CategoriaInventario } from '@/services/tipos';

/** Por debajo de estas unidades el inventario marca el ítem con alerta de stock bajo */
export const STOCK_BAJO_UMBRAL = 10;

export const CATEGORIAS_INVENTARIO: { id: CategoriaInventario; nombre: string }[] = [
  { id: 'platos', nombre: 'Platos típicos' },
  { id: 'especiales', nombre: 'Especiales de fin de semana' },
  { id: 'fritos', nombre: 'Fritos y pasabocas' },
  { id: 'empanadas', nombre: 'Empanadas' },
  { id: 'bebidas', nombre: 'Bebidas' },
];

/** Categorías que son platos del menú (tabla menu): no llevan stock */
export const CATEGORIAS_MENU: CategoriaInventario[] = ['platos', 'especiales'];
export const esCategoriaMenu = (id: CategoriaInventario) => CATEGORIAS_MENU.includes(id);

/** true si el ítem lleva control de stock y está por debajo del umbral */
export const stockBajo = (item: { stock: number | null }) => item.stock !== null && item.stock < STOCK_BAJO_UMBRAL;

/** Fotos del catálogo: lo mismo que admite el bucket "catalogo" de Supabase Storage */
export const FOTO_TIPOS = ['image/jpeg', 'image/png', 'image/webp'];
export const FOTO_MAX_MB = 5;

export const nombreCategoria = (id: CategoriaInventario) =>
  CATEGORIAS_INVENTARIO.find((c) => c.id === id)?.nombre ?? id;
