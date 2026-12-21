// Generado por scripts/stitch-to-next.mjs desde docs/diseno-stitch/pantallas/catering_paisabor
/* eslint-disable @next/next/no-img-element */
import type { Metadata } from 'next';
import { ItemImage } from '@/components/ItemImage';
import { Suspense } from 'react';
import { AvisoCatering } from '@/features/catering/AvisoCatering';
import { BotonElegirPlato } from '@/features/catering/BotonElegirPlato';
import { FormularioPresupuesto } from '@/features/catering/FormularioPresupuesto';
import { obtenerCatalogo } from '@/services/supabase/catalogo';
import { formatEUR, IVA_INCLUIDO, textoDescripcion } from '@/lib/format';
import { whatsappLink, WHATSAPP_DISPLAY } from '@/config/contact';
import {
  CANCELACION_CATERING,
  CATERING_MAX_PORCIONES,
  CONDICIONES_CATERING,
  FAQ_CATERING,
  PAGO_CATERING,
  TARIFAS_TRANSPORTE,
  textoRespuesta,
} from '@/config/catering';
import { SEDE_PRINCIPAL } from '@/config/sedes';
import { canonica } from '@/config/sitio';

export const metadata: Metadata = {
  alternates: canonica('/catering'),
  title: 'Catering colombiano en Ámsterdam para eventos y empresas | Paisabor',
  description:
    'Catering de cocina antioqueña en Ámsterdam: bandeja paisa, empanadas, fritos y bebidas. Pide tu presupuesto para bodas, empresas y celebraciones.',
};

