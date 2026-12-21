// Antes: especiales de fin de semana por encargo. Desde la carta fija del 17/12/2026 ya no hay
// especiales: todos los platos se piden desde la carta. Se redirige para no romper enlaces antiguos.
import { permanentRedirect } from 'next/navigation';

export default function MenusPage() {
  permanentRedirect('/catalogo/platos-tipicos');
}
