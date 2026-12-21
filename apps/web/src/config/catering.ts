// Reglas y textos del servicio de catering. Única fuente para que todas las pantallas coincidan.
// Condiciones aprobadas por Diana (briefing del 20/12/2026, bloque B, aprobado el 20/12/2026).

import type { TipoEvento } from '@/services/tipos';

/** Plazo máximo de respuesta a una solicitud, en horas laborables */
export const CATERING_RESPUESTA_HORAS = 24;

/** Antelación mínima para reservar, en horas */
export const CATERING_ANTICIPACION_HORAS = 72;

/** Antelación recomendada para eventos grandes, en días (sin validar: no hay definición de «evento grande») */
export const CATERING_ANTICIPACION_GRANDES_DIAS = 7;

/** Pedido mínimo, texto aprobado tal cual («10 personas o 150 €»). Solo se informa; el formulario no lo valida */
export const CATERING_MINIMO = { personas: 10, euros: 150 };

/** Máximo de porciones por plato en una solicitud */
export const CATERING_MAX_PORCIONES = 500;

export const TIPOS_EVENTO: { id: TipoEvento; nombre: string }[] = [
  { id: 'cumpleanos', nombre: 'Cumpleaños' },
  { id: 'familiar', nombre: 'Reunión familiar' },
  { id: 'boda', nombre: 'Boda' },
  { id: 'corporativo', nombre: 'Evento empresarial' },
  { id: 'cultural', nombre: 'Evento cultural' },
  { id: 'concierto', nombre: 'Concierto' },
  { id: 'institucional', nombre: 'Evento institucional' },
  { id: 'otro', nombre: 'Otro' },
];

/** "en un máximo de 24 horas laborables" */
export const textoRespuesta = () => `en un máximo de ${CATERING_RESPUESTA_HORAS} horas laborables`;

/** "Reserva con al menos 72 h de antelación (7 días para eventos grandes)" */
export const textoAnticipacion = () =>
  `Reserva con al menos ${CATERING_ANTICIPACION_HORAS} h de antelación (${CATERING_ANTICIPACION_GRANDES_DIAS} días para eventos grandes)`;

/** "10 personas o 150 €" */
export const textoMinimo = () => `${CATERING_MINIMO.personas} personas o ${CATERING_MINIMO.euros} €`;

/** Primer día que se puede elegir para el evento (YYYY-MM-DD): hoy + 72 h */
export function primeraFechaCatering(hoy: Date = new Date()): string {
  const d = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + Math.ceil(CATERING_ANTICIPACION_HORAS / 24));
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Condiciones del servicio que se publican en /catering */
export const CONDICIONES_CATERING = [
  { icono: 'schedule', titulo: 'Respuesta', texto: `Te respondemos ${textoRespuesta()}.` },
  {
    icono: 'event',
    titulo: 'Antelación',
    texto: `Al menos ${CATERING_ANTICIPACION_HORAS} horas antes del evento; para eventos grandes, al menos ${CATERING_ANTICIPACION_GRANDES_DIAS} días.`,
  },
  { icono: 'groups', titulo: 'Pedido mínimo', texto: `${textoMinimo()}.` },
  { icono: 'storefront', titulo: 'Recogida', texto: 'Sin coste, previa confirmación.' },
  { icono: 'inventory_2', titulo: 'Qué incluye', texto: 'Los alimentos y los envases adecuados para transportarlos; la entrega, cuando la contratas.' },
  {
    icono: 'add_circle',
    titulo: 'Servicios adicionales',
    texto: 'Montaje, vajilla, cubiertos, personal, decoración y equipos térmicos, con presupuesto aparte.',
  },
  { icono: 'map', titulo: 'Cobertura', texto: 'Ámsterdam y otras ciudades de los Países Bajos, según capacidad y presupuesto.' },
  { icono: 'restaurant_menu', titulo: 'Menús a medida', texto: 'Preparamos menús personalizados con presupuesto previo.' },
] as const;

/** Tarifas orientativas de transporte desde la sede; el importe final va en la propuesta */
export const TARIFAS_TRANSPORTE: { zona: string; precio: number | null }[] = [
  { zona: 'Ámsterdam Centrum', precio: 15 },
  { zona: 'Resto de Ámsterdam', precio: 25 },
  { zona: 'Diemen', precio: 30 },
  { zona: 'Amstelveen', precio: 35 },
  { zona: 'Zaandam', precio: 40 },
  { zona: 'Almere', precio: 50 },
  { zona: 'Utrecht', precio: 65 },
  { zona: 'Otras ciudades', precio: null },
];

/** Pago, cambios y cancelaciones del catering */
export const PAGO_CATERING = [
  'Para confirmar la reserva pedimos un anticipo del 50 %; el resto se paga 48 horas antes del evento, salvo que acordemos otra cosa.',
  'Empresas e instituciones pagan por transferencia, con factura o presupuesto.',
  'Puedes cambiar el menú, el número de invitados o la dirección hasta 72 horas antes del evento, según disponibilidad.',
];

export const CANCELACION_CATERING = [
  { plazo: '7 días o más antes del evento', cargo: 'Sin cargo' },
  { plazo: 'De 72 horas a menos de 7 días', cargo: '25 %' },
  { plazo: 'De 24 a menos de 72 horas', cargo: '50 %' },
  { plazo: 'Menos de 24 horas', cargo: 'Hasta el 100 %, según los gastos y compromisos ya asumidos' },
];

/** Preguntas frecuentes del catering */
export const FAQ_CATERING = [
  { pregunta: '¿Cuánto tardáis en responder?', respuesta: `Hasta ${CATERING_RESPUESTA_HORAS} horas laborables.` },
  {
    pregunta: '¿Con cuánta antelación tengo que pedir el catering?',
    respuesta: `${CATERING_ANTICIPACION_HORAS} horas como mínimo; para eventos grandes, al menos ${CATERING_ANTICIPACION_GRANDES_DIAS} días.`,
  },
  { pregunta: '¿Hacéis entregas fuera de Ámsterdam?', respuesta: 'Sí, previa confirmación de la cobertura y con presupuesto.' },
  { pregunta: '¿Puedo personalizar el menú?', respuesta: 'Sí. Pide un presupuesto; depende de la disponibilidad.' },
  { pregunta: '¿Ofrecéis montaje o camareros?', respuesta: 'Sí, se presupuestan como servicios adicionales.' },
  {
    pregunta: '¿Emitís factura?',
    respuesta: 'Sí. Indica la razón social, la dirección de facturación y el número de BTW de tu empresa, cuando corresponda.',
  },
];
