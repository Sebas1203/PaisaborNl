// Inventario real con Supabase: tablas producto (fritos, empanadas, bebidas) y menu (platos de la
// carta, por secciones). Las políticas RLS dejan escribir solo a las administradoras (es_admin()); las fotos
// van al bucket "catalogo" de Storage y su URL pública se guarda en la columna imagen.
import type { SupabaseClient } from '@supabase/supabase-js';
import { esCategoriaMenu } from '@/config/inventario';
import { supabaseNavegador } from '@/lib/supabase/navegador';
import { ServiceError } from '../errores';
import { slug as crearSlug, validarItem, type InventarioService } from '../inventario';
import type { CategoriaInventario, DatosItemInventario, ItemInventario } from '../tipos';

const BUCKET = 'catalogo';
const COLUMNAS_PRODUCTO =
  'id_producto, slug, nombre, descripcion, volumen, precio, precio_estimado, btw, stock, estado, imagen, codigo_barras, categoria_producto(codigo)';
const COLUMNAS_MENU = 'id_menu, slug, nombre, descripcion, volumen, precio, precio_estimado, btw, estado, categoria_menu, imagen';

type Estado = 'activo' | 'inactivo' | 'agotado';

interface FilaProducto {
  id_producto: number;
  slug: string;
  nombre: string;
  descripcion: string | null;
  volumen: string | null;
  precio: number;
  precio_estimado: boolean;
  btw: number;
  stock: number | null;
  estado: Estado;
  imagen: string | null;
  codigo_barras: string | null;
  categoria_producto: { codigo: string } | null;
}

interface FilaMenu {
  id_menu: number;
  slug: string;
  nombre: string;
  descripcion: string | null;
  volumen: string | null;
  precio: number;
  precio_estimado: boolean;
  btw: number;
  estado: Estado;
  categoria_menu: string;
  imagen: string | null;
}

type Fila = { tipo: 'producto'; fila: FilaProducto } | { tipo: 'menu'; fila: FilaMenu };

// ── De la base al modelo del panel ───────────────────────────────────────────

function comun(f: FilaProducto | FilaMenu, carpeta: 'productos' | 'menu') {
  return {
    id: f.slug,
    nombre: f.nombre,
    precio: Number(f.precio),
    precioEstimado: f.precio_estimado || undefined,
    btw: Number(f.btw),
    disponible: f.estado !== 'inactivo',
    // Sin foto subida, la de siempre de public/images (los productos de la semilla la tienen)
    imagen: f.imagen ?? `/images/${carpeta}/${f.slug}.jpg`,
    descripcion: f.descripcion ?? undefined,
    volumen: f.volumen ?? undefined,
  };
}

const desdeProducto = (f: FilaProducto): ItemInventario => ({
  ...comun(f, 'productos'),
  tipo: 'producto',
  categoria: (f.categoria_producto?.codigo ?? 'fritos') as CategoriaInventario,
  stock: f.stock === null ? null : Number(f.stock),
  codigoBarras: f.codigo_barras ?? undefined,
});

const desdeMenu = (f: FilaMenu): ItemInventario => ({
  ...comun(f, 'menu'),
  tipo: 'menu',
  categoria: f.categoria_menu as CategoriaInventario,
  stock: null,
});

const aItem = (f: Fila) => (f.tipo === 'producto' ? desdeProducto(f.fila) : desdeMenu(f.fila));

// ── Ayudas ───────────────────────────────────────────────────────────────────

function fallo(error: { code?: string; message?: string } | null, porDefecto: string): ServiceError {
  if (error?.code === '23505') return new ServiceError('Ya existe un producto o plato con ese nombre o ese código de barras.');
  if (error?.code === '42501' || error?.code === 'PGRST116') return new ServiceError('No tienes permiso para cambiar el inventario.');
  return new ServiceError(porDefecto);
}

async function buscarFila(supabase: SupabaseClient, id: string): Promise<Fila | null> {
  const producto = await supabase.from('producto').select(COLUMNAS_PRODUCTO).eq('slug', id).maybeSingle<FilaProducto>();
  if (producto.error) throw fallo(producto.error, 'No pudimos cargar el inventario.');
  if (producto.data) return { tipo: 'producto', fila: producto.data };
  const menu = await supabase.from('menu').select(COLUMNAS_MENU).eq('slug', id).maybeSingle<FilaMenu>();
  if (menu.error) throw fallo(menu.error, 'No pudimos cargar el inventario.');
  return menu.data ? { tipo: 'menu', fila: menu.data } : null;
}

async function exigirFila(supabase: SupabaseClient, id: string): Promise<Fila> {
  const fila = await buscarFila(supabase, id);
  if (!fila) throw new ServiceError('Ese producto ya no existe en el inventario.');
  return fila;
}

