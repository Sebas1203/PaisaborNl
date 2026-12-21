// Horario del restaurante: recogida de pedidos y atención online. Se guarda en la tabla
// configuracion (clave 'horario') y se edita en /admin/horario. Este valor por defecto es el que
// dio Diana (20/12/2026) y solo se usa si la base no responde o aún no tiene el horario.

export const DIAS_SEMANA = [
  { id: 'lunes', nombre: 'Lunes' },
  { id: 'martes', nombre: 'Martes' },
  { id: 'miercoles', nombre: 'Miércoles' },
  { id: 'jueves', nombre: 'Jueves' },
  { id: 'viernes', nombre: 'Viernes' },
  { id: 'sabado', nombre: 'Sábado' },
  { id: 'domingo', nombre: 'Domingo' },
] as const;

export type DiaSemana = (typeof DIAS_SEMANA)[number]['id'];

export interface Franja {
  abre: string; // "HH:MM"
  cierra: string; // "HH:MM"
}

export interface Horario {
  /** null = cerrado ese día */
  dias: Record<DiaSemana, Franja | null>;
  /** Festivos: mismo horario que ese día de la semana, o cerrado */
  festivos: 'igual' | 'cerrado';
}

const DIA_COMPLETO: Franja = { abre: '10:00', cierra: '22:00' };

export const HORARIO_POR_DEFECTO: Horario = {
  dias: {
    lunes: null,
    martes: DIA_COMPLETO,
    miercoles: DIA_COMPLETO,
    jueves: DIA_COMPLETO,
    viernes: DIA_COMPLETO,
    sabado: DIA_COMPLETO,
    domingo: DIA_COMPLETO,
  },
  festivos: 'igual',
};

const HORA = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

/** Mensaje de error si el horario no es válido; null si lo es */
export function validarHorario(horario: Horario): string | null {
  for (const { id, nombre } of DIAS_SEMANA) {
    const franja = horario.dias[id];
    if (!franja) continue;
    if (!HORA.test(franja.abre) || !HORA.test(franja.cierra)) return `${nombre}: escribe las horas como 10:00.`;
    if (franja.abre >= franja.cierra) return `${nombre}: la hora de cierre debe ser posterior a la de apertura.`;
  }
  if (horario.festivos !== 'igual' && horario.festivos !== 'cerrado') return 'Elige qué pasa los festivos.';
  return null;
}

/** Convierte el valor guardado (jsonb) en un Horario; si está mal formado devuelve null */
export function leerHorario(valor: unknown): Horario | null {
  if (!valor || typeof valor !== 'object') return null;
  const { dias, festivos } = valor as { dias?: Record<string, unknown>; festivos?: unknown };
  if (!dias || typeof dias !== 'object') return null;
  const horario: Horario = { dias: { ...HORARIO_POR_DEFECTO.dias }, festivos: festivos === 'cerrado' ? 'cerrado' : 'igual' };
  for (const { id } of DIAS_SEMANA) {
    const franja = dias[id] as Partial<Franja> | null | undefined;
    if (franja === undefined) return null;
    horario.dias[id] =
      franja && typeof franja.abre === 'string' && typeof franja.cierra === 'string' ? { abre: franja.abre, cierra: franja.cierra } : null;
  }
  return validarHorario(horario) ? null : horario;
}

const textoFranja = (f: Franja | null) => (f ? `${f.abre}–${f.cierra}` : 'cerrado');

/**
 * Horario en líneas cortas, agrupando días seguidos con el mismo horario:
 * ["Martes a domingo: 10:00–22:00", "Lunes: cerrado", "Festivos: mismo horario"]
 */
export function resumenHorario(horario: Horario): string[] {
  const grupos: { desde: string; hasta: string; texto: string }[] = [];
  for (const { id, nombre } of DIAS_SEMANA) {
    const texto = textoFranja(horario.dias[id]);
    const ultimo = grupos.at(-1);
    if (ultimo && ultimo.texto === texto) ultimo.hasta = nombre;
    else grupos.push({ desde: nombre, hasta: nombre, texto });
  }
  // Abiertos primero, luego los días cerrados (sort es estable: se mantiene el orden de la semana)
  grupos.sort((a, b) => Number(a.texto === 'cerrado') - Number(b.texto === 'cerrado'));
  const lineas = grupos.map((g) => {
    const dias = g.desde === g.hasta ? g.desde : `${g.desde} a ${g.hasta.toLowerCase()}`;
    return `${dias}: ${g.texto}`;
  });
  lineas.push(horario.festivos === 'igual' ? 'Festivos: mismo horario' : 'Festivos: cerrado');
  return lineas;
}
