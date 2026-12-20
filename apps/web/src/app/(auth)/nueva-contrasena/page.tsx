// Elegir una contraseña nueva. Llega aquí el enlace del correo de "Recuperar contraseña": el cliente
// de Supabase canjea el código del enlace por una sesión y entonces se puede guardar la contraseña.
// El enlace solo funciona en el mismo navegador donde se pidió (flujo PKCE).
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { BrandLogo } from '@/components/BrandLogo';
import { AvisoError } from '@/components/ui/Estados';
import { SUPABASE_ACTIVO } from '@/config/supabase';
import { supabaseNavegador } from '@/lib/supabase/navegador';
import { validarPassword } from '@/services/auth';
import { errorDeSupabase } from '@/services/supabase/auth';

type Estado = 'comprobando' | 'listo' | 'sin-enlace' | 'guardada';

const inputClass =
  'form-input w-full bg-transparent border-0 border-b-2 border-surface-container-highest px-0 py-2 text-on-surface font-body text-lg focus:ring-0 focus:border-secondary transition-colors aria-[invalid=true]:border-error';

export default function NuevaContrasenaPage() {
  const [estado, setEstado] = useState<Estado>(SUPABASE_ACTIVO ? 'comprobando' : 'sin-enlace');
  const [password, setPassword] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [errorCampo, setErrorCampo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!SUPABASE_ACTIVO) return;
    // INITIAL_SESSION llega cuando el cliente ya canjeó (o no) el código del enlace
    const { data } = supabaseNavegador().auth.onAuthStateChange((evento, sesion) => {
      if (evento === 'PASSWORD_RECOVERY' || (sesion && evento === 'SIGNED_IN')) setEstado('listo');
      if (evento === 'INITIAL_SESSION') setEstado((actual) => (actual !== 'comprobando' ? actual : sesion ? 'listo' : 'sin-enlace'));
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    const invalido = validarPassword(password) ?? (password === confirmacion ? null : 'Las contraseñas no coinciden.');
    setErrorCampo(invalido);
    if (invalido) return;
    setError(null);
    setGuardando(true);
    const { error: fallo } = await supabaseNavegador().auth.updateUser({ password });
    setGuardando(false);
    if (fallo) setError(errorDeSupabase(fallo).message);
    else setEstado('guardada');
  }

  return (
    <div className="bg-background font-body text-on-surface antialiased">
      <main className="w-full min-h-screen bg-background flex flex-col justify-center items-center px-6 py-12">
        <div className="w-full max-w-md bg-surface-container-lowest rounded-xl p-8 sm:p-10 shadow-xs">
          <div className="flex flex-col items-center text-center mb-8">
            <BrandLogo size="lg" />
            <h1 className="font-headline text-2xl sm:text-3xl text-primary font-bold tracking-tight mt-4">Nueva contraseña</h1>
          </div>

          {estado === 'comprobando' && <p className="text-center text-sm text-on-surface-variant">Comprobando el enlace…</p>}

          {estado === 'sin-enlace' && (
            <div role="status" className="text-center space-y-4">
              <p className="text-sm text-on-surface-variant">
                El enlace no es válido o ya caducó. Pide uno nuevo desde el mismo navegador donde lo vas a abrir.
              </p>
              <Link href="/recuperar-contrasena" className="inline-block text-sm font-semibold text-secondary hover:text-primary">
                Pedir otro enlace
              </Link>
            </div>
          )}

          {estado === 'guardada' && (
            <div role="status" className="text-center space-y-4">
              <p className="text-sm text-on-surface-variant">Tu contraseña está guardada y ya tienes la sesión iniciada.</p>
              {/* Recarga completa para que toda la app lea la sesión nueva */}
              <a href="/" className="inline-block text-sm font-semibold text-secondary hover:text-primary">
                Ir a la tienda
              </a>
            </div>
          )}

          {estado === 'listo' && (
            <form noValidate onSubmit={guardar} className="flex flex-col gap-6">
              <div>
                <label className="block text-xs text-on-surface-variant mb-2 uppercase tracking-[0.1em] font-medium" htmlFor="nueva">
                  Nueva contraseña
                </label>
                <input
                  id="nueva"
                  type="password"
                  autoComplete="new-password"
                  className={inputClass}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={Boolean(errorCampo)}
                />
              </div>
              <div>
                <label className="block text-xs text-on-surface-variant mb-2 uppercase tracking-[0.1em] font-medium" htmlFor="repetir">
                  Repite la contraseña
                </label>
                <input
                  id="repetir"
                  type="password"
                  autoComplete="new-password"
                  className={inputClass}
                  value={confirmacion}
                  onChange={(e) => setConfirmacion(e.target.value)}
                  aria-invalid={Boolean(errorCampo)}
                />
                {errorCampo && <p className="mt-1.5 text-xs text-error">{errorCampo}</p>}
              </div>
              <AvisoError mensaje={error} />
              <button
                type="submit"
                disabled={guardando}
                className="w-full bg-primary text-on-primary font-headline font-bold text-lg py-4 rounded-lg hover:bg-primary-container transition-colors disabled:opacity-60"
              >
                {guardando ? 'Guardando…' : 'Guardar contraseña'}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
