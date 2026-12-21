// Basado en docs/diseno-stitch/pantallas/men_de_platos_t_picos, con la carta real (tabla menu o
// src/data), agrupada en sus cinco secciones.
import type { Metadata } from 'next';
import { ItemImage } from '@/components/ItemImage';
import { platosDeSeccion, SECCIONES_MENU, type Plato } from '@/data';
import { AddToCartButton } from '@/features/cart/AddToCartButton';
import { formatEUR, IVA_INCLUIDO, textoDescripcion } from '@/lib/format';
import { obtenerCatalogo } from '@/services/supabase/catalogo';
import { canonica } from '@/config/sitio';

export const metadata: Metadata = {
  alternates: canonica('/catalogo/platos-tipicos'),
  title: 'Platos típicos colombianos en Ámsterdam | Paisabor',
  description:
    'La carta de Paisabor: bandeja paisa, sancochos, desayunos, empanadas, picadas, postres y bebidas. Cocina antioqueña en Ámsterdam para recoger o recibir en casa.',
};

export default async function PlatosTipicosPage() {
  const catalogo = await obtenerCatalogo();
  const platos = catalogo.platos.filter((p) => p.disponible);
  const secciones = SECCIONES_MENU.map((s) => ({ ...s, platos: platosDeSeccion(platos, s.id) })).filter((s) => s.platos.length > 0);

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: "@layer base {\n.texture-bg { background-image: url(\"data:image/svg+xml,%3Csvg width='20' height='20' viewBox='0 0 20 20' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23584000' fill-opacity='0.03' fill-rule='evenodd'%3E%3Ccircle cx='3' cy='3' r='3'/%3E%3Ccircle cx='13' cy='13' r='3'/%3E%3C/g%3E%3C/svg%3E\"); }\n.glass-panel { background: rgba(252, 249, 244, 0.85); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); }\n}" }} />
      <div className="antialiased min-h-screen flex flex-col pt-24 pb-20 md:pb-0">
        <main className="flex-grow flex flex-col">
          <section className="relative w-full min-h-[40vh] md:min-h-[50vh] flex items-center justify-center overflow-hidden bg-surface-container-low texture-bg">
            <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-8 w-full text-center md:text-left mt-12 md:mt-0">
              <span className="font-label font-medium text-secondary tracking-widest uppercase text-sm mb-4 block">
                Platos Típicos
              </span>
              <h1 className="font-display font-bold text-5xl md:text-7xl lg:text-8xl text-primary tracking-tight leading-tight -ml-1 md:w-3/4">
                El sabor
                <br />
                de casa.
              </h1>
              <p className="mt-6 text-lg md:text-xl text-on-surface-variant max-w-2xl font-body leading-relaxed">
                Platos típicos colombianos preparados con receta tradicional antioqueña, en Ámsterdam.
              </p>
              <p className="mt-2 font-label text-xs uppercase tracking-widest text-on-surface-variant">
                Precios en euros · {IVA_INCLUIDO}
              </p>
            </div>
          </section>
          {secciones.map((seccion, i) => (
              <section
                key={seccion.id}
                id={seccion.id}
                className={`max-w-7xl mx-auto px-6 lg:px-8 w-full scroll-mt-28 ${i === 0 ? 'py-16 md:py-24' : 'pb-16 md:pb-24'}`}
              >
                <div className="flex flex-col md:flex-row justify-between items-baseline mb-12 border-b border-outline-variant/15 pb-6">
                  <h2 className="font-display font-bold text-3xl md:text-4xl text-primary tracking-tight">{seccion.nombre}</h2>
                  {i === 0 && (
                    <div className="flex gap-4 mt-4 md:mt-0">
                      <span className="font-label text-sm text-on-surface-variant flex items-center gap-1">
                        <span className="material-symbols-outlined text-base">local_shipping</span> Entrega a domicilio
                      </span>
                      <span className="font-label text-sm text-on-surface-variant flex items-center gap-1">
                        <span className="material-symbols-outlined text-base">takeout_dining</span> Recogida en tienda
                      </span>
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12">
                  {seccion.platos.map((plato) => (
                    <PlatoCard key={plato.id} plato={plato} />
                  ))}
                </div>
              </section>
          ))}
        </main>
      </div>
    </>
  );
}

function Precio({ plato, className }: { plato: Plato; className: string }) {
  return (
    <span className={className}>
      {formatEUR(plato.precio)}
      {/* precio provisional si precioEstimado */}
      {plato.precioEstimado && <span className="block text-xs font-normal text-on-surface-variant">Precio estimado</span>}
    </span>
  );
}

// Todas las tarjetas miden lo mismo: imagen de alto fijo y espacio reservado para dos líneas de
// título y tres de descripción, aunque el plato no tenga descripción.
function PlatoCard({ plato }: { plato: Plato }) {
  const descripcion = textoDescripcion(plato);
  const accion =
    'w-full bg-secondary-container text-on-secondary-container font-label font-medium py-3 px-4 rounded-xl hover:bg-secondary hover:text-on-secondary transition-colors duration-300 flex items-center justify-center gap-2 active:scale-95';
  return (
    <article className="md:col-span-6 lg:col-span-4 group bg-surface-container-lowest rounded-[1.5rem] p-6 lg:p-8 flex flex-col h-full">
      <div className="w-full h-48 shrink-0 mb-6 relative rounded-xl overflow-hidden">
        <ItemImage
          src={plato.imagen}
          alt={plato.nombre}
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
      </div>
      <div className="flex-grow flex flex-col">
        <div className="flex justify-between items-start mb-3 gap-4">
          <h3 className="font-display font-bold text-xl text-primary tracking-tight line-clamp-2 min-h-[3.5rem]">{plato.nombre}</h3>
          <Precio plato={plato} className="font-headline font-semibold text-lg text-secondary text-right shrink-0" />
        </div>
        <p className="font-body text-sm text-on-surface-variant leading-relaxed line-clamp-3 min-h-[4.3rem] mb-6" title={descripcion || undefined}>
          {descripcion}
        </p>
        <AddToCartButton itemId={plato.id} className={`mt-auto ${accion}`}>
          <span className="material-symbols-outlined">add</span> Añadir
        </AddToCartButton>
      </div>
    </article>
  );
}
