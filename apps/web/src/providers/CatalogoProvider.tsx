'use client';

// Catálogo de la tienda para los componentes de cliente. Lo recibe del layout raíz (que lo lee en
// el servidor) y lo registra en src/data para que itemPorId (carrito, catering, pedidos) use el mismo.
import { createContext, useContext, useMemo } from 'react';
import type { Horario } from '@/config/horario';
import {
  CATEGORIAS_PRODUCTO,
  establecerCatalogo,
  SECCIONES_MENU,
  type Catalogo,
  type CategoriaProductoId,
  type Plato,
  type Producto,
} from '@/data';

interface CatalogoContextValue extends Catalogo {
  /** Todos los platos de la carta */
  menu: Plato[];
  productosPorCategoria: (categoria: CategoriaProductoId) => Producto[];
  categorias: typeof CATEGORIAS_PRODUCTO;
  secciones: typeof SECCIONES_MENU;
  /** Horario del restaurante (recogida y atención online), editable en /admin/horario */
  horario: Horario;
}

const CatalogoContext = createContext<CatalogoContextValue | null>(null);

export function CatalogoProvider({ catalogo, horario, children }: { catalogo: Catalogo; horario: Horario; children: React.ReactNode }) {
  // Antes de pintar los hijos: el carrito resuelve sus líneas con itemPorId desde el primer render
  establecerCatalogo(catalogo);

  const value = useMemo<CatalogoContextValue>(
    () => ({
      ...catalogo,
      menu: catalogo.platos,
      productosPorCategoria: (categoria) => catalogo.productos.filter((p) => p.categoria === categoria),
      categorias: CATEGORIAS_PRODUCTO,
      secciones: SECCIONES_MENU,
      horario,
    }),
    [catalogo, horario],
  );

  return <CatalogoContext.Provider value={value}>{children}</CatalogoContext.Provider>;
}

export function useCatalogo(): CatalogoContextValue {
  const valor = useContext(CatalogoContext);
  if (!valor) throw new Error('useCatalogo debe usarse dentro de <CatalogoProvider>');
  return valor;
}
