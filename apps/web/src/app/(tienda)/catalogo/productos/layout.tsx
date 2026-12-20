import type { Metadata } from 'next';

// Solo metadatos: la página es de cliente y no puede exportarlos.
export const metadata: Metadata = {
  title: 'Productos colombianos en Ámsterdam: fritos, empanadas y bebidas | Paisabor',
  description:
    'Compra productos colombianos y latinos en Ámsterdam: papa rellena, almojábanas, buñuelos, empanadas y bebidas. Recogida en tienda o envío a domicilio.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
