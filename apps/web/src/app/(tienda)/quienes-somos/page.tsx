// Primera versión de "Quiénes somos". No hay pantalla en el diseño de Stitch: usa el mismo estilo
// que /catering. Historia y datos confirmados por Diana (20/12/2026), catálogo, sede y contacto.
import Link from 'next/link';
import { BrandLogo } from '@/components/BrandLogo';
import { ItemImage } from '@/components/ItemImage';
import { whatsappLink, WHATSAPP_DISPLAY } from '@/config/contact';
import { textoEnvio } from '@/config/envio';
import { resumenHorario } from '@/config/horario';
import { SEDES } from '@/config/sedes';
import { CATEGORIAS_PRODUCTO, type Catalogo } from '@/data';
import { IVA_INCLUIDO } from '@/lib/format';
import { obtenerCatalogo } from '@/services/supabase/catalogo';
import { obtenerHorario } from '@/services/supabase/horarioPublico';

export const metadata = {
  title: 'Quiénes somos — Paisabor',
  description: 'Paisabor: comida colombiana con receta tradicional antioqueña en Ámsterdam.',
};

// Historia de Paisabor (texto de Diana, 20/12/2026)
const HISTORIA = [
  'Paisabor nace del amor por Colombia, de nuestras raíces antioqueñas y del deseo de compartir la auténtica gastronomía de nuestra tierra con quienes se encuentran lejos de casa y con quienes quieren descubrir nuestra cultura.',
  'Comenzamos llevando los sabores colombianos a los mercados de Países Bajos a través de nuestro foodtruck. Con esfuerzo, dedicación y el cariño de nuestros clientes, fuimos creciendo hasta desarrollar nuestro concepto gastronómico en Ámsterdam.',
  'En Paisabor creemos que la comida es memoria, familia, tradición e identidad. Nuestras preparaciones buscan transmitir la esencia de la cocina colombiana, con sazón casera y la calidez de nuestra gente. Ofrecemos restaurante, productos típicos y catering para celebraciones familiares, empresariales, culturales e institucionales.',
  'Queremos ser un lugar de encuentro entre culturas donde cada visitante se sienta como en casa. Paisabor Típico – El sabor de casa.',
];

// Experiencia real, contada como hecho: sin logos ni lenguaje de aval institucional
const EXPERIENCIA =
  'Hemos dado servicio de catering al Consulado General de Colombia en Países Bajos, incluido un servicio para 150 personas el 16 de diciembre de 2026.';

const ofertaDe = ({ platos, productos }: Catalogo) => [
  {
    icono: 'restaurant',
    titulo: 'Nuestra carta',
    texto: `${platos.length} referencias en la carta: platos principales, desayunos y antojitos, parrilla, postres y bebidas.`,
    href: '/catalogo/platos-tipicos',
    enlace: 'Ver la carta',
  },
  {
    icono: 'storefront',
    titulo: CATEGORIAS_PRODUCTO.map((c) => c.nombre).join(', '),
    texto: `${productos.length} productos para acompañar o llevar.`,
    href: '/catalogo/productos',
    enlace: 'Ver productos',
  },
  {
    icono: 'celebration',
    titulo: 'Catering para eventos',
    texto: 'Elige varios platos y porciones para tu celebración o evento de empresa y te enviamos el presupuesto.',
    href: '/catering',
    enlace: 'Pedir presupuesto',
  },
];

const COMPROMISOS = [
  { icono: 'soup_kitchen', titulo: 'Receta tradicional antioqueña', texto: 'Preparamos cada plato como se hace en casa, con el sabor de siempre.' },
  { icono: 'euro', titulo: 'Precios claros', texto: `Todos los precios de la tienda tienen el ${IVA_INCLUIDO.replace('IVA', 'IVA (BTW)')}. Sin sorpresas al pagar.` },
  { icono: 'local_mall', titulo: 'Recoger o a domicilio', texto: `Recoge tu pedido en nuestra sede (${textoEnvio('recogida').toLowerCase()}) o pídelo a domicilio en Ámsterdam (envío: ${textoEnvio('domicilio').toLowerCase()}).` },
  { icono: 'chat', titulo: 'Trato cercano', texto: 'Cualquier duda sobre tu pedido o tu evento la resolvemos directamente por WhatsApp.' },
];

