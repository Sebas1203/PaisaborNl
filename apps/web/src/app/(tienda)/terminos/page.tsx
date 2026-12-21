import Link from 'next/link';
import { WHATSAPP_DISPLAY } from '@/config/contact';
import { EMPRESA } from '@/config/empresa';
import { canonica } from '@/config/sitio';

export const metadata = { title: 'Términos y condiciones — Paisabor Típico', alternates: canonica('/terminos') };

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="font-headline text-xl font-bold text-primary">{titulo}</h2>
      <div className="text-on-surface-variant leading-relaxed space-y-2">{children}</div>
    </section>
  );
}

export default function TerminosPage() {
  return (
    <main className="max-w-3xl mx-auto px-6 pt-32 pb-20 space-y-8">
      <header className="space-y-2">
        <h1 className="font-headline text-3xl sm:text-4xl font-bold text-primary tracking-tight">Términos y condiciones</h1>
        <p className="text-sm text-on-surface-variant">Última actualización: 21 de diciembre de 2026.</p>
      </header>

      <Seccion titulo="Quién vende">
        <p>
          Esta tienda online pertenece a {EMPRESA.marcaCorta} ({EMPRESA.nombreFiscal}), con número de registro mercantil (KvK) {EMPRESA.kvk},
          número de IVA (BTW-ID) {EMPRESA.btwId} y domicilio fiscal en {EMPRESA.direccionFiscal}. Puedes escribirnos a{' '}
          <a className="text-secondary font-semibold hover:underline" href={`mailto:${EMPRESA.email}`}>{EMPRESA.email}</a> o por WhatsApp al{' '}
          {WHATSAPP_DISPLAY}.
        </p>
        <p>El restaurante y punto de recogida de pedidos está en {EMPRESA.direccionRecogida}.</p>
      </Seccion>

      <Seccion titulo="Pedidos y precios">
        <p>
          Los platos y productos se muestran con precios en euros, con IVA (BTW) incluido. Los gastos de entrega aplicables y la modalidad
          elegida se indican antes de confirmar el pago.
        </p>
        <p>
          Al finalizar la compra recibirás un correo de confirmación. Preparamos el pedido una vez confirmado el pago. Los platos se elaboran al
          momento; la presentación puede variar ligeramente respecto a las fotografías.
        </p>
        <p>Si tras el pago un producto no estuviera disponible, te lo comunicaremos y te devolveremos su importe.</p>
      </Seccion>

      <Seccion titulo="Pago">
        <p>
          Los pagos online se realizan a través de Mollie. Los métodos disponibles (iDEAL, tarjeta u otros que se muestren en el proceso de pago)
          pueden variar. Paisabor no recibe ni almacena los datos completos de tu tarjeta.
        </p>
      </Seccion>

      <Seccion titulo="Entrega y recogida">
        <p>
          Puedes recoger tu pedido en {EMPRESA.direccionRecogida} o solicitar entrega a domicilio en las zonas disponibles. Los plazos y el coste
          de la entrega se indican en el proceso de compra.
        </p>
      </Seccion>

      <Seccion titulo="Catering">
        <p>
          Las solicitudes de catering que envíes desde la web son una petición de presupuesto. No suponen un compromiso de contratación hasta que
          confirmemos la disponibilidad, el menú y el precio. Las condiciones concretas de menú, número de personas, entrega, cambios y
          cancelación se indican en cada presupuesto.
        </p>
      </Seccion>

      <Seccion titulo="Cambios, cancelaciones y desistimiento">
        <p>
          Si quieres cambiar o cancelar un pedido, escríbenos lo antes posible por WhatsApp al {WHATSAPP_DISPLAY} o a {EMPRESA.email}. Te
          diremos si todavía es posible según el estado de preparación. En los pedidos de catering se aplican las condiciones del presupuesto.
        </p>
        <p>
          Los pedidos son alimentos perecederos preparados o elaborados para ti; una vez confirmado el pago no se aplica el derecho de
          desistimiento de 14 días. Esto no afecta a tus derechos legales si el producto llega en mal estado, incompleto o no coincide con lo
          pedido: escríbenos y lo resolvemos (reposición o devolución del importe que corresponda).
        </p>
      </Seccion>

      <Seccion titulo="Alérgenos">
        <p>
          Los platos se elaboran en una cocina donde se manipulan distintos ingredientes y alérgenos. Si tienes alguna alergia o intolerancia,
          consúltanos antes de hacer el pedido. Puedes solicitar la información disponible sobre alérgenos de los platos escribiendo a{' '}
          {EMPRESA.email} o por WhatsApp al {WHATSAPP_DISPLAY}.
        </p>
      </Seccion>

      <Seccion titulo="Reclamaciones y ley aplicable">
        <p>
          Si algo no ha ido bien, escríbenos a {EMPRESA.email}. Intentaremos resolverlo contigo. Puedes presentar una reclamación ante las
          autoridades de consumo neerlandesas (Autoriteit Consument &amp; Markt) o acudir a una organización de consumidores.
        </p>
        <p>Estos términos se rigen por el Derecho neerlandés y por la normativa de consumo de la Unión Europea que sea aplicable.</p>
      </Seccion>

      <Seccion titulo="Cambios en estos términos">
        <p>
          Podemos actualizar estos términos para adaptarlos a la tienda o a cambios legales. La versión publicada en esta página en el momento de
          tu compra es la que se aplica a tu pedido.
        </p>
      </Seccion>

      <p className="text-sm text-on-surface-variant">
        Sobre tus datos, consulta la página de{' '}
        <Link href="/privacidad" className="text-secondary font-semibold hover:underline">
          privacidad
        </Link>
        .
      </p>

      <Link href="/" className="inline-flex items-center gap-1 text-sm font-semibold text-secondary hover:underline">
        <span className="material-symbols-outlined text-base">arrow_back</span>
        Volver a la tienda
      </Link>
    </main>
  );
}
