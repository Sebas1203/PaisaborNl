'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { DatosEntrega } from '@/components/order/DatosEntrega';
import { ResumenPedido } from '@/components/order/ResumenPedido';
import { EstadoError, Skeleton } from '@/components/ui/Estados';
import { textoImporteEnvio } from '@/config/envio';
import { borrarDatosCheckout, leerDatosCheckout } from '@/features/cart/datosCheckout';
import { clearLastOrder, readLastOrder, useCart } from '@/features/cart/CartProvider';
import { formatEUR } from '@/lib/format';
import { envioDe, lineasGuardadasConItem, totales } from '@/lib/pedidos';
import { useAuth } from '@/providers/AuthProvider';
import { mensajeDeError, pagosService, pedidosService, type PedidoPublico } from '@/services';
import type { ResultadoPago } from '@/services/api/pagos';
import type { DeliveryMethod, OrderStatus } from '@/types';
import { aPedidoPublico } from '@/services/pedidos';

// Confirmación de compra (/checkout/exito), con y sin cuenta.
// - Con la API (Mollie): el pedido ya se creó antes de ir a pagar. Al volver se comprueba el pago:
//   pagado -> se vacía el carrito; fallido, expirado o cancelado -> /checkout/error; pendiente ->
//   se muestra como pendiente y el carrito se conserva.
// - Sin la API (pago simulado): crea aquí el pedido ("pendiente") con el carrito y los datos de entrega.

const CLAVE_CREADO = 'paisabor:pedido-creado';

/** Lo mínimo para volver a consultar el pedido recién creado (también sin cuenta) */
export interface PedidoCreadoGuardado {
  id: string;
  email: string;
  nombre: string;
}

/** Último pedido creado en esta pestaña (sessionStorage), o null */
export function leerPedidoCreado(): PedidoCreadoGuardado | null {
  try {
    const raw = sessionStorage.getItem(CLAVE_CREADO);
    const dato = raw ? (JSON.parse(raw) as Partial<PedidoCreadoGuardado>) : null;
    return dato?.id && dato.email ? { id: dato.id, email: dato.email, nombre: dato.nombre ?? '' } : null;
  } catch {
    return null;
  }
}

export function guardarPedidoCreado(dato: PedidoCreadoGuardado) {
  try {
    sessionStorage.setItem(CLAVE_CREADO, JSON.stringify(dato));
  } catch {
    // sin sessionStorage solo se pierde poder recargar esta confirmación
  }
}

/** 'simulado' sin la API; con Mollie, el estado del pago al volver */
type PagoCreado = 'simulado' | NonNullable<ResultadoPago['estadoPago']>;

interface Estado {
  pedido: PedidoPublico | null;
  pago: PagoCreado | null;
  error: string | null;
  cargando: boolean;
}

const PAGO_NO_COMPLETADO = new Set<PagoCreado>(['fallido', 'expirado', 'cancelado']);

const Ctx = createContext<Estado>({ pedido: null, pago: null, error: null, cargando: true });
const usePedidoCreado = () => useContext(Ctx);

// Evita crear el pedido dos veces si el efecto se ejecuta de nuevo (StrictMode)
let creando: Promise<PedidoPublico> | null = null;

