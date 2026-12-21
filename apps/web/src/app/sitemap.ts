import type { MetadataRoute } from 'next';
import { MODO_PROTOTIPO } from '@/config/prototipo';
import { PAGINAS_SITEMAP, URL_SITIO } from '@/config/sitio';

// sitemap.xml con las páginas públicas de la tienda. En modo prototipo va vacío: no se indexa nada
// (ver robots.ts).
export default function sitemap(): MetadataRoute.Sitemap {
  if (MODO_PROTOTIPO) return [];
  return PAGINAS_SITEMAP.map(({ ruta, prioridad, frecuencia }) => ({
    url: `${URL_SITIO}${ruta}`,
    changeFrequency: frecuencia,
    priority: prioridad,
  }));
}