/** Slug libre en las dos tablas: "empanada-de-carne", "empanada-de-carne-2"... */
async function slugLibre(supabase: SupabaseClient, nombre: string): Promise<string> {
  const base = crearSlug(nombre) || 'producto';
  for (let n = 1; ; n++) {
    const candidato = n === 1 ? base : `${base}-${n}`;
    if (!(await buscarFila(supabase, candidato))) return candidato;
  }
}

const EXTENSION: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

/** Sube la foto con un nombre único (nunca pisa otra) y devuelve su URL pública y su ruta */
async function subirFoto(supabase: SupabaseClient, carpeta: 'productos' | 'menu', slug: string, foto: File) {
  const ruta = `${carpeta}/${slug}-${Date.now()}.${EXTENSION[foto.type] ?? 'jpg'}`;
  const { error } = await supabase.storage.from(BUCKET).upload(ruta, foto, { contentType: foto.type, cacheControl: '31536000', upsert: false });
  if (error) throw new ServiceError('No pudimos subir la foto. Revisa que sea JPEG, PNG o WebP de menos de 5 MB.');
  return { url: supabase.storage.from(BUCKET).getPublicUrl(ruta).data.publicUrl, ruta };
}

/** Ruta dentro del bucket si la URL es una foto subida por el panel (las de public/images no se tocan) */
function rutaEnBucket(url: string | null): string | null {
  const marca = `/storage/v1/object/public/${BUCKET}/`;
  return url?.includes(marca) ? decodeURIComponent(url.split(marca)[1] ?? '') || null : null;
}

async function borrarFoto(supabase: SupabaseClient, ruta: string | null) {
  // Sin consecuencias si falla: como mucho queda una foto sin usar en el bucket
  if (ruta) await supabase.storage.from(BUCKET).remove([ruta]);
}

const estadoSegun = (disponible: boolean): Estado => (disponible ? 'activo' : 'inactivo');

// ── Servicio ─────────────────────────────────────────────────────────────────

