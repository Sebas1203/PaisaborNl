// Basado en docs/diseno-stitch/pantallas/pago_seguro_con_mollie_paisabor.
// Con la API: el botón crea el pedido y lleva a la página de pago de Mollie (modo de pruebas); la
// forma de pago se elige allí y esta web nunca ve datos bancarios ni de tarjeta.
// Sin la API: pago simulado, sin ningún cobro.
import Link from 'next/link';
import { ResumenCarrito } from '@/components/order/ResumenPedido';
import { API_ACTIVA } from '@/config/api';
import { PagarButton } from '@/features/cart/PagarButton';

export default function CheckoutPagoPage() {
  return (
    <div className="bg-surface font-body text-on-surface selection:bg-secondary-container selection:text-on-secondary-container antialiased">
      <main className="w-full pt-28 bg-surface min-h-[calc(100vh-16rem)]">
        <section className="w-full bg-surface-container-low py-6 px-6 lg:px-12">
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
            <nav aria-label="Pasos de la compra" className="flex flex-wrap items-center gap-3 text-xs tracking-wider uppercase font-label">
              <Link className="text-on-surface-variant hover:text-primary transition-colors flex items-center gap-1.5" href="/carrito">
                <span className="material-symbols-outlined text-sm">shopping_bag</span> 1. Canasta
              </Link>
              <span className="text-outline-variant">/</span>
              <Link className="text-on-surface-variant hover:text-primary transition-colors" href="/checkout">
                2. Entrega y datos
              </Link>
              <span className="text-outline-variant">/</span>
              <span className="text-secondary font-semibold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-secondary inline-block"></span> 3. Pago{API_ACTIVA ? '' : ' (simulado)'}
              </span>
            </nav>
          </div>
        </section>
        <section className="max-w-6xl mx-auto w-full px-6 lg:px-12 py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            <div className="lg:col-span-7 flex flex-col gap-8">
              {API_ACTIVA ? (
                <div role="note" className="flex items-start gap-3 rounded-xl bg-tertiary-fixed text-on-tertiary-fixed p-5">
                  <span className="material-symbols-outlined text-2xl shrink-0">science</span>
                  <div className="space-y-1">
                    <p className="font-headline font-bold text-lg">Modo de pruebas: no se cobra dinero real</p>
                    <p className="text-sm leading-relaxed">
                      La tienda todavía está en pruebas. En la página de Mollie podrás simular el pago sin usar tu banco ni tu tarjeta.
                    </p>
                  </div>
                </div>
              ) : (
                <div role="note" className="flex items-start gap-3 rounded-xl bg-tertiary-fixed text-on-tertiary-fixed p-5">
                  <span className="material-symbols-outlined text-2xl shrink-0">science</span>
                  <div className="space-y-1">
                    <p className="font-headline font-bold text-lg">Pago simulado: no se cobra nada</p>
                    <p className="text-sm leading-relaxed">
                      Esta es una versión de prueba de la tienda. Aquí no se piden datos de tarjeta ni bancarios, y no escribas ninguno en
                      otra parte de la web. Al confirmar, el pedido se registra para la prueba sin ningún cobro.
                    </p>
                  </div>
                </div>
              )}
              <div className="space-y-2">
                <h1 className="font-headline font-bold text-3xl lg:text-4xl text-primary tracking-tight">Pago</h1>
                <p className="text-sm text-on-surface-variant max-w-xl leading-relaxed">
                  {API_ACTIVA
                    ? 'Al pulsar «Pagar» te llevamos a la página segura de Mollie, donde eliges cómo pagar. Esta web no ve ni guarda los datos de tu banco ni de tu tarjeta. Después vuelves aquí con la confirmación del pedido.'
                    : 'En esta prueba no se conecta con ningún banco ni se cobra nada.'}
                </p>
              </div>
            </div>
            <div className="lg:col-span-5 flex flex-col gap-6 lg:sticky lg:top-28">
              <div className="bg-surface-container-lowest p-6 lg:p-7 rounded-xl shadow-md space-y-6">
                <ResumenCarrito titulo="Tu Pedido" entrega="elegida" />
                <div className="space-y-3 pt-2">
                  <PagarButton className="w-full py-4 px-6 bg-secondary text-on-secondary rounded-lg font-headline font-bold text-base flex items-center justify-center gap-3 hover:bg-on-secondary-container transition-all active:scale-[0.99] shadow-md group disabled:opacity-50" />
                  <p className="text-center text-xs font-semibold text-on-surface-variant">
                    {API_ACTIVA ? 'Modo de pruebas: no se cobra dinero real.' : 'Pago simulado: no se cobra nada.'}
                  </p>
                  <Link className="w-full py-3 px-4 text-center rounded-lg font-medium text-xs text-on-surface-variant hover:text-primary hover:bg-surface-container transition-colors flex items-center justify-center gap-1.5" href="/checkout">
                    <span className="material-symbols-outlined text-sm">arrow_back</span> Volver a entrega y datos
                  </Link>
                </div>
                <p className="pt-2 text-center text-[11px] text-on-surface-variant leading-relaxed">
                  {API_ACTIVA ? 'Al pagar' : 'Al confirmar'} aceptas los{' '}
                  <Link className="underline hover:text-secondary" href="/terminos">
                    términos
                  </Link>{' '}
                  de esta versión de prueba.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
