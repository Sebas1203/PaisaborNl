// Dirección pública principal de la tienda (sin barra final): base de las URL canónicas, del sitemap
// y de Open Graph. Viene de NEXT_PUBLIC_SITE_URL (se lee al compilar) o, si no está, de EMPRESA.webUrl.
// Debe ser el dominio principal (p. ej. https://paisabor.com, sin «www»): Google toma las canónicas
// como la dirección buena de cada página.
import type { MetadataRoute } from 'next';
import { EMPRESA } from './empresa';

export const URL_SITIO = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || EMPRESA.webUrl).replace(/\/+$/, '');

type Frecuencia = NonNullable<MetadataRoute.Sitemap[number]['changeFrequency']>;

/** Páginas públicas del sitemap. Carrito, pago, cuenta, seguimiento y panel no se indexan */
export const PAGINAS_SITEMAP: { ruta: string; prioridad: number; frecuencia: Frecuencia }[] = [
  { ruta: '/catalogo', prioridad: 1, frecuencia: 'daily' },
  { ruta: '/catalogo/platos-tipicos', prioridad: 0.9, frecuencia: 'daily' },
  { ruta: '/catalogo/productos', prioridad: 0.9, frecuencia: 'daily' },
  { ruta: '/catering', prioridad: 0.8, frecuencia: 'monthly' },
  { ruta: '/catering/reservar', prioridad: 0.6, frecuencia: 'monthly' },
  { ruta: '/quienes-somos', prioridad: 0.6, frecuencia: 'monthly' },
  { ruta: '/terminos', prioridad: 0.2, frecuencia: 'yearly' },
  { ruta: '/privacidad', prioridad: 0.2, frecuencia: 'yearly' },
];

/** alternates de la metadata de una página: su URL canónica (relativa a metadataBase = URL_SITIO) */
export const canonica = (ruta: string) => ({ canonical: ruta });
