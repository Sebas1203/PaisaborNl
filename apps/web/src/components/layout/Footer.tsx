import Link from 'next/link';
import { whatsappLink, WHATSAPP_DISPLAY } from '@/config/contact';
import { EMPRESA, lineaLegal } from '@/config/empresa';
import { SEDE_PRINCIPAL } from '@/config/sedes';
import { BrandLogo } from '@/components/BrandLogo';

// Footer del catálogo (cat_logo_de_productos_tienda_online), compartido por las pantallas de cliente.
const FOOTER_LINKS = [
  { label: 'Quiénes somos', href: '/quienes-somos' },
  { label: 'Privacidad', href: '/privacidad' },
  { label: 'Términos', href: '/terminos' },
];

const enlace = 'font-body text-label-sm text-on-surface-variant hover:text-secondary hover:underline decoration-secondary transition-all';

export function Footer() {
  return (
    <footer className="w-full bg-surface-container-low px-8 py-12 mt-20">
      <div className="flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="text-center md:text-left">
          <BrandLogo size="sm" withText />
          <address className="not-italic font-body text-label-sm text-on-surface-variant mt-1">
            {SEDE_PRINCIPAL.direccion}, {SEDE_PRINCIPAL.ciudad} · {SEDE_PRINCIPAL.pais}
          </address>
        </div>
        <div className="font-body text-label-sm text-primary text-center">
          © {new Date().getFullYear()} {EMPRESA.marcaCorta} — El sabor de casa en Ámsterdam.
        </div>
        <div className="flex flex-col items-center md:items-end gap-3">
          <a
            className="inline-flex items-center gap-2 bg-primary text-on-primary font-body text-label-sm font-semibold px-4 py-2 rounded-lg hover:bg-primary-container transition-colors"
            href={whatsappLink()}
            rel="noopener noreferrer"
            target="_blank"
          >
            <span className="material-symbols-outlined text-[18px]">chat</span>
            Escríbenos por WhatsApp
          </a>
          <div className="flex flex-wrap justify-center md:justify-end gap-x-6 gap-y-2">
            <span className="font-body text-label-sm text-on-surface-variant">{WHATSAPP_DISPLAY}</span>
            <a className={enlace} href={`mailto:${EMPRESA.email}`}>
              {EMPRESA.email}
            </a>
            <a className={enlace} href={EMPRESA.webUrl}>
              {EMPRESA.web}
            </a>
            <Link className={enlace} href="/seguimiento">
              Seguir mi pedido
            </Link>
            {FOOTER_LINKS.map(({ label, href }) => (
              <Link key={href} className={`${enlace} opacity-80 hover:opacity-100`} href={href}>
                {label}
              </Link>
            ))}
          </div>
        </div>
      </div>
      <p className="mt-8 font-body text-[11px] text-on-surface-variant/80 text-center">{lineaLegal()}</p>
    </footer>
  );
}