export function PedidoCreadoProvider({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const { clear } = useCart();
  const vaciarCarrito = useRef(clear);
  vaciarCarrito.current = clear;
  const router = useRouter();
  const irA = useRef(router.replace);
  irA.current = router.replace;
  const [estado, setEstado] = useState<Estado>({ pedido: null, pago: null, error: null, cargando: true });
  const userId = user?.id;

  useEffect(() => {
    // Se espera a saber si hay sesión para asociar el pedido a la cuenta cuando la hay
    if (loading) return;
    let activo = true;

    if (pagosService) {
      const comprobar = pagosService.comprobar;
      const guardado = leerPedidoCreado();
      const codigoUrl = new URLSearchParams(window.location.search).get('pedido');
      // Sin el pedido guardado en esta pestaña (otro navegador, enlace copiado…) falta el correo
      if (!guardado || (codigoUrl && codigoUrl.toUpperCase() !== guardado.id.toUpperCase())) {
        setEstado({
          pedido: null,
          pago: null,
          cargando: false,
          error: 'No encontramos el pedido en esta pestaña. Consúltalo en «Seguir mi pedido» con tu número de pedido y tu correo.',
        });
        return;
      }
      (async () => {
        const { estadoPago } = await comprobar(guardado.id, guardado.email);
        const pago: PagoCreado = estadoPago ?? 'pendiente';
        if (PAGO_NO_COMPLETADO.has(pago)) {
          irA.current(`/checkout/error?pedido=${encodeURIComponent(guardado.id)}&motivo=${pago}`);
          return null;
        }
        if (pago === 'pagado') {
          clearLastOrder();
          borrarDatosCheckout();
          vaciarCarrito.current();
        }
        return { pedido: await pedidosService.obtenerPublico(guardado.id, guardado.email), pago };
      })()
        .then((r) => {
          if (!activo || !r) return;
          setEstado({ pedido: r.pedido, pago: r.pago, cargando: false, error: r.pedido ? null : 'No encontramos el pedido.' });
        })
        .catch((e) => activo && setEstado({ pedido: null, pago: null, cargando: false, error: mensajeDeError(e) }));
      return () => {
        activo = false;
      };
    }

    const lineas = readLastOrder();
    const datos = leerDatosCheckout();
    let promesa: Promise<PedidoPublico | null>;

    if (lineas.length && datos) {
      creando ??= pedidosService
        .crear({
          clienteId: userId,
          cliente: datos.nombre,
          email: datos.email,
          telefono: datos.telefono,
          entrega: datos.entrega,
          fechaEntrega: datos.fechaEntrega,
          franja: datos.franja,
          direccion: datos.direccion,
          notas: datos.notas,
          lineas,
        })
        .then((pedido) => {
          guardarPedidoCreado({ id: pedido.id, email: pedido.email, nombre: pedido.cliente });
          clearLastOrder();
          borrarDatosCheckout();
          vaciarCarrito.current();
          return aPedidoPublico(pedido);
        })
        .finally(() => {
          creando = null;
        });
      promesa = creando;
    } else {
      // Recarga de la confirmación: misma consulta que el seguimiento público (número + correo)
      const guardado = leerPedidoCreado();
      promesa = guardado ? pedidosService.obtenerPublico(guardado.id, guardado.email) : Promise.resolve(null);
    }

    promesa
      .then((pedido) => {
        if (!activo) return;
        setEstado({ pedido, pago: 'simulado', cargando: false, error: pedido ? null : 'No encontramos un pedido reciente para confirmar.' });
      })
      .catch((e) => activo && setEstado({ pedido: null, pago: null, cargando: false, error: mensajeDeError(e) }));
    return () => {
      activo = false;
    };
  }, [loading, userId]);

  return <Ctx.Provider value={estado}>{children}</Ctx.Provider>;
}

// Textos de la confirmación según cómo quedó el pago. Los que dependen de si es entrega a domicilio
// o recogida en la tienda van por método.
type Texto = string | Record<DeliveryMethod, string>;
type Parte = 'etiqueta' | 'subtitulo' | 'aviso' | 'paso' | 'metodo' | 'detalle' | 'estado' | 'siguiente';

const HORA_POR_WHATSAPP: Record<DeliveryMethod, string> = {
  domicilio: 'Te confirmaremos la hora de entrega por WhatsApp.',
  recogida: 'Te confirmaremos por WhatsApp la hora a la que puedes pasar a recogerlo.',
};

// Con Mollie, los pagos fallidos, caducados o cancelados llevan a /checkout/error: aquí solo hay tres casos
const TEXTOS: Record<'simulado' | 'pagado' | 'pendiente', Record<Parte, Texto>> = {
  simulado: {
    etiqueta: 'Pedido de prueba registrado',
    subtitulo: 'Lo hemos registrado como pendiente. Te avisaremos por WhatsApp cuando lo confirmemos.',
    aviso: 'Esta es una versión de prueba: no se ha cobrado nada y no se envían correos. Guarda el número de pedido para consultarlo en «Seguir mi pedido».',
    paso: 'Por confirmar',
    metodo: 'Pago simulado',
    detalle: 'Pago de prueba: no se ha cobrado nada ni se ha conectado con ningún banco.',
    estado: 'Sin cobro (prueba)',
    siguiente: 'El equipo revisa el pedido y te escribe por WhatsApp para confirmarlo. Puedes ver su estado en cualquier momento con el número de pedido.',
  },
  pagado: {
    etiqueta: 'Pago confirmado',
    subtitulo: {
      domicilio: 'Tu pedido está confirmado. Te avisaremos por WhatsApp de la hora de entrega.',
      recogida: 'Tu pedido está confirmado. Te avisaremos por WhatsApp cuando esté listo para recoger.',
    },
    aviso: 'La tienda está en modo de pruebas: el pago se simuló en Mollie y no se ha cobrado dinero real. Te enviamos la confirmación por correo. Guarda el número de pedido para consultarlo en «Seguir mi pedido».',
    paso: 'Pagado',
    metodo: 'Mollie (modo de pruebas)',
    detalle: 'Pago simulado en la página de Mollie: no se ha cobrado dinero real.',
    estado: 'Pagado',
    siguiente: {
      domicilio: 'Preparamos tu pedido para el día y la franja que elegiste y te escribimos por WhatsApp con la hora de entrega. Puedes ver su estado en cualquier momento con el número de pedido.',
      recogida: 'Preparamos tu pedido para el día y la franja que elegiste y te escribimos por WhatsApp cuando esté listo para recoger. Puedes ver su estado en cualquier momento con el número de pedido.',
    },
  },
  pendiente: {
    etiqueta: 'Pago pendiente',
    subtitulo: 'Tu pedido está registrado. Lo confirmaremos en cuanto Mollie confirme el pago.',
    aviso: 'Si ya pagaste, la confirmación puede tardar unos minutos. Puedes consultarla más tarde en «Seguir mi pedido» con tu número de pedido y tu correo.',
    paso: 'Esperando el pago',
    metodo: 'Mollie (modo de pruebas)',
    detalle: 'Mollie todavía no ha confirmado el pago. No se ha cobrado dinero real: la tienda está en modo de pruebas.',
    estado: 'Pendiente',
    siguiente: 'En cuanto Mollie confirme el pago, confirmamos tu pedido y te escribimos por WhatsApp. Puedes ver su estado en cualquier momento con el número de pedido.',
  },
};

/** Texto de la confirmación que depende del pago (simulado, pagado o pendiente) y del método de entrega */
export function TextoPedidoCreado({ parte }: { parte: Parte }) {
  const { pedido, pago, cargando } = usePedidoCreado();
  if (cargando) return <>…</>;
  const texto = TEXTOS[pago === 'pagado' || pago === 'simulado' ? pago : 'pendiente'][parte];
  if (typeof texto === 'string') return <>{texto}</>;
  return <>{pedido ? texto[pedido.entrega] : '…'}</>;
}

/** Texto o icono según el pedido sea a domicilio o para recoger (neutro mientras carga) */
export function SegunEntregaPedidoCreado({ domicilio, recogida, neutro }: { domicilio: React.ReactNode; recogida: React.ReactNode; neutro: React.ReactNode }) {
  const { pedido } = usePedidoCreado();
  return <>{!pedido ? neutro : pedido.entrega === 'recogida' ? recogida : domicilio}</>;
}

/** Aviso de que la hora se confirma por WhatsApp, con las palabras de entrega o de recogida */
export function HoraPedidoCreado() {
  const { pedido } = usePedidoCreado();
  return <>{pedido ? HORA_POR_WHATSAPP[pedido.entrega] : 'Te confirmaremos la hora por WhatsApp.'}</>;
}

/**
 * Barra de pasos: pedido registrado -> pago -> entrega o recogida. Con el pago confirmado el paso 2
 * queda hecho (✓) y el actual es la entrega o recogida; si no, el actual es el paso 2.
 */
/** Paso en curso de la barra (0 a 4; 5 = todo hecho) según el estado del pedido y del pago */
function pasoActual(estado: OrderStatus | undefined, pago: PagoCreado | null): number {
  if (estado === 'entregado') return 5;
  if (estado === 'listo') return 3;
  if (estado === 'en_preparacion' || estado === 'confirmado' || pago === 'pagado') return 2;
  return 1;
}

export function PasosPedidoCreado() {
  const { pedido, pago, cargando } = usePedidoCreado();
  const actual = cargando ? 1 : pasoActual(pedido?.estado, pago);
  const pasos = [
    <>Pedido registrado</>,
    <TextoPedidoCreado key="pago" parte="paso" />,
    <>En preparación</>,
    <>Preparado</>,
    <SegunEntregaPedidoCreado key="entrega" domicilio="Entregado" recogida="Recogido" neutro="Entregado o recogido" />,
  ];
  return (
    <ol aria-label="Estado del pedido" className="flex flex-wrap items-center justify-center gap-y-2 max-w-2xl mx-auto mb-10 px-6 py-3 bg-surface-container rounded-full text-xs font-label">
      {pasos.map((texto, i) => {
        const hecho = i < actual;
        const esActual = i === actual;
        return (
          <li key={i} className="contents">
            {i > 0 && <span aria-hidden className={`h-[2px] w-4 sm:w-10 mx-2 ${i <= actual ? 'bg-secondary/30' : 'bg-surface-dim'}`} />}
            <span
              aria-current={esActual ? 'step' : undefined}
              className={`flex items-center gap-2 ${hecho ? 'text-secondary font-semibold' : esActual ? 'text-primary font-medium' : 'text-on-surface-variant/70'}`}
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                  hecho ? 'bg-secondary text-on-secondary' : esActual ? 'bg-primary text-surface-bright' : 'bg-surface-variant'
                }`}
              >
                {hecho ? '✓' : i + 1}
              </span>
              <span>{texto}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function NumeroPedido() {
  const { pedido } = usePedidoCreado();
  return <>#{pedido?.id ?? '…'}</>;
}

/** Total de productos (más el envío cuando ya tiene precio) o IVA de los productos */
export function ImportePedidoCreado({ parte }: { parte: 'total' | 'iva' }) {
  const { pedido } = usePedidoCreado();
  const t = totales(pedido?.lineas ?? []);
  const envio = pedido ? envioDe(pedido) : 0;
  return <>{formatEUR(parte === 'total' ? t.total + envio : t.iva)}</>;
}

export function ResumenPedidoCreado({ titulo }: { titulo?: string }) {
  const { pedido, error, cargando } = usePedidoCreado();
  if (cargando) return <Skeleton filas={3} />;
  if (error || !pedido)
    return (
      <div className="space-y-3">
        <EstadoError mensaje={error ?? 'No se pudo crear el pedido.'} />
        <Link href="/carrito" className="block text-center text-sm font-semibold text-secondary hover:underline">
          Volver al carrito
        </Link>
      </div>
    );
  return <ResumenPedido lineas={lineasGuardadasConItem(pedido.lineas)} titulo={titulo} entrega={pedido.entrega} envio={envioDe(pedido)} />;
}

/** Línea de envío del pedido recién creado ("Gratis", "Se confirma por WhatsApp"…) */
export function EnvioPedidoCreado() {
  const { pedido } = usePedidoCreado();
  return <>{pedido ? textoImporteEnvio(envioDe(pedido)) : '…'}</>;
}

/** Método, día y franja del pedido recién creado */
export function EntregaPedidoCreado() {
  const { pedido, cargando } = usePedidoCreado();
  if (cargando) return <Skeleton filas={2} />;
  if (!pedido) return null;
  return <DatosEntrega entrega={pedido.entrega} fechaEntrega={pedido.fechaEntrega} franja={pedido.franja} />;
}

/** Con cuenta lleva a Mis pedidos; sin cuenta, al seguimiento público con el número ya puesto */
export function EnlacePedidoCreado({ className, children }: { className?: string; children: React.ReactNode }) {
  const { pedido } = usePedidoCreado();
  const { user } = useAuth();
  const href = user
    ? pedido
      ? `/mis-pedidos/${pedido.id}`
      : '/mis-pedidos'
    : `/seguimiento${pedido ? `?pedido=${encodeURIComponent(pedido.id)}` : ''}`;
  return (
    <Link className={className} href={href}>
      {children}
    </Link>
  );
}

/** Solo sin sesión: invita a crear una cuenta con los datos del pedido (opcional) */
export function OfertaCrearCuenta() {
  const { pedido } = usePedidoCreado();
  const { user, loading } = useAuth();
  if (loading || user || !pedido) return null;
  return (
    <div className="mt-10 p-6 rounded-xl bg-secondary-fixed/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <span className="material-symbols-outlined text-secondary text-2xl shrink-0">person_add</span>
        <div>
          <h2 className="font-headline font-bold text-base text-primary">¿Quieres guardar tus pedidos?</h2>
          <p className="text-sm text-on-surface-variant mt-0.5">
            Crea una cuenta con este correo y verás este pedido y los siguientes en «Mis pedidos». Es opcional.
          </p>
        </div>
      </div>
      <Link
        href="/registro?desde=pedido&next=/mis-pedidos"
        className="w-full md:w-auto shrink-0 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-secondary text-on-secondary font-label text-sm font-semibold hover:opacity-90 transition-opacity"
      >
        Crear cuenta
      </Link>
    </div>
  );
}
