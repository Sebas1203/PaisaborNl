'use client';

import { useEffect, useState } from 'react';
import { ItemImage } from '@/components/ItemImage';
import { AvisoError } from '@/components/ui/Estados';
import { CATEGORIAS_INVENTARIO, esCategoriaMenu, FOTO_MAX_MB, FOTO_TIPOS, VOLUMENES } from '@/config/inventario';
import { IVA_INCLUIDO } from '@/lib/format';
import { mensajeDeError, type DatosItemInventario } from '@/services';
import { validarFoto, validarItem } from '@/services/inventario';
import { botonPrimario, botonSecundario, inputAdmin, labelAdmin } from './ui';

// Formulario de producto / plato del inventario (crear y editar). El precio se escribe con IVA incluido.
// Los platos (menú) no llevan unidades: solo se activan o desactivan. Los productos pueden llevar
// stock y código de barras (para la pistola lectora).

const numero = (texto: string) => Number(texto.trim().replace(',', '.'));

export function FormularioItem({
  inicial,
  imagenActual,
  textoGuardar,
  onGuardar,
  onCancelar,
}: {
  inicial?: Partial<DatosItemInventario>;
  /** Foto que ya tiene el ítem (al editar) */
  imagenActual?: string;
  textoGuardar: string;
  onGuardar: (datos: DatosItemInventario) => Promise<void>;
  onCancelar: () => void;
}) {
  const editando = inicial?.categoria !== undefined;
  const [form, setForm] = useState({
    nombre: inicial?.nombre ?? '',
    categoria: inicial?.categoria ?? CATEGORIAS_INVENTARIO[0].id,
    precio: inicial?.precio !== undefined ? String(inicial.precio).replace('.', ',') : '',
    stock: inicial?.stock !== undefined && inicial.stock !== null ? String(inicial.stock) : '',
    codigoBarras: inicial?.codigoBarras ?? '',
    descripcion: inicial?.descripcion ?? '',
    volumen: inicial?.volumen ?? '',
    disponible: inicial?.disponible ?? true,
  });
  const [foto, setFoto] = useState<File | null>(null);
  const [vistaPrevia, setVistaPrevia] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const esMenu = esCategoriaMenu(form.categoria);

  // Al editar no se puede pasar de plato a producto ni al revés (son tablas distintas)
  const categorias = editando ? CATEGORIAS_INVENTARIO.filter((c) => esCategoriaMenu(c.id) === esCategoriaMenu(inicial.categoria!)) : CATEGORIAS_INVENTARIO;

  useEffect(() => {
    if (!foto) return setVistaPrevia(null);
    const url = URL.createObjectURL(foto);
    setVistaPrevia(url);
    return () => URL.revokeObjectURL(url);
  }, [foto]);

  const cambiar = (campo: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [campo]: e.target.value }));

  function elegirFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0] ?? null;
    const invalida = archivo ? validarFoto(archivo) : null;
    setError(invalida);
    setFoto(invalida ? null : archivo);
    if (invalida) e.target.value = '';
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const datos: DatosItemInventario = {
      nombre: form.nombre,
      categoria: form.categoria,
      precio: numero(form.precio),
      stock: esMenu || form.stock.trim() === '' ? null : Number(form.stock),
      codigoBarras: esMenu ? null : form.codigoBarras.trim() || null,
      descripcion: form.descripcion,
      volumen: form.volumen || null,
      disponible: form.disponible,
      foto,
    };
    const invalido = validarItem(datos);
    setError(invalido);
    if (invalido) return;
    setGuardando(true);
    try {
      await onGuardar(datos);
    } catch (err) {
      setError(mensajeDeError(err));
      setGuardando(false);
    }
  }

  return (
    <form noValidate onSubmit={enviar} className="space-y-5">
      <div>
        <label className={labelAdmin} htmlFor="item-nombre">
          Nombre *
        </label>
        <input id="item-nombre" className={inputAdmin} value={form.nombre} onChange={cambiar('nombre')} placeholder="Ej. Empanada de carne" />
      </div>
      <div className={`grid grid-cols-1 gap-4 ${esMenu ? 'sm:grid-cols-2' : 'sm:grid-cols-3'}`}>
        <div>
          <label className={labelAdmin} htmlFor="item-categoria">
            Categoría *
          </label>
          <select id="item-categoria" className={inputAdmin} value={form.categoria} onChange={cambiar('categoria')}>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelAdmin} htmlFor="item-precio">
            Precio (€) *
          </label>
          <input id="item-precio" className={inputAdmin} inputMode="decimal" value={form.precio} onChange={cambiar('precio')} placeholder="0,00" />
          <p className="text-[11px] text-on-surface-variant mt-1">{IVA_INCLUIDO}</p>
        </div>
        {!esMenu && (
          <div>
            <label className={labelAdmin} htmlFor="item-stock">
              Stock (uds)
            </label>
            <input id="item-stock" className={inputAdmin} type="number" min={0} step={1} value={form.stock} onChange={cambiar('stock')} placeholder="Sin control" />
            <p className="text-[11px] text-on-surface-variant mt-1">Vacío si no llevas las unidades.</p>
          </div>
        )}
      </div>

      {!esMenu && (
        <div>
          <label className={labelAdmin} htmlFor="item-codigo">
            Código de barras
          </label>
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-lg pointer-events-none">barcode_scanner</span>
            <input
              id="item-codigo"
              className={`${inputAdmin} pl-10 font-mono`}
              value={form.codigoBarras}
              onChange={cambiar('codigoBarras')}
              // La pistola termina con Enter: aquí no debe guardar el formulario
              onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
              placeholder="Haz clic aquí y escanea el envase con la pistola"
              autoComplete="off"
            />
          </div>
          <p className="text-[11px] text-on-surface-variant mt-1">Opcional. Solo para productos envasados; luego podrás sumar stock escaneándolos.</p>
        </div>
      )}

      <div>
        <span className={labelAdmin}>Foto</span>
        <div className="flex items-center gap-4">
          <ItemImage
            src={vistaPrevia ?? imagenActual}
            alt={form.nombre || 'Foto del producto'}
            className="w-24 h-24 rounded-lg object-cover bg-surface-container-high shrink-0"
          />
          <div className="space-y-2">
            <label className={`${botonSecundario} cursor-pointer`}>
              <span className="material-symbols-outlined text-base">add_photo_alternate</span>
              {foto ? 'Cambiar foto' : imagenActual ? 'Subir otra foto' : 'Subir foto'}
              <input type="file" accept={FOTO_TIPOS.join(',')} className="sr-only" onChange={elegirFoto} />
            </label>
            <p className="text-[11px] text-on-surface-variant">
              {foto ? `${foto.name} · se sube al guardar` : `JPEG, PNG o WebP, hasta ${FOTO_MAX_MB} MB.`}
            </p>
          </div>
        </div>
      </div>

      <div>
        <label className={labelAdmin} htmlFor="item-volumen">
          Volumen
        </label>
        <select id="item-volumen" className={`${inputAdmin} sm:max-w-xs`} value={form.volumen} onChange={cambiar('volumen')}>
          <option value="">Sin volumen</option>
          {/* Un valor guardado que ya no está en la lista se sigue mostrando */}
          {[...VOLUMENES, ...(form.volumen && !VOLUMENES.includes(form.volumen) ? [form.volumen] : [])].map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
        <p className="text-[11px] text-on-surface-variant mt-1">Para bebidas y envases. Se muestra en la tienda junto a la descripción.</p>
      </div>

      <div>
        <label className={labelAdmin} htmlFor="item-descripcion">
          Descripción
        </label>
        <textarea
          id="item-descripcion"
          className={`${inputAdmin} resize-none`}
          rows={3}
          value={form.descripcion}
          onChange={cambiar('descripcion')}
          placeholder="Opcional. Ingredientes y alérgenos pendientes de confirmar."
        />
      </div>
      <label className="flex items-start gap-3 text-sm text-on-surface cursor-pointer">
        <input
          type="checkbox"
          className="form-checkbox rounded-sm text-secondary focus:ring-secondary mt-0.5"
          checked={form.disponible}
          onChange={(e) => setForm((f) => ({ ...f, disponible: e.target.checked }))}
        />
        <span>
          Disponible en la tienda
          {esMenu && <span className="block text-[11px] text-on-surface-variant">Los platos no llevan unidades: se ofrecen mientras esté activado.</span>}
        </span>
      </label>
      <AvisoError mensaje={error} />
      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
        <button type="button" className={botonSecundario} onClick={onCancelar} disabled={guardando}>
          Cancelar
        </button>
        <button type="submit" className={botonPrimario} disabled={guardando}>
          <span className="material-symbols-outlined text-base">save</span>
          {guardando ? (foto ? 'Subiendo foto y guardando…' : 'Guardando…') : textoGuardar}
        </button>
      </div>
    </form>
  );
}
