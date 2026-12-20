'use client';

// Catálogo de la tienda para los componentes de cliente. Lo recibe del layout raíz (que lo lee en
// el servidor) y lo registra en src/data para que itemPorId (carrito, catering, pedidos) use el mismo.
import { createContext, useContext, useMemo } from 'react';
import { CATEGORIAS_PRODUCTO, establecerCatalogo, type Catalogo, type CategoriaProductoId, type Plato, type Producto } from '@/data';

interface CatalogoContextValue extends Catalogo {
  /** Platos y especiales juntos */
  menu: Plato[];
  productosPorCategoria: (categoria: CategoriaProductoId) => Producto[];
  categorias: typeof CATEGORIAS_PRODUCTO;
}

const CatalogoContext = createContext<CatalogoContextValue | null>(null);

export function CatalogoProvider({ catalogo, children }: { catalogo: Catalogo; children: React.ReactNode }) {
  // Antes de pintar los hijos: el carrito resuelve sus líneas con itemPorId desde el primer render
  establecerCatalogo(catalogo);

  const value = useMemo<CatalogoContextValue>(
    () => ({
      ...catalogo,
      menu: [...catalogo.platos, ...catalogo.especiales],
      productosPorCategoria: (categoria) => catalogo.productos.filter((p) => p.categoria === categoria),
      categorias: CATEGORIAS_PRODUCTO,
    }),
    [catalogo],
  );

  return <CatalogoContext.Provider value={value}>{children}</CatalogoContext.Provider>;
}

export function useCatalogo(): CatalogoContextValue {
  const valor = useContext(CatalogoContext);
  if (!valor) throw new Error('useCatalogo debe usarse dentro de <CatalogoProvider>');
  return valor;
}
