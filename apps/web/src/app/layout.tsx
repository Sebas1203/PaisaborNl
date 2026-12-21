import type { Metadata } from 'next';
import React from 'react';
import '@fontsource-variable/epilogue';
import '@fontsource-variable/epilogue/wght-italic.css';
import '@fontsource-variable/work-sans';
import '@fontsource-variable/work-sans/wght-italic.css';
import './globals.css';
import { BarraPrototipo } from '@/components/layout/BarraPrototipo';
import { EMPRESA } from '@/config/empresa';
import { MODO_PROTOTIPO } from '@/config/prototipo';
import { URL_SITIO } from '@/config/sitio';
import { CartProvider } from '@/features/cart/CartProvider';
import { AuthProvider } from '@/providers/AuthProvider';
import { CatalogoProvider } from '@/providers/CatalogoProvider';
import { obtenerCatalogo } from '@/services/supabase/catalogo';
import { obtenerHorario } from '@/services/supabase/horarioPublico';

const DESCRIPCION =
  'Comida colombiana en Ámsterdam: platos típicos, empanadas, fritos, bebidas y catering con receta tradicional antioqueña. Pide online para recoger en tienda o recibir a domicilio en Ámsterdam.';

export const metadata: Metadata = {
  // Prototipo de prueba: fuera de los buscadores (ver también src/app/robots.ts y next.config.ts)
  robots: MODO_PROTOTIPO ? { index: false, follow: false, googleBot: { index: false, follow: false } } : undefined,
  // URLs absolutas de Open Graph: NEXT_PUBLIC_SITE_URL o, si no está, el dominio de la tienda
  metadataBase: new URL(URL_SITIO),
  title: `${EMPRESA.marcaCorta} | Comida colombiana en Ámsterdam: platos típicos y catering`,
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
    title: `${EMPRESA.marcaCorta} | Comida colombiana en Ámsterdam: platos típicos y catering`,
    description: DESCRIPCION,
    siteName: EMPRESA.marcaCorta,
    locale: 'es_ES',
    type: 'website',
    images: [{ url: '/images/logo/paisabor-logo-1024.png', width: 1024, height: 1024, alt: `Logo de ${EMPRESA.marcaCorta}` }],
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Catálogo y horario reales de Supabase en cada visita (sin Supabase, los de src/data y src/config)
  const [catalogo, horario] = await Promise.all([obtenerCatalogo(), obtenerHorario()]);
  return (
    <html lang="es">
      <body className="bg-surface font-body text-on-surface antialiased">
        <CatalogoProvider catalogo={catalogo} horario={horario}>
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