export const supabaseInventarioService: InventarioService = {
  async listar() {
    const supabase = supabaseNavegador();
    const [menus, productos] = await Promise.all([
      supabase.from('menu').select(COLUMNAS_MENU).order('orden').order('nombre').returns<FilaMenu[]>(),
      supabase.from('producto').select(COLUMNAS_PRODUCTO).eq('vendible', true).order('orden').order('nombre').returns<FilaProducto[]>(),
    ]);
    if (menus.error || productos.error) throw fallo(menus.error ?? productos.error, 'No pudimos cargar el inventario.');
    return [...menus.data.map(desdeMenu), ...productos.data.map(desdeProducto)];
  },

  async obtener(id) {
    const fila = await buscarFila(supabaseNavegador(), id);
    return fila ? aItem(fila) : null;
  },

  async crear(datos: DatosItemInventario) {
    const invalido = validarItem(datos);
    if (invalido) throw new ServiceError(invalido);
    const supabase = supabaseNavegador();
    const esMenu = esCategoriaMenu(datos.categoria);
    const slug = await slugLibre(supabase, datos.nombre);
    const foto = datos.foto ? await subirFoto(supabase, esMenu ? 'menu' : 'productos', slug, datos.foto) : null;

    const comunes = {
      slug,
      nombre: datos.nombre.trim(),
      descripcion: datos.descripcion?.trim() || null,
      volumen: datos.volumen || null,
      precio: datos.precio,
      estado: estadoSegun(datos.disponible),
      imagen: foto?.url ?? null,
    };

    let fila: Fila;
    if (esMenu) {
      const { data, error } = await supabase
        .from('menu')
        .insert({ ...comunes, categoria_menu: datos.categoria })
        .select(COLUMNAS_MENU)
        .single<FilaMenu>();
      if (error) {
        await borrarFoto(supabase, foto?.ruta ?? null);
        throw fallo(error, 'No pudimos crear el plato.');
      }
      fila = { tipo: 'menu', fila: data };
    } else {
      const categoria = await supabase.from('categoria_producto').select('id_categoria').eq('codigo', datos.categoria).single<{ id_categoria: number }>();
      if (categoria.error) {
        await borrarFoto(supabase, foto?.ruta ?? null);
        throw new ServiceError('Esa categoría no existe en la base de datos.');
      }
      const { data, error } = await supabase
        .from('producto')
        .insert({ ...comunes, id_categoria: categoria.data.id_categoria, stock: datos.stock, codigo_barras: datos.codigoBarras?.trim() || null, vendible: true })
        .select(COLUMNAS_PRODUCTO)
        .single<FilaProducto>();
      if (error) {
        await borrarFoto(supabase, foto?.ruta ?? null);
        throw fallo(error, 'No pudimos crear el producto.');
      }
      fila = { tipo: 'producto', fila: data };
    }
    return aItem(fila);
  },

  async editar(id, cambios) {
    const invalido = validarItem(cambios, true);
    if (invalido) throw new ServiceError(invalido);
    const supabase = supabaseNavegador();
    const actual = await exigirFila(supabase, id);
    if (cambios.categoria !== undefined && esCategoriaMenu(cambios.categoria) !== (actual.tipo === 'menu'))
      throw new ServiceError('Un plato no se puede convertir en producto ni al revés: crea uno nuevo y desactiva este.');

    const datos: Record<string, unknown> = {};
    if (cambios.nombre !== undefined) datos.nombre = cambios.nombre.trim();
    if (cambios.descripcion !== undefined) datos.descripcion = cambios.descripcion.trim() || null;
    if (cambios.volumen !== undefined) datos.volumen = cambios.volumen || null;
    if (cambios.precio !== undefined && cambios.precio !== Number(actual.fila.precio)) {
      datos.precio = cambios.precio;
      datos.precio_estimado = false; // un precio escrito por la administradora ya es el real
    }
    // "agotado" lo pone y lo quita la base según el stock; aquí solo se activa o desactiva
    if (cambios.disponible !== undefined && cambios.disponible !== (actual.fila.estado !== 'inactivo'))
      datos.estado = estadoSegun(cambios.disponible);

    if (actual.tipo === 'menu') {
      if (cambios.categoria !== undefined && cambios.categoria !== actual.fila.categoria_menu) datos.categoria_menu = cambios.categoria;
    } else {
      if (cambios.stock !== undefined && cambios.stock !== (actual.fila.stock === null ? null : Number(actual.fila.stock))) datos.stock = cambios.stock;
      if (cambios.codigoBarras !== undefined) {
        const codigo = cambios.codigoBarras?.trim() || null;
        if (codigo !== actual.fila.codigo_barras) datos.codigo_barras = codigo;
      }
      if (cambios.categoria !== undefined && cambios.categoria !== actual.fila.categoria_producto?.codigo) {
        const categoria = await supabase.from('categoria_producto').select('id_categoria').eq('codigo', cambios.categoria).single<{ id_categoria: number }>();
        if (categoria.error) throw new ServiceError('Esa categoría no existe en la base de datos.');
        datos.id_categoria = categoria.data.id_categoria;
      }
    }

    const foto = cambios.foto ? await subirFoto(supabase, actual.tipo === 'menu' ? 'menu' : 'productos', id, cambios.foto) : null;
    if (foto) datos.imagen = foto.url;
    if (Object.keys(datos).length === 0) return aItem(actual);

    const tabla = actual.tipo === 'menu' ? 'menu' : 'producto';
    const clave = actual.tipo === 'menu' ? { id_menu: actual.fila.id_menu } : { id_producto: actual.fila.id_producto };
    const { data, error } = await supabase
      .from(tabla)
      .update(datos)
      .match(clave)
      .select(actual.tipo === 'menu' ? COLUMNAS_MENU : COLUMNAS_PRODUCTO)
      .single();
    if (error) {
      await borrarFoto(supabase, foto?.ruta ?? null);
      throw fallo(error, 'No pudimos guardar los cambios.');
    }
    if (foto) await borrarFoto(supabase, rutaEnBucket(actual.fila.imagen));
    return actual.tipo === 'menu' ? desdeMenu(data as unknown as FilaMenu) : desdeProducto(data as unknown as FilaProducto);
  },

  async cambiarDisponibilidad(id, disponible) {
    return supabaseInventarioService.editar(id, { disponible });
  },

  async ajustarStock(id, cantidad) {
    if (!Number.isInteger(cantidad) || cantidad === 0) throw new ServiceError('Indica un número entero de unidades distinto de 0.');
    const supabase = supabaseNavegador();
    const actual = await exigirFila(supabase, id);
    if (actual.tipo === 'menu') throw new ServiceError('Los platos no llevan stock.');
    if (actual.fila.stock === null) throw new ServiceError('Este producto no lleva control de stock. Edítalo para indicar las unidades.');
    const stock = Number(actual.fila.stock);
    if (stock + cantidad < 0) throw new ServiceError(`El stock no puede quedar en negativo (quedan ${stock}).`);

    // Solo si nadie lo cambió entre la lectura y la escritura (dos administradoras a la vez)
    const { data, error } = await supabase
      .from('producto')
      .update({ stock: stock + cantidad })
      .eq('id_producto', actual.fila.id_producto)
      .eq('stock', stock)
      .select(COLUMNAS_PRODUCTO)
      .maybeSingle<FilaProducto>();
    if (error) throw fallo(error, 'No pudimos ajustar el stock.');
    if (!data) throw new ServiceError('El stock cambió mientras tanto. Recarga la página y vuelve a intentarlo.');
    return desdeProducto(data);
  },

  async buscarPorCodigo(codigo) {
    const { data, error } = await supabaseNavegador()
      .from('producto')
      .select(COLUMNAS_PRODUCTO)
      .eq('codigo_barras', codigo.trim())
      .maybeSingle<FilaProducto>();
    if (error) throw fallo(error, 'No pudimos buscar ese código.');
    return data ? desdeProducto(data) : null;
  },
};
