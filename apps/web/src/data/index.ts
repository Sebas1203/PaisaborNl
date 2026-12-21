// Punto único de acceso al catálogo (menú + productos). El carrito y los pedidos usan esto.
// Con Supabase, el catálogo real llega del servidor (src/services/supabase/catalogo.ts) y
// CatalogoProvider lo registra aquí con establecerCatalogo; sin Supabase queda el catálogo fijo.

import { PLATOS } from "./menu";
import { PRODUCTOS } from "./productos";
import type { Catalogo, ItemCatalogo } from "./tipos";

export { PLATOS, SECCIONES_MENU, platosDeSeccion, BTW_ALIMENTOS } from "./menu";
export { PRODUCTOS, CATEGORIAS_PRODUCTO, productosPorCategoria } from "./productos";
export type * from "./tipos";

/** Catálogo de src/data: modo demo y reserva si la base no responde */
export const CATALOGO_FIJO: Catalogo = { platos: PLATOS, productos: PRODUCTOS };

const aLista = (c: Catalogo): ItemCatalogo[] => [...c.platos, ...c.productos];

// Es el mismo para todos los visitantes (datos públicos), así que basta un valor por módulo
let actual: ItemCatalogo[] = aLista(CATALOGO_FIJO);

/** Lo llama CatalogoProvider con el catálogo que trae el servidor */
export function establecerCatalogo(catalogo: Catalogo): void {
  actual = aLista(catalogo);
}

export const itemPorId = (id: string) => actual.find((i) => i.id === id);

/** Para las líneas de pedidos de la base, que guardan el nombre y no el slug */
export const itemPorNombre = (nombre: string) => actual.find((i) => i.nombre === nombre);
