'use client';

import { useEffect, useRef, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { inventarioService, mensajeDeError, type ItemInventario } from '@/services';
import { botonPrimario, botonSecundario, inputAdmin, labelAdmin } from './ui';

// Modo escáner del inventario: con una pistola lectora (que "teclea" el código y pulsa Enter),
// cada lectura suma o resta unidades al producto con ese código de barras. Las lecturas se
// procesan en orden, una tras otra, aunque se escanee muy rápido.

interface Lectura {
  id: number;
  ok: boolean;
  texto: string;
}

export function EscanerStockModal({
  abierto,
  onCerrar,
  onActualizado,
}: {
  abierto: boolean;
  onCerrar: () => void;
  onActualizado: (item: ItemInventario) => void;
}) {
  const [codigo, setCodigo] = useState('');
  const [cantidad, setCantidad] = useState('1');
  const [tipo, setTipo] = useState<'entrada' | 'salida'>('entrada');
  const [lecturas, setLecturas] = useState<Lectura[]>([]);
  const [pendientes, setPendientes] = useState(0);
  const campo = useRef<HTMLInputElement>(null);
  const cola = useRef<Promise<void>>(Promise.resolve());
  const contador = useRef(0);

  useEffect(() => {
    if (abierto) setTimeout(() => campo.current?.focus(), 50);
  }, [abierto]);

  const anotar = (ok: boolean, texto: string) => setLecturas((l) => [{ id: ++contador.current, ok, texto }, ...l].slice(0, 30));

  async function procesar(leido: string, unidades: number, sentido: 'entrada' | 'salida') {
    try {
      const item = await inventarioService.buscarPorCodigo(leido);
      if (!item) {
        anotar(false, `${leido}: código sin asignar. Edita el producto y escanéalo en «Código de barras».`);
        return;
      }
      const actualizado = await inventarioService.ajustarStock(item.id, sentido === 'entrada' ? unidades : -unidades);
      onActualizado(actualizado);
      anotar(true, `${item.nombre}: ${sentido === 'entrada' ? '+' : '−'}${unidades} · quedan ${actualizado.stock} uds`);
    } catch (e) {
      anotar(false, `${leido}: ${mensajeDeError(e)}`);
    } finally {
      setPendientes((n) => n - 1);
    }
  }

  function leer(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const leido = codigo.trim();
    setCodigo('');
    if (!leido) return;
    const unidades = Number(cantidad);
    if (!Number.isInteger(unidades) || unidades < 1) {
      anotar(false, 'La cantidad por lectura debe ser un número entero mayor que 0.');
      return;
    }
    setPendientes((n) => n + 1);
    // En cola: cada lectura espera a la anterior (nunca dos ajustes a la vez del mismo producto)
    cola.current = cola.current.then(() => procesar(leido, unidades, tipo));
  }

  return (
    <Modal abierto={abierto} titulo="Escanear productos" onCerrar={onCerrar} ancho="max-w-lg">
      <div className="space-y-5">
        <p className="text-sm text-on-surface-variant">
          Haz clic en el campo del código y escanea los envases con la pistola. Cada lectura {tipo === 'entrada' ? 'suma' : 'resta'} la
          cantidad indicada. También puedes escribir el código y pulsar Enter.
        </p>
        <div className="grid grid-cols-2 gap-2">
          {(['entrada', 'salida'] as const).map((t) => (
            <button key={t} type="button" aria-pressed={tipo === t} onClick={() => setTipo(t)} className={`${tipo === t ? botonPrimario : botonSecundario} w-full`}>
              <span className="material-symbols-outlined text-base">{t === 'entrada' ? 'add' : 'remove'}</span>
              {t === 'entrada' ? 'Entrada (llega mercancía)' : 'Salida (merma o retirada)'}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className={labelAdmin} htmlFor="escaner-cantidad">
              Uds por lectura
            </label>
            <input id="escaner-cantidad" className={inputAdmin} type="number" min={1} step={1} value={cantidad} onChange={(e) => setCantidad(e.target.value)} />
          </div>
          <div className="col-span-2">
            <label className={labelAdmin} htmlFor="escaner-codigo">
              Código
            </label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-lg pointer-events-none">barcode_scanner</span>
              <input
                id="escaner-codigo"
                ref={campo}
                className={`${inputAdmin} pl-10 font-mono`}
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                onKeyDown={leer}
                placeholder="Escanea un código…"
                autoComplete="off"
              />
            </div>
          </div>
        </div>
        <div aria-live="polite" className="space-y-2">
          <p className="text-xs font-label uppercase tracking-widest text-on-surface-variant">
            Lecturas{pendientes > 0 ? ` · procesando ${pendientes}…` : ''}
          </p>
          {lecturas.length === 0 ? (
            <p className="text-sm text-on-surface-variant">Todavía no has escaneado nada.</p>
          ) : (
            <ul className="max-h-60 overflow-y-auto divide-y divide-surface-container rounded-lg bg-surface-container-low">
              {lecturas.map((l) => (
                <li key={l.id} className="flex items-start gap-2 px-3 py-2 text-sm">
                  <span className={`material-symbols-outlined text-base ${l.ok ? 'text-secondary' : 'text-error'}`}>{l.ok ? 'check_circle' : 'error'}</span>
                  <span className={l.ok ? 'text-on-surface' : 'text-error'}>{l.texto}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="flex justify-end">
          <button type="button" className={botonSecundario} onClick={onCerrar}>
            Terminar
          </button>
        </div>
      </div>
    </Modal>
  );
}