export default async function QuienesSomosPage() {
  const [catalogo, horario] = await Promise.all([obtenerCatalogo(), obtenerHorario()]);
  const platoPortada = catalogo.platos[0];
  const oferta = ofertaDe(catalogo);
  return (
    <div className="bg-surface font-body text-on-surface antialiased">
      <main className="w-full pt-20 bg-surface">
        <section className="relative w-full bg-primary text-surface-bright py-16 md:py-24 px-6 lg:px-12 overflow-hidden">
          <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-secondary/20 blur-3xl pointer-events-none"></div>
          <div className="absolute -bottom-24 -left-20 w-80 h-80 rounded-full bg-secondary-container/15 blur-3xl pointer-events-none"></div>
          <div className="relative max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-bright/10 text-xs font-label uppercase tracking-widest font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-secondary-container"></span> Quiénes somos
              </span>
              <h1 className="font-headline font-bold text-3xl sm:text-4xl md:text-5xl tracking-tight leading-[1.12]">Paisabor: el sabor de casa en Ámsterdam</h1>
              <p className="text-base sm:text-lg text-primary-fixed leading-relaxed max-w-2xl font-light">
                Comida colombiana con receta tradicional antioqueña, para llevar a casa o compartir en tu evento.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <Link href="/catalogo" className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-lg bg-secondary hover:bg-secondary/90 text-on-secondary font-medium tracking-wide transition-colors">
                  <span className="material-symbols-outlined text-lg">storefront</span> Ver el catálogo
                </Link>
                <a
                  href={whatsappLink('Hola Paisabor, quiero saber más sobre ustedes.')}
                  rel="noopener noreferrer"
                  target="_blank"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-surface-bright/10 hover:bg-surface-bright/20 text-surface-bright font-medium transition-colors"
                >
                  <span className="material-symbols-outlined text-lg">chat</span> Escríbenos por WhatsApp
                </a>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="relative rounded-2xl overflow-hidden h-72 sm:h-96 bg-surface-container-low shadow-2xl">
                {/* TODO: foto real del local o del equipo de Paisabor */}
                <ItemImage src={platoPortada?.imagen} alt={platoPortada?.nombre ?? 'Paisabor'} className="w-full h-full object-cover" />
                <div className="absolute bottom-4 left-4 bg-surface-container-lowest/90 backdrop-blur-md px-4 py-2 rounded-lg">
                  <BrandLogo size="sm" withText />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="w-full bg-surface py-20 px-6 lg:px-12">
          <div className="max-w-3xl mx-auto space-y-5 text-center">
            <span className="text-xs font-label uppercase tracking-widest text-secondary font-bold">Nuestra historia</span>
            <h2 className="font-headline font-bold text-3xl sm:text-4xl text-primary tracking-tight">Cocina de casa, lejos de casa</h2>
            {HISTORIA.map((parrafo) => (
              <p key={parrafo} className="text-on-surface-variant text-base sm:text-lg leading-relaxed">
                {parrafo}
              </p>
            ))}
            <p className="text-sm text-on-surface-variant/80 leading-relaxed pt-2">{EXPERIENCIA}</p>
          </div>
        </section>

        <section className="w-full bg-surface-container-low py-20 px-6 lg:px-12">
          <div className="max-w-7xl mx-auto space-y-12">
            <div className="max-w-2xl space-y-3">
              <span className="text-xs font-label uppercase tracking-widest text-secondary font-bold">Qué preparamos</span>
              <h2 className="font-headline font-bold text-3xl sm:text-4xl text-primary tracking-tight">Lo que encuentras en Paisabor</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {oferta.map((o) => (
                <Link key={o.titulo} href={o.href} className="group bg-surface-container-lowest p-7 rounded-xl shadow-xs hover:shadow-lg transition-all flex flex-col gap-4">
                  <div className="w-12 h-12 rounded-lg bg-primary text-on-primary flex items-center justify-center">
                    <span className="material-symbols-outlined">{o.icono}</span>
                  </div>
                  <h3 className="font-headline font-bold text-lg text-primary">{o.titulo}</h3>
                  <p className="text-sm text-on-surface-variant leading-relaxed flex-1">{o.texto}</p>
                  <span className="inline-flex items-center gap-1 text-sm font-semibold text-secondary group-hover:gap-2 transition-all">
                    {o.enlace} <span className="material-symbols-outlined text-base">arrow_forward</span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="w-full bg-surface py-20 px-6 lg:px-12">
          <div className="max-w-7xl mx-auto space-y-12">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <span className="text-xs font-label uppercase tracking-widest text-secondary font-bold">Cómo trabajamos</span>
              <h2 className="font-headline font-bold text-3xl sm:text-4xl text-primary tracking-tight">Nuestro compromiso</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {COMPROMISOS.map((c) => (
                <div key={c.titulo} className="flex items-start gap-4 p-6 rounded-xl bg-surface-container-low">
                  <span className="material-symbols-outlined text-secondary text-3xl">{c.icono}</span>
                  <div>
                    <h3 className="font-headline font-bold text-primary">{c.titulo}</h3>
                    <p className="text-sm text-on-surface-variant mt-1 leading-relaxed">{c.texto}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="w-full bg-surface-container-low py-20 px-6 lg:px-12">
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
            <div className="space-y-4">
              <span className="text-xs font-label uppercase tracking-widest text-secondary font-bold">Dónde estamos</span>
              <h2 className="font-headline font-bold text-3xl sm:text-4xl text-primary tracking-tight">Ven a vernos</h2>
              <p className="text-on-surface-variant leading-relaxed">Puedes recoger tus pedidos en nuestro restaurante.</p>
            </div>
            <div className="space-y-4">
              {SEDES.map((sede) => (
                <div key={sede.id} className="bg-surface-container-lowest p-6 rounded-xl shadow-xs flex items-start gap-4">
                  <span className="material-symbols-outlined text-secondary text-3xl">pin_drop</span>
                  <div className="space-y-1">
                    <h3 className="font-headline font-bold text-lg text-primary">{sede.nombre}</h3>
                    <p className="text-sm text-on-surface-variant">
                      {sede.direccion}, {sede.ciudad} · {sede.pais}
                    </p>
                    <ul className="text-sm text-on-surface-variant">
                      {resumenHorario(horario).map((linea) => (
                        <li key={linea}>{linea}</li>
                      ))}
                    </ul>
                    {sede.recoger && <p className="text-xs font-semibold text-secondary">Punto de recogida de pedidos</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="w-full bg-surface py-16 px-6 lg:px-12">
          <div className="max-w-7xl mx-auto rounded-xl bg-primary text-on-primary p-8 md:p-12 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="space-y-2 max-w-xl text-center md:text-left">
              <h2 className="font-headline font-bold text-2xl sm:text-3xl">¿Hablamos?</h2>
              <p className="text-primary-fixed">Escríbenos por WhatsApp al {WHATSAPP_DISPLAY} y te ayudamos con tu pedido o tu evento.</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <a
                href={whatsappLink('Hola Paisabor, tengo una consulta.')}
                rel="noopener noreferrer"
                target="_blank"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-secondary text-on-secondary font-semibold hover:bg-secondary/90 transition-colors"
              >
                <span className="material-symbols-outlined text-lg">chat</span> Escríbenos por WhatsApp
              </a>
              <Link href="/catering" className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-surface-bright/10 hover:bg-surface-bright/20 font-semibold transition-colors">
                <span className="material-symbols-outlined text-lg">celebration</span> Catering
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
