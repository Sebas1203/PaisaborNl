// Catálogo público de la tienda leído de Supabase en el servidor (solo componentes de servidor).
// Las políticas RLS ya filtran lo que ve un visitante: platos activos y productos activos y vendibles.
// Sin Supabase configurado, o si la base no responde, se usa el catálogo fijo de src/data.
import { createClient } from '@supabase/supabase-js';
import { connection } from 'next/server';
import { cache } from 'react';
import { SUPABASE_ACTIVO, SUPABASE_ANON_KEY, SUPABASE_URL } from '@/config/supabase';
import { CATALOGO_FIJO, CATEGORIAS_PRODUCTO, SECCIONES_MENU, type Catalogo } from '@/data';
import type { CategoriaProductoId, Plato, Producto, SeccionMenuId } from '@/data';

interface FilaBase {
  slug: string;
  nombre: string;
  descripcion: string | null;
  volumen: string | null;
  precio: number;
  precio_estimado: boolean;
  btw: number;
  estado: 'activo' | 'inactivo' | 'agotado';
  imagen: string | null;
}

interface FilaMenu extends FilaBase {
  categoria_menu: string;
}

interface FilaProducto extends FilaBase {
  categoria_producto: { codigo: string } | null;
}

const COMUNES = 'slug, nombre, descripcion, volumen, precio, precio_estimado, btw, estado, imagen';
const CATEGORIAS = new Set<string>(CATEGORIAS_PRODUCTO.map((c) => c.id));
const SECCIONES = new Set<string>(SECCIONES_MENU.map((s) => s.id));

function comun(f: FilaBase, carpeta: 'menu' | 'productos') {
  return {
    id: f.slug,
    nombre: f.nombre,
    precio: Number(f.precio),
    precioEstimado: f.precio_estimado || undefined,
    btw: Number(f.btw),
    disponible: f.estado === 'activo',
    // Sin foto subida desde el panel, la de public/images (si no existe, ItemImage pone el logo)
    imagen: f.imagen ?? `/images/${carpeta}/${f.slug}.jpg`,
    descripcion: f.descripcion ?? undefined,
    volumen: f.volumen ?? undefined,
  };
}

function aPlato(f: FilaMenu): Plato | null {
  // Una sección que la tienda aún no sabe mostrar no rompe la página: el plato se omite
  if (!SECCIONES.has(f.categoria_menu)) return null;
  return { ...comun(f, 'menu'), tipo: 'menu', seccion: f.categoria_menu as SeccionMenuId };
}

function aProducto(f: FilaProducto): Producto | null {
  const categoria = f.categoria_producto?.codigo;
  // Una categoría que la tienda aún no sabe mostrar no rompe la página: el producto se omite
  if (!categoria || !CATEGORIAS.has(categoria)) return null;
  return { ...comun(f, 'productos'), tipo: 'producto', categoria: categoria as CategoriaProductoId };
}

async function leer(): Promise<Catalogo> {
  if (!SUPABASE_ACTIVO) return CATALOGO_FIJO;
  // Nunca durante el build: el catálogo se lee en cada visita, no se congela en la imagen de Docker
  await connection();
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    // Sin caché: un cambio del panel (precio, foto, disponibilidad) se ve en la siguiente visita
    global: { fetch: (url, init) => fetch(url, { ...init, cache: 'no-store' }) },
  });
  const [menu, productos] = await Promise.all([
    supabase.from('menu').select(`${COMUNES}, categoria_menu`).order('orden').order('nombre').returns<FilaMenu[]>(),
    supabase.from('producto').select(`${COMUNES}, categoria_producto(codigo)`).order('orden').order('nombre').returns<FilaProducto[]>(),
  ]);
  if (menu.error || productos.error) {
    console.error('No se pudo leer el catálogo de Supabase; se muestra el catálogo fijo.', menu.error ?? productos.error);
    return CATALOGO_FIJO;
  }
  return {
    platos: menu.data.map(aPlato).filter((p): p is Plato => p !== null),
    productos: productos.data.map(aProducto).filter((p): p is Producto => p !== null),
  };
}

/** Catálogo de la petición en curso (una sola lectura aunque lo pidan el layout y la página) */
export const obtenerCatalogo = cache(leer);
