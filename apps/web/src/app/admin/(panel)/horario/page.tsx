// Horario del restaurante (recogida de pedidos y atención online). Se muestra en "Quiénes somos"
// y en el checkout. Cada día: abierto o cerrado y su franja; los festivos, mismo horario o cerrado.
'use client';

import { useState } from 'react';
import { AvisoError, EstadoError, Skeleton } from '@/components/ui/Estados';
import { DIAS_SEMANA, resumenHorario, validarHorario, type DiaSemana, type Franja, type Horario } from '@/config/horario';
import { AvisoExito, botonPrimario, CabeceraAdmin, inputAdmin, labelAdmin, PaginaAdmin } from '@/features/admin/ui';
import { useCarga } from '@/hooks/useCarga';
import { horarioService, mensajeDeError } from '@/services';

const FRANJA_NUEVA: Franja = { abre: '10:00', cierra: '22:00' };

function FormularioHorario({ inicial, onGuardado }: { inicial: Horario; onGuardado: (h: Horario) => void }) {
  const [horario, setHorario] = useState<Horario>(inicial);
  // Última franja de cada día, para recuperarla si se cierra y se vuelve a abrir sin guardar
  const [recordadas, setRecordadas] = useState<Partial<Record<DiaSemana, Franja>>>({});
  const [error, setError] = useState<string | null>(null);
  const [exito, setExito] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  function cambiarDia(dia: DiaSemana, franja: Franja | null) {
    setExito(null);
    setHorario((h) => ({ ...h, dias: { ...h.dias, [dia]: franja } }));
  }

  function alternarDia(dia: DiaSemana, abierto: boolean) {
    const actual = horario.dias[dia];
    if (!abierto && actual) setRecordadas((r) => ({ ...r, [dia]: actual }));
    cambiarDia(dia, abierto ? (recordadas[dia] ?? FRANJA_NUEVA) : null);
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    const invalido = validarHorario(horario);
    setError(invalido);
    setExito(null);
    if (invalido) return;
    setGuardando(true);
    try {
      onGuardado(await horarioService.guardar(horario));
      setExito('Horario guardado. La tienda lo muestra desde la próxima visita.');
    } catch (err) {
      setError(mensajeDeError(err));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form noValidate onSubmit={guardar} className="max-w-2xl bg-surface-container-lowest rounded-xl shadow-xs p-6 sm:p-8 space-y-5">
      <fieldset className="space-y-3">
        <legend className={labelAdmin}>Días de la semana</legend>
        {DIAS_SEMANA.map(({ id, nombre }) => {
          const franja = horario.dias[id];
          return (
            <div key={id} className="flex flex-wrap items-center gap-3 py-2 border-b border-surface-container last:border-0">
              <label className="flex items-center gap-2 w-40 text-sm font-semibold text-primary">
                <input
                  type="checkbox"
                  checked={franja !== null}
                  onChange={(e) => alternarDia(id, e.target.checked)}
                  className="w-4 h-4 accent-secondary"
                />
                {nombre}
              </label>
              {franja ? (
                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    aria-label={`${nombre}: abre`}
                    value={franja.abre}
                    onChange={(e) => cambiarDia(id, { ...franja, abre: e.target.value })}
                    className={`${inputAdmin} w-32`}
                  />
                  <span className="text-on-surface-variant">–</span>
                  <input
                    type="time"
                    aria-label={`${nombre}: cierra`}
                    value={franja.cierra}
                    onChange={(e) => cambiarDia(id, { ...franja, cierra: e.target.value })}
                    className={`${inputAdmin} w-32`}
                  />
                </div>
              ) : (
                <span className="text-sm text-on-surface-variant">Cerrado</span>
              )}
            </div>
          );
        })}
      </fieldset>

      <div>
        <label htmlFor="horario-festivos" className={labelAdmin}>
          Festivos
        </label>
        <select
          id="horario-festivos"
          value={horario.festivos}
          onChange={(e) => {
            setExito(null);
            setHorario((h) => ({ ...h, festivos: e.target.value === 'cerrado' ? 'cerrado' : 'igual' }));
          }}
          className={inputAdmin}
        >
          <option value="igual">Mismo horario que ese día de la semana</option>
          <option value="cerrado">Cerrado</option>
        </select>
      </div>

      <div className="bg-surface-container-low rounded-lg p-4 text-sm">
        <p className={labelAdmin}>Así se verá en la tienda</p>
        <ul className="space-y-0.5 text-on-surface-variant">
          {resumenHorario(horario).map((linea) => (
            <li key={linea}>{linea}</li>
          ))}
        </ul>
      </div>

      <AvisoError mensaje={error} />
      <AvisoExito mensaje={exito} />
      <div className="flex justify-end">
        <button type="submit" className={botonPrimario} disabled={guardando}>
          <span className="material-symbols-outlined text-base">save</span>
          {guardando ? 'Guardando…' : 'Guardar horario'}
        </button>
      </div>
    </form>
  );
}

export default function AdminHorarioPage() {
  const { datos: horario, setDatos, error, cargando, recargar } = useCarga(() => horarioService.obtener(), []);

  return (
    <PaginaAdmin>
      <CabeceraAdmin
        etiqueta="Restaurante"
        titulo="Horario"
        descripcion="Horario de recogida de pedidos y de atención online. Se muestra en «Quiénes somos» y al pagar con recogida."
      />
      {cargando ? (
        <Skeleton filas={4} />
      ) : error ? (
        <EstadoError mensaje={error} onReintentar={recargar} />
      ) : (
        horario && <FormularioHorario inicial={horario} onGuardado={setDatos} />
      )}
    </PaginaAdmin>
  );
}
