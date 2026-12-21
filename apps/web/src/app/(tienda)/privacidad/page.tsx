import Link from 'next/link';
import { whatsappLink, WHATSAPP_DISPLAY } from '@/config/contact';
import { EMPRESA } from '@/config/empresa';
import { canonica } from '@/config/sitio';

export const metadata = { title: 'Privacidad — Paisabor Típico', alternates: canonica('/privacidad') };

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="font-headline text-xl font-bold text-primary">{titulo}</h2>
      <div className="text-on-surface-variant leading-relaxed space-y-2">{children}</div>
    </section>
  );
}

export default function PrivacidadPage() {
  return (
    <main className="max-w-3xl mx-auto px-6 pt-32 pb-20 space-y-8">
      <header className="space-y-2">
        <h1 className="font-headline text-3xl sm:text-4xl font-bold text-primary tracking-tight">Privacidad</h1>
        <p className="text-sm text-on-surface-variant">Última actualización: 21 de diciembre de 2026.</p>
      </header>

      <Seccion titulo="Responsable">
        <p>
          El responsable del tratamiento es {EMPRESA.marcaCorta} ({EMPRESA.nombreFiscal}), con domicilio fiscal en {EMPRESA.direccionFiscal} y
          número de registro mercantil (KvK) {EMPRESA.kvk}. Puedes contactarnos en{' '}
          <a className="text-secondary font-semibold hover:underline" href={`mailto:${EMPRESA.email}`}>{EMPRESA.email}</a> o por WhatsApp al{' '}
          {WHATSAPP_DISPLAY}.
        </p>
      </Seccion>

      <Seccion titulo="Qué datos tratamos">
        <ul className="list-disc space-y-1 pl-5">
          <li>Datos de contacto: nombre, correo electrónico, teléfono y dirección de entrega.</li>
          <li>Datos del pedido: platos, importes, fecha, franja de entrega o recogida y notas.</li>
          <li>Si creas una cuenta: nombre, correo, teléfono, dirección y contraseña cifrada.</li>
          <li>Datos del catering: tipo de evento, fecha, número de invitados, lugar y observaciones.</li>
          <li>Datos técnicos: dirección IP y registros de acceso que guarda el proveedor de alojamiento.</li>
        </ul>
        <p>No almacenamos los datos completos de tu tarjeta. El pago se gestiona a través de Mollie.</p>
      </Seccion>

      <Seccion titulo="Para qué y con qué base legal">
        <ul className="list-disc space-y-1 pl-5">
          <li>Gestionar tu pedido, el pago, la entrega o recogida y la atención al cliente: ejecución del contrato.</li>
          <li>Responder a las solicitudes de catering y preparar el presupuesto: medidas precontractuales a petición tuya.</li>
          <li>Emitir facturas y llevar la contabilidad: obligación legal.</li>
          <li>Proteger la tienda frente al fraude y resolver incidencias: interés legítimo.</li>
        </ul>
        <p>No usamos tus datos para enviarte publicidad sin tu consentimiento.</p>
      </Seccion>

      <Seccion titulo="Cuánto tiempo los guardamos">
        <p>
          Los datos de pedidos y facturación se conservan mientras sean necesarios para tu pedido y, después, durante los plazos legales de
          conservación (con carácter general, 7 años para la documentación administrativa y contable). Los datos de tu cuenta se guardan hasta que
          solicites su baja. Las solicitudes de catering se conservan durante su tramitación y los plazos legales aplicables. Los registros
          técnicos del alojamiento se conservan según sus plazos habituales.
        </p>
      </Seccion>

      <Seccion titulo="Con quién compartimos">
        <ul className="list-disc space-y-1 pl-5">
          <li><strong>Supabase</strong>: base de datos y autenticación; la base está alojada en la Unión Europea (Irlanda).</li>
          <li><strong>Mollie</strong>: proveedor de pagos.</li>
          <li><strong>Resend</strong>: envío de correos de confirmación y avisos.</li>
          <li><strong>Proveedor de alojamiento (Coolify/Hetzner)</strong>: sirve la web y la API.</li>
        </ul>
        <p>
          No vendemos tus datos. Si nos escribes por WhatsApp, usas un servicio de Meta sujeto a sus propias condiciones. Si algún proveedor trata
          datos fuera del Espacio Económico Europeo, se aplican las garantías contractuales previstas por la normativa.
        </p>
      </Seccion>

      <Seccion titulo="Tus derechos">
        <p>
          Puedes solicitar el acceso, la rectificación, la supresión, la limitación, la oposición o la portabilidad de tus datos escribiéndonos a{' '}
          {EMPRESA.email}. Responderemos en el plazo legal. Si consideras que no hemos atendido bien tu solicitud, puedes reclamar ante la
          autoridad neerlandesa de protección de datos (Autoriteit Persoonsgegevens, autoriteitpersoonsgegevens.nl).
        </p>
      </Seccion>

      <Seccion titulo="Cookies y seguridad">
        <p>
          Usamos solo cookies y almacenamiento técnico necesarios para mantener tu sesión y tu carrito. No usamos cookies publicitarias ni
          herramientas de analítica. Puedes borrar los datos de tu navegador en cualquier momento. Aplicamos medidas técnicas y organizativas
          para proteger tus datos.
        </p>
      </Seccion>

      <Seccion titulo="Cambios">
        <p>
          Podemos actualizar esta política para reflejar cambios en la tienda o en la normativa. La versión publicada en esta página es la
          vigente.
        </p>
      </Seccion>

      <Seccion titulo="Preguntas">
        <p>
          Escríbenos a{' '}
          <a className="text-secondary font-semibold hover:underline" href={`mailto:${EMPRESA.email}`}>{EMPRESA.email}</a> o por WhatsApp al{' '}
          <a
            className="text-secondary font-semibold hover:underline"
            href={whatsappLink('Hola Paisabor, tengo una pregunta sobre privacidad.')}
            rel="noopener noreferrer"
            target="_blank"
          >
            {WHATSAPP_DISPLAY}
          </a>
          .
        </p>
      </Seccion>

      <Link href="/" className="inline-flex items-center gap-1 text-sm font-semibold text-secondary hover:underline">
        <span className="material-symbols-outlined text-base">arrow_back</span>
        Volver a la tienda
      </Link>
    </main>
  );
}
