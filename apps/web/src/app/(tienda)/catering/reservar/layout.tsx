import type { Metadata } from 'next';
import { canonica } from '@/config/sitio';

// La página del formulario es de cliente y no puede exportar metadata: su URL canónica va aquí
export const metadata: Metadata = { alternates: canonica('/catering/reservar') };

export default function ReservarLayout({ children }: { children: React.ReactNode }) {
  return children;
}