export default async function CateringPage() {
  const platosCatering = (await obtenerCatalogo()).platos.filter((plato) => plato.disponible);
  // En la portada solo los platos principales; el formulario deja elegir toda la carta
  const platosPrincipales = platosCatering.filter((plato) => plato.seccion === 'platos-principales');
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: "@layer base {\n@layer base { main>:first-child{margin-top:0!important;} main>:last-child{margin-bottom:0!important;} }\n}" }} />
    <div className="bg-surface font-body text-on-surface antialiased">
      <Suspense fallback={null}>
        <AvisoCatering />
      </Suspense>
      <main className="w-full pt-20 bg-surface min-h-[calc(100vh-20rem)]">
        <div className="flex flex-col w-full">
          <section className="relative w-full bg-primary text-surface-bright pt-12 pb-24 md:py-24 px-6 lg:px-12 overflow-hidden">
            <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-secondary/20 blur-3xl pointer-events-none"></div>
            <div className="absolute -bottom-24 -left-20 w-80 h-80 rounded-full bg-secondary-container/15 blur-3xl pointer-events-none"></div>
            <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center relative z-10">
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-primary-container text-on-primary-container text-xs font-semibold tracking-wide uppercase">
                  <span className="w-2 h-2 rounded-full bg-secondary-container animate-pulse"></span>
                  {' '}Servicio en Ámsterdam
                </div>
                <h1 className="font-headline font-bold text-3xl sm:text-4xl md:text-5xl lg:text-6xl tracking-tight text-surface-bright leading-[1.12]">
                  El sabor de Colombia en tu evento
                </h1>
                <p className="text-base sm:text-lg text-primary-fixed leading-relaxed max-w-2xl font-light">
                  Catering colombiano en Ámsterdam para eventos de empresa, bodas y celebraciones privadas. Cuéntanos la fecha y el número de invitados y te preparamos una propuesta a medida.
                </p>
                <div className="pt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                  <a className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-lg bg-secondary hover:bg-secondary/90 text-on-secondary font-medium tracking-wide transition-all duration-200 shadow-lg shadow-black/20 hover:-translate-y-0.5" href="#cotizador">
                    <span className="material-symbols-outlined text-xl">
                      restaurant
                    </span>
                    {' '}Pedir presupuesto para mi evento
                  </a>
                </div>
                {/* Solo datos que salen del propio catálogo o del flujo; nada de cifras del negocio sin confirmar */}
                <div className="pt-6 grid grid-cols-3 gap-4 max-w-lg">
                  <div className="space-y-1">
                    <span className="font-headline font-bold text-2xl text-secondary-container block">
                      {platosCatering.length}
                    </span>
                    {' '}
                    <span className="text-xs text-outline-variant leading-tight block">
                      platos y bebidas de la carta para elegir
                    </span>
                  </div>
                  <div className="space-y-1">
                    <span className="font-headline font-bold text-2xl text-secondary-container block">
                      Hasta {CATERING_MAX_PORCIONES}
                    </span>
                    {' '}
                    <span className="text-xs text-outline-variant leading-tight block">
                      porciones como máximo por plato
                    </span>
                  </div>
                  <div className="space-y-1">
                    <span className="font-headline font-bold text-2xl text-secondary-container block">
                      Sin compromiso
                    </span>
                    {' '}
                    <span className="text-xs text-outline-variant leading-tight block">
                      Enviar la solicitud no te compromete a nada
                    </span>
                  </div>
                </div>
              </div>
              <div className="lg:col-span-5 relative">
                <div className="relative mx-auto max-w-md lg:max-w-none">
                  <div className="rounded-xl overflow-hidden shadow-2xl bg-primary-container p-2 transform rotate-1 hover:rotate-0 transition-transform duration-500">
                    <ItemImage alt="Platos típicos colombianos para eventos" className="w-full h-80 sm:h-96 object-cover rounded-lg" />
                  </div>
                  <div className="absolute -bottom-6 -left-4 sm:-left-8 bg-surface-container-lowest text-on-surface p-4 sm:p-5 rounded-xl shadow-xl max-w-xs flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-full bg-secondary-fixed flex items-center justify-center text-on-secondary-fixed flex-shrink-0">
                      <span className="material-symbols-outlined text-2xl">
                        local_fire_department
                      </span>
                    </div>
                    <div>
                      <p className="font-headline font-bold text-sm text-primary">
                        Sabor antioqueño, hecho en casa
                      </p>
                      <p className="text-xs text-on-surface-variant">
                        Recetas de toda la vida, cocinadas por encargo para tu evento.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
          <section className="w-full bg-surface-container-low py-8 px-6 lg:px-12">
            <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-6 md:gap-8">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-secondary text-2xl">
                  restaurant_menu
                </span>
                {' '}
                <span className="text-sm font-medium text-on-surface">
                  Platos típicos de nuestro menú
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-secondary text-2xl">
                  request_quote
                </span>
                {' '}
                <span className="text-sm font-medium text-on-surface">
                  Reserva pendiente de confirmación
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-secondary text-2xl">
                  no_food
                </span>
                {' '}
                <span className="text-sm font-medium text-on-surface">
                  Cuéntanos alergias y restricciones en la solicitud
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-secondary text-2xl">
                  local_shipping
                </span>
                {' '}
                <span className="text-sm font-medium text-on-surface">
                  Recogida gratis en {SEDE_PRINCIPAL.direccion} o entrega según la zona
                </span>
              </div>
            </div>
          </section>
          <section className="w-full bg-surface py-20 px-6 lg:px-12">
            <div className="max-w-7xl mx-auto space-y-14">
              <div className="max-w-3xl space-y-3">
                <span className="text-xs font-label uppercase tracking-widest text-secondary font-bold">
                  La carta para tu evento
                </span>
                <h2 className="font-headline font-bold text-3xl sm:text-4xl text-primary tracking-tight">
                  Lo que preparamos para tu evento
                </h2>
                <p className="text-on-surface-variant text-base leading-relaxed">
                  Los platos principales de nuestra carta. En la solicitud puedes añadir también desayunos, antojitos, picadas, postres y bebidas. El presupuesto final se confirma según el número de invitados.
                </p>
                <p className="font-label text-xs uppercase tracking-widest text-on-surface-variant">Precios por persona · {IVA_INCLUIDO}</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
                {platosPrincipales.map((plato) => (
                  <div key={plato.id} className="flex flex-col rounded-xl overflow-hidden bg-surface-container-lowest shadow-xs hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
                    <div className="relative bg-surface-container-low h-64 overflow-hidden">
                      <ItemImage src={plato.imagen} alt={plato.nombre} className="w-full h-full object-cover" />
                      <div className="absolute bottom-4 right-4 bg-primary/85 backdrop-blur-md text-surface-bright px-3 py-1 rounded-lg text-sm font-bold">
                        {formatEUR(plato.precio)} <span className="text-xs font-normal text-primary-fixed">/ persona</span>
                      </div>
                    </div>
                    <div className="p-6 sm:p-8 flex flex-col flex-grow justify-between space-y-6">
                      <div className="space-y-3">
                        <h3 className="font-headline font-bold text-xl text-primary">{plato.nombre}</h3>
                        {textoDescripcion(plato) && <p className="text-sm text-on-surface-variant">{textoDescripcion(plato)}</p>}
                      </div>
                      <BotonElegirPlato platoId={plato.id} className="w-full py-3 text-center rounded-lg bg-surface-container hover:bg-primary hover:text-on-primary text-primary font-medium text-sm transition-colors duration-200" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
          <section className="w-full bg-surface-container-low py-20 px-6 lg:px-12">
            <div className="max-w-7xl mx-auto space-y-16">
              <div className="text-center max-w-2xl mx-auto space-y-3">
                <span className="text-xs font-label uppercase tracking-widest text-secondary font-bold">
                  Cómo funciona
                </span>
                <h2 className="font-headline font-bold text-3xl sm:text-4xl text-primary tracking-tight">
                  Así de fácil: tres pasos para tu catering
                </h2>
                <p className="text-on-surface-variant text-sm sm:text-base">
                  Así funciona una solicitud de catering, paso a paso.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
                <div className="bg-surface-container-lowest p-8 rounded-xl shadow-xs relative flex flex-col space-y-4">
                  <div className="w-12 h-12 rounded-lg bg-primary text-on-primary flex items-center justify-center font-headline font-bold text-xl">
                    1
                  </div>
                  <h3 className="font-headline font-bold text-lg text-primary">
                    Elige tus platos y porciones
                  </h3>
                  <p className="text-sm text-on-surface-variant leading-relaxed">
                    Elige uno o varios platos del menú e indica cuántas porciones quieres de cada uno. Cuéntanos alergias o restricciones en los comentarios.
                  </p>
                </div>
                <div className="bg-surface-container-lowest p-8 rounded-xl shadow-xs relative flex flex-col space-y-4">
                  <div className="w-12 h-12 rounded-lg bg-secondary text-on-secondary flex items-center justify-center font-headline font-bold text-xl">
                    2
                  </div>
                  <h3 className="font-headline font-bold text-lg text-primary">
                    Te enviamos tu propuesta
                  </h3>
                  <p className="text-sm text-on-surface-variant leading-relaxed">
                    Revisamos la disponibilidad para tu fecha y te enviamos el menú y el precio final {textoRespuesta()}.
                  </p>
                </div>
                <div className="bg-surface-container-lowest p-8 rounded-xl shadow-xs relative flex flex-col space-y-4">
                  <div className="w-12 h-12 rounded-lg bg-primary-container text-on-primary flex items-center justify-center font-headline font-bold text-xl">
                    3
                  </div>
                  <h3 className="font-headline font-bold text-lg text-primary">
                    Recoges o te lo llevamos
                  </h3>
                  <p className="text-sm text-on-surface-variant leading-relaxed">
                    Recogida gratuita en {SEDE_PRINCIPAL.direccion}, previa confirmación, o entrega en el lugar del evento según la zona; la acordamos contigo al confirmar la reserva.
                  </p>
                </div>
              </div>
            </div>
          </section>
          <section className="w-full bg-surface py-20 px-6 lg:px-12" id="condiciones">
            <div className="max-w-7xl mx-auto space-y-12">
              <div className="max-w-3xl space-y-3">
                <span className="text-xs font-label uppercase tracking-widest text-secondary font-bold">
                  Condiciones
                </span>
                <h2 className="font-headline font-bold text-3xl sm:text-4xl text-primary tracking-tight">
                  Lo que debes saber antes de reservar
                </h2>
              </div>
              <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {CONDICIONES_CATERING.map((c) => (
                  <li key={c.titulo} className="bg-surface-container-lowest p-6 rounded-xl shadow-xs space-y-2">
                    <span className="material-symbols-outlined text-secondary text-2xl">{c.icono}</span>
                    <h3 className="font-headline font-bold text-base text-primary">{c.titulo}</h3>
                    <p className="text-sm text-on-surface-variant leading-relaxed">{c.texto}</p>
                  </li>
                ))}
              </ul>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-surface-container-lowest p-6 sm:p-8 rounded-xl shadow-xs space-y-4">
                  <h3 className="font-headline font-bold text-xl text-primary">Transporte</h3>
                  <p className="text-sm text-on-surface-variant leading-relaxed">
                    Tarifas orientativas desde {SEDE_PRINCIPAL.direccion}. El importe final de la entrega va en tu propuesta.
                  </p>
                  <table className="w-full text-sm">
                    <caption className="sr-only">Tarifas orientativas de transporte por zona</caption>
                    <thead>
                      <tr className="text-left text-xs font-label uppercase tracking-wider text-on-surface-variant">
                        <th scope="col" className="py-2 font-semibold">Zona</th>
                        <th scope="col" className="py-2 font-semibold text-right">Tarifa</th>
                      </tr>
                    </thead>
                    <tbody>
                      {TARIFAS_TRANSPORTE.map((t) => (
                        <tr key={t.zona} className="border-t border-surface-container">
                          <th scope="row" className="py-2 font-normal text-left text-on-surface">{t.zona}</th>
                          <td className="py-2 text-right font-semibold text-primary">{t.precio === null ? 'Bajo presupuesto' : formatEUR(t.precio)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="bg-surface-container-lowest p-6 sm:p-8 rounded-xl shadow-xs space-y-4">
                  <h3 className="font-headline font-bold text-xl text-primary">Pago, cambios y cancelaciones</h3>
                  <ul className="space-y-2 text-sm text-on-surface-variant leading-relaxed list-disc pl-5">
                    {PAGO_CATERING.map((texto) => (
                      <li key={texto}>{texto}</li>
                    ))}
                  </ul>
                  <table className="w-full text-sm">
                    <caption className="text-left text-xs font-label uppercase tracking-wider text-on-surface-variant pb-2">Si cancelas el catering</caption>
                    <tbody>
                      {CANCELACION_CATERING.map((c) => (
                        <tr key={c.plazo} className="border-t border-surface-container">
                          <th scope="row" className="py-2 pr-4 font-normal text-left text-on-surface">{c.plazo}</th>
                          <td className="py-2 text-right font-semibold text-primary">{c.cargo}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </section>
          <section className="w-full bg-surface-container-low py-20 px-6 lg:px-12 scroll-mt-20" id="cotizador">
            <div className="max-w-7xl mx-auto">
              <div className="bg-surface-container rounded-2xl p-8 sm:p-12 lg:p-16 shadow-xl grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
                <div className="lg:col-span-5 space-y-6">
                  <span className="text-xs font-label uppercase tracking-widest text-secondary font-bold">
                    Solicitud de presupuesto
                  </span>
                  <h2 className="font-headline font-bold text-3xl sm:text-4xl text-primary leading-tight">
                    Arma el menú para tu evento
                  </h2>
                  <p className="text-on-surface-variant text-sm sm:text-base leading-relaxed">
                    Completa el formulario y recibe una propuesta con menú y precio, sin compromiso.
                  </p>
                  <div className="space-y-4 pt-4">
                    <div className="flex items-center gap-4 p-4 rounded-xl bg-surface-bright/70">
                      <span className="material-symbols-outlined text-secondary text-2xl">
                        pin_drop
                      </span>
                      <div>
                        <p className="font-headline font-bold text-xs uppercase tracking-wider text-primary">
                          Dónde
                        </p>
                        <p className="text-xs text-on-surface-variant">
                          Ámsterdam y otras ciudades de los Países Bajos, según capacidad y presupuesto. Indícanos tu código postal y te confirmamos la entrega.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 p-4 rounded-xl bg-surface-bright/70">
                      <span className="material-symbols-outlined text-secondary text-2xl">
                        call
                      </span>
                      <div>
                        <p className="font-headline font-bold text-xs uppercase tracking-wider text-primary">
                          ¿Prefieres hablar con nosotros?
                        </p>
                        <p className="text-xs text-on-surface-variant">
                          Escríbenos directamente a WhatsApp: {WHATSAPP_DISPLAY}
                        </p>
                        <a className="inline-flex items-center gap-1.5 mt-2 px-3 py-1.5 rounded-lg bg-secondary text-on-secondary text-xs font-label font-semibold hover:bg-on-secondary-container transition-colors" href={whatsappLink('Hola Paisabor, quiero información sobre catering.')} rel="noopener noreferrer" target="_blank">
                          <span className="material-symbols-outlined text-base">chat</span>
                          Escríbenos por WhatsApp
                        </a>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 p-4 rounded-xl bg-surface-bright/70">
                      <span className="material-symbols-outlined text-secondary text-2xl">
                        receipt_long
                      </span>
                      <div>
                        <p className="font-headline font-bold text-xs uppercase tracking-wider text-primary">
                          ¿Necesitas factura?
                        </p>
                        <p className="text-xs text-on-surface-variant">
                          Sí, emitimos facturas para empresas, organizaciones e instituciones. Indica la razón social, dirección de facturación y número de BTW, cuando corresponda.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="lg:col-span-7 bg-surface-container-lowest p-6 sm:p-8 rounded-xl shadow-xs">
                  <FormularioPresupuesto />
                </div>
              </div>
            </div>
          </section>
          <section className="w-full bg-surface pt-20 pb-4 px-6 lg:px-12" id="preguntas">
            <div className="max-w-3xl mx-auto space-y-8">
              <div className="text-center space-y-3">
                <span className="text-xs font-label uppercase tracking-widest text-secondary font-bold">
                  Preguntas frecuentes
                </span>
                <h2 className="font-headline font-bold text-3xl sm:text-4xl text-primary tracking-tight">
                  Resolvemos tus dudas
                </h2>
              </div>
              <div className="space-y-3">
                {FAQ_CATERING.map((f) => (
                  <details key={f.pregunta} className="group bg-surface-container-lowest rounded-xl shadow-xs p-5">
                    <summary className="flex items-center justify-between gap-4 cursor-pointer list-none font-headline font-bold text-primary">
                      {f.pregunta}
                      <span className="material-symbols-outlined text-secondary transition-transform group-open:rotate-180">expand_more</span>
                    </summary>
                    <p className="pt-3 text-sm text-on-surface-variant leading-relaxed">{f.respuesta}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>
          <section className="w-full bg-surface py-16 px-6 lg:px-12">
            <div className="max-w-7xl mx-auto rounded-xl bg-surface-container-lowest p-8 md:p-10 shadow-xs flex flex-col md:flex-row items-center justify-between gap-8">
              <div className="space-y-2 max-w-xl">
                <span className="text-xs font-label uppercase tracking-widest text-secondary font-bold">
                  Cocina casera
                </span>
                <h3 className="font-headline font-bold text-2xl text-primary">
                  Cocina casera en Ámsterdam
                </h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  Cocinamos en Ámsterdam por encargo con recetas antioqueñas de toda la vida.
                </p>
              </div>
              <div className="flex items-center gap-4 flex-shrink-0">
                <a className="px-6 py-3 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-medium text-sm transition-colors duration-200" href="#cotizador">
                  Pedir presupuesto para mi fecha
                </a>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
    </>
  );
}
