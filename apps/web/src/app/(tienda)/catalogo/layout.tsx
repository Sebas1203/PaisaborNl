import type { Metadata } from 'next';
import { canonica } from '@/config/sitio';

// Solo metadatos: la página es de cliente y no puede exportarlos.
export const metadata: Metadata = {
  alternates: canonica('/catalogo'),
  title: 'Comida colombiana en Ámsterdam: platos típicos y productos | Paisabor',
  description:
    'Compra platos típicos antioqueños, empanadas, fritos y bebidas colombianas en Ámsterdam. Recogida en tienda o envío a domicilio.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
