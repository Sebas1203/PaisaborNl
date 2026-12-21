// Inventario (productos y platos del menú con su stock): interfaz + implementación mock.
// Con Supabase: services/supabase/inventario.ts (tablas producto y menu con RLS: lectura pública,
// escritura solo administradoras; fotos en el bucket "catalogo" de Storage).

import { BTW_RATE } from '@/config/fiscal';
import { CATEGORIAS_MENU, FOTO_MAX_MB, FOTO_TIPOS } from '@/config/inventario';
import { ServiceError } from './errores';
import { CLAVES, copia, espera, guardar, leer } from './mock/almacen';
import { semillaInventario } from './mock/semilla';
import type { CategoriaInventario, DatosItemInventario, ItemInventario, LineaPedido } from './tipos';

export interface InventarioService {
  listar(): Promise<ItemInventario[]>;
  obtener(id: string): Promise<ItemInventario | null>;
  crear(datos: DatosItemInventario): Promise<ItemInventario>;
  editar(id: string, cambios: Partial<DatosItemInventario>): Promise<ItemInventario>;
  /** Activar / desactivar la disponibilidad en la tienda */
  cambiarDisponibilidad(id: string, disponible: boolean): Promise<ItemInventario>;
  /** Suma (entrada) o resta (salida) unidades; el stock nunca queda negativo */
  ajustarStock(id: string, cantidad: number): Promise<ItemInventario>;
  /** Producto con ese código de barras (lo lee la pistola del panel), o null */
  buscarPorCodigo(codigo: string): Promise<ItemInventario | null>;
}

const CATEGORIAS: CategoriaInventario[] = [...CATEGORIAS_MENU, 'fritos', 'empanadas', 'bebidas'];

/** Misma regla que la base (producto_codigo_barras_formato): lo que teclea una pistola lectora */
export const CODIGO_BARRAS = /^[0-9A-Za-z-]{4,64}$/;
/** Misma regla que la base (producto_volumen_check y menu_volumen_check): "330 ml", "1,5 L" */
const VOLUMEN = /^[0-9]+(,[0-9]+)? (ml|L)$/;

/** Validación compartida con los formularios. parcial: solo valida los campos presentes */
export function validarItem(datos: Partial<DatosItemInventario>, parcial = false): string | null {
  const falta = (v: unknown) => !parcial && v === undefined;
  if (falta(datos.nombre) || (datos.nombre !== undefined && !datos.nombre.trim())) return 'El nombre es obligatorio.';
  if (falta(datos.categoria) || (datos.categoria !== undefined && !CATEGORIAS.includes(datos.categoria)))
    return 'Elige una categoría.';
  if (falta(datos.precio) || (datos.precio !== undefined && !(Number.isFinite(datos.precio) && datos.precio > 0)))
    return 'El precio debe ser mayor que 0.';
  // null = sin control de stock
  if (datos.stock !== undefined && datos.stock !== null && !(Number.isInteger(datos.stock) && datos.stock >= 0))
    return 'El stock debe ser un número entero igual o mayor que 0 (o vacío si no llevas el stock).';
  if (datos.codigoBarras && !CODIGO_BARRAS.test(datos.codigoBarras.trim()))
    return 'El código de barras solo puede tener números, letras o guiones (de 4 a 64).';
  if (datos.volumen && !VOLUMEN.test(datos.volumen)) return 'Elige un volumen de la lista.';
  return datos.foto ? validarFoto(datos.foto) : null;
}

/** Misma regla que el bucket de Storage: JPEG, PNG o WebP de hasta FOTO_MAX_MB */
export function validarFoto(foto: File): string | null {
  if (!FOTO_TIPOS.includes(foto.type)) return 'La foto debe ser JPEG, PNG o WebP.';
  if (foto.size > FOTO_MAX_MB * 1024 * 1024) return `La foto no puede pasar de ${FOTO_MAX_MB} MB.`;
  return null;
}

// ── Implementación mock ──────────────────────────────────────────────────────

const tabla = () => leer<ItemInventario[]>(CLAVES.inventario, semillaInventario);

