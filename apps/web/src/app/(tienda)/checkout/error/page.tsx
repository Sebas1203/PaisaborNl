// Basado en docs/diseno-stitch/pantallas (pago incompleto). Pago con Mollie que no se completó
// (cancelado, rechazado o caducado): el pedido sigue pendiente y se puede reintentar.
import { ResumenCarrito } from '@/components/order/ResumenPedido';
import { EMAIL_CONTACTO, whatsappLink, WHATSAPP_DISPLAY } from '@/config/contact';
import { PagoNoCompletado } from '@/features/orders/PagoNoCompletado';

export default function CheckoutErrorPage() {
  return (
    <div className="bg-surface font-body text-on-surface selection:bg-secondary-container selection:text-on-secondary-container antialiased">
      <main className="w-full pt-28 bg-surface min-h-[calc(100vh-16rem)]">
        <div className="relative w-full max-w-6xl mx-auto px-6 py-8 md:py-16">
          <div className="absolute -top-12 left-1/4 w-96 h-96 rounded-full bg-secondary-fixed-dim/20 blur-3xl pointer-events-none -z-10"></div>
          <div className="absolute top-1/2 -right-16 w-80 h-80 rounded-full bg-tertiary-fixed/30 blur-3xl pointer-events-none -z-10"></div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-6">
              <div className="rounded-xl bg-surface-container-lowest shadow-[0_10px_35px_-15px_rgba(51,33,13,0.08)] overflow-hidden">
                <div className="bg-surface-container-low px-8 pt-10 pb-8 relative overflow-hidden">
                  <div className="flex items-start gap-5">
                    <div className="w-16 h-16 shrink-0 rounded-xl bg-surface-container-highest flex items-center justify-center text-secondary shadow-xs">
                      <span className="material-symbols-outlined text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                        error
                      </span>
                    </div>
                    <div className="space-y-1.5 flex-1">
                      <div className="inline-block px-2.5 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed text-[11px] font-label font-semibold uppercase tracking-wider">
                        Pago no completado
                      </div>
                      <h1 className="font-headline font-extrabold text-2xl sm:text-3xl lg:text-4xl text-primary tracking-tight leading-snug">
                        No se pudo completar el pago
                      </h1>
                    </div>
                  </div>
                </div>
                <PagoNoCompletado />
              </div>
              <div className="rounded-xl bg-surface-container-low p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                <div className="space-y-2 max-w-md">
                  <h2 className="font-headline font-bold text-lg text-primary">¿Necesitas ayuda con tu pedido?</h2>
                  <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                    Si el pago no funciona, escríbenos y te ayudamos a terminar el pedido.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row gap-2.5 w-full sm:w-auto shrink-0">
                  {EMAIL_CONTACTO && (
                    <a
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-surface-container-lowest hover:bg-surface-bright text-xs font-semibold text-primary shadow-xs transition-colors"
                      href={`mailto:${EMAIL_CONTACTO}`}
                    >
                      <span className="material-symbols-outlined text-sm text-secondary">mail</span>
                      <span>{EMAIL_CONTACTO}</span>
                    </a>
                  )}
                  <a
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-surface-container-lowest hover:bg-surface-bright text-xs font-semibold text-primary shadow-xs transition-colors"
                    href={whatsappLink('Hola Paisabor, tuve un problema al pagar mi pedido.')}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    <span className="material-symbols-outlined text-sm text-secondary">chat</span>
                    <span>WhatsApp: {WHATSAPP_DISPLAY}</span>
                  </a>
                </div>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="rounded-xl bg-surface-container p-6 sm:p-7 space-y-5">
                <ResumenCarrito titulo="Tu canasta" entrega="elegida" />
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
