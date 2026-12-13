import path from 'node:path';
import type { NextConfig } from 'next';

// Mismo criterio que src/config/prototipo.ts: prototipo salvo NEXT_PUBLIC_PROTOTIPO=false
const MODO_PROTOTIPO = process.env.NEXT_PUBLIC_PROTOTIPO !== 'false';

// Raíz del monorepo (apps/web -> ../..). npm, Vercel y Docker ejecutan el build desde apps/web.
const RAIZ_MONOREPO = path.join(process.cwd(), '..', '..');

const nextConfig: NextConfig = {
  // Docker (Coolify): servidor mínimo en .next/standalone. En Vercel no hace falta y queda desactivado.
  output: process.env.NEXT_OUTPUT_STANDALONE === 'true' ? 'standalone' : undefined,
  outputFileTracingRoot: RAIZ_MONOREPO,
  turbopack: { root: RAIZ_MONOREPO },
  // Prototipo de prueba: cabecera noindex en todas las respuestas (también imágenes y archivos)
  async headers() {
    return MODO_PROTOTIPO ? [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }] : [];
  },
  // Rutas antiguas de la cuenta y del admin (antes de la zona de cliente y el inventario unificado)
  async redirects() {
    return [
      { source: '/cuenta', destination: '/perfil', permanent: false },
      { source: '/cuenta/editar', destination: '/perfil/editar', permanent: false },
      { source: '/cuenta/pedidos', destination: '/mis-pedidos', permanent: false },
      { source: '/cuenta/pedidos/:id', destination: '/mis-pedidos/:id', permanent: false },
      { source: '/admin/productos', destination: '/admin/inventario', permanent: false },
      { source: '/admin/productos/nuevo', destination: '/admin/inventario/nuevo', permanent: false },
      { source: '/admin/menus/editar', destination: '/admin/menus', permanent: false },
    ];
  },
};

export default nextConfig;