export function slug(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function aplicarCategoria(item: ItemInventario, categoria: CategoriaInventario) {
  item.categoria = categoria;
  item.tipo = CATEGORIAS_MENU.includes(categoria) ? 'menu' : 'producto';
}

function buscar(lista: ItemInventario[], id: string): ItemInventario {
  const item = lista.find((i) => i.id === id);
  if (!item) throw new ServiceError('Ese producto ya no existe en el inventario.');
  return item;
}

/** MOCK: sin almacén donde subirla, la foto elegida se ve mientras dure la sesión del navegador */
const fotoLocal = (foto: File) => URL.createObjectURL(foto);

/** Ítems del inventario sin retardo: lo usa el mock de pedidos para precios y disponibilidad */
export const leerInventarioMock = () => copia(tabla());

/**
 * Descuenta el stock de las líneas de un pedido. Si alguna no alcanza, no descuenta nada
 * y lanza el error. Los ítems sin control de stock (null) no descuentan.
 */
export function descontarStockMock(lineas: LineaPedido[]): void {
  const lista = tabla();
  const faltantes = lineas.flatMap(({ id, cantidad }) => {
    const item = lista.find((i) => i.id === id);
    if (!item) return [`${id} (no está en el inventario)`];
    return item.stock !== null && item.stock < cantidad ? [`${item.nombre} (quedan ${item.stock}, se piden ${cantidad})`] : [];
  });
  if (faltantes.length) throw new ServiceError(`Stock insuficiente: ${faltantes.join('; ')}.`);
  for (const { id, cantidad } of lineas) {
    const item = buscar(lista, id);
    if (item.stock !== null) item.stock -= cantidad;
  }
  guardar(CLAVES.inventario, lista);
}

export const mockInventarioService: InventarioService = {
  async listar() {
    await espera();
    return copia(tabla());
  },

  async obtener(id) {
    await espera();
    return copia(tabla().find((i) => i.id === id) ?? null);
  },

  async crear(datos) {
    await espera();
    const error = validarItem(datos);
    if (error) throw new ServiceError(error);
    const lista = tabla();
    const base = slug(datos.nombre) || 'producto';
    let id = base;
    for (let n = 2; lista.some((i) => i.id === id); n++) id = `${base}-${n}`;
    const item = {
      id,
      nombre: datos.nombre.trim(),
      precio: datos.precio,
      btw: BTW_RATE,
      disponible: datos.disponible,
      stock: CATEGORIAS_MENU.includes(datos.categoria) ? null : datos.stock,
      descripcion: datos.descripcion?.trim() || undefined,
      volumen: datos.volumen || undefined,
      codigoBarras: CATEGORIAS_MENU.includes(datos.categoria) ? undefined : datos.codigoBarras?.trim() || undefined,
    } as ItemInventario;
    if (item.codigoBarras && lista.some((i) => i.codigoBarras === item.codigoBarras)) throw new ServiceError('Ese código de barras ya es de otro producto.');
    aplicarCategoria(item, datos.categoria);
    item.imagen = datos.foto ? fotoLocal(datos.foto) : `/images/${item.tipo === 'menu' ? 'menu' : 'productos'}/${id}.jpg`;
    lista.push(item);
    guardar(CLAVES.inventario, lista);
    return copia(item);
  },

  async editar(id, cambios) {
    await espera();
    const error = validarItem(cambios, true);
    if (error) throw new ServiceError(error);
    const lista = tabla();
    const item = buscar(lista, id);
    if (cambios.nombre !== undefined) item.nombre = cambios.nombre.trim();
    if (cambios.precio !== undefined && cambios.precio !== item.precio) {
      item.precio = cambios.precio;
      item.precioEstimado = undefined;
    }
    if (cambios.stock !== undefined && item.tipo === 'producto') item.stock = cambios.stock;
    if (cambios.descripcion !== undefined) item.descripcion = cambios.descripcion.trim() || undefined;
    if (cambios.volumen !== undefined) item.volumen = cambios.volumen || undefined;
    if (cambios.disponible !== undefined) item.disponible = cambios.disponible;
    if (cambios.categoria !== undefined) aplicarCategoria(item, cambios.categoria);
    if (cambios.foto) item.imagen = fotoLocal(cambios.foto);
    if (cambios.codigoBarras !== undefined && item.tipo === 'producto') {
      const codigo = cambios.codigoBarras?.trim() || undefined;
      if (codigo && lista.some((i) => i.id !== id && i.codigoBarras === codigo)) throw new ServiceError('Ese código de barras ya es de otro producto.');
      item.codigoBarras = codigo;
    }
    guardar(CLAVES.inventario, lista);
    return copia(item);
  },

  async cambiarDisponibilidad(id, disponible) {
    await espera();
    const lista = tabla();
    const item = buscar(lista, id);
    item.disponible = disponible;
    guardar(CLAVES.inventario, lista);
    return copia(item);
  },

  async ajustarStock(id, cantidad) {
    await espera();
    if (!Number.isInteger(cantidad) || cantidad === 0) throw new ServiceError('Indica un número entero de unidades distinto de 0.');
    const lista = tabla();
    const item = buscar(lista, id);
    if (item.stock === null) throw new ServiceError('Este producto no lleva control de stock. Edítalo para indicar las unidades.');
    if (item.stock + cantidad < 0) throw new ServiceError(`El stock no puede quedar en negativo (quedan ${item.stock}).`);
    item.stock += cantidad;
    guardar(CLAVES.inventario, lista);
    return copia(item);
  },

  async buscarPorCodigo(codigo) {
    await espera();
    return copia(tabla().find((i) => i.codigoBarras === codigo.trim()) ?? null);
  },
};
