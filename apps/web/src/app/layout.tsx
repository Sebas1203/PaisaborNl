import type { Metadata } from 'next';
import React from 'react';
import '@fontsource-variable/epilogue';
import '@fontsource-variable/epilogue/wght-italic.css';
import '@fontsource-variable/work-sans';
import '@fontsource-variable/work-sans/wght-italic.css';
import './globals.css';
import { BarraPrototipo } from '@/components/layout/BarraPrototipo';
import { MODO_PROTOTIPO } from '@/config/prototipo';
import { CartProvider } from '@/features/cart/CartProvider';
import { AuthProvider } from '@/providers/AuthProvider';
import { CatalogoProvider } from '@/providers/CatalogoProvider';
import { obtenerCatalogo } from '@/services/supabase/catalogo';

const DESCRIPCION =
  'Comida colombiana en Ámsterdam: platos típicos, empanadas, fritos, bebidas y catering con receta tradicional antioqueña. Pide online para recoger en tienda o recibir a domicilio en Ámsterdam.';

export const metadata: Metadata = {
  // Prototipo de prueba: fuera de los buscadores (ver también src/app/robots.ts y next.config.ts)
  robots: MODO_PROTOTIPO ? { index: false, follow: false, googleBot: { index: false, follow: false } } : undefined,
  // TODO: dominio definitivo de Paisabor (NEXT_PUBLIC_SITE_URL) para las URLs absolutas de Open Graph.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
  title: 'Paisabor | Comida colombiana en Ámsterdam: platos típicos y catering',
  description: DESCRIPCION,
  icons: {
    icon: [
      // favicon.ico sale de src/app/favicon.ico (convención de Next)
      { url: '/images/logo/paisabor-logo-192.png', type: 'image/png', sizes: '192x192' },
      { url: '/images/logo/paisabor-logo-512.png', type: 'image/png', sizes: '512x512' },
    ],
    apple: { url: '/images/logo/paisabor-logo-192.png', sizes: '192x192' },
  },
  openGraph: {
    title: 'Paisabor | Comida colombiana en Ámsterdam: platos típicos y catering',
    description: DESCRIPCION,
    siteName: 'Paisabor',
    locale: 'es_ES',
    type: 'website',
    images: [{ url: '/images/logo/paisabor-logo-1024.png', width: 1024, height: 1024, alt: 'Logo de Paisabor' }],
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Catálogo real de Supabase en cada visita (sin Supabase, el de src/data)
  const catalogo = await obtenerCatalogo();
  return (
    <html lang="es">
      <body className="bg-surface font-body text-on-surface antialiased">
        <CatalogoProvider catalogo={catalogo}>
          <AuthProvider>
            <CartProvider>{children}</CartProvider>
          </AuthProvider>
        </CatalogoProvider>
        {MODO_PROTOTIPO && (
          <>
            {/* Espacio para que la barra fija no tape el final de la página */}
            <div aria-hidden className="h-12" />
            <BarraPrototipo />
          </>
        )}
      </body>
    </html>
  );
}
