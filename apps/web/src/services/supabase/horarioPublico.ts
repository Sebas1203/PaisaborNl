// Horario para las páginas de la tienda, leído en el servidor (solo componentes de servidor).
// Sin Supabase configurado, o si la base no responde, se usa el horario por defecto.
import { createClient } from '@supabase/supabase-js';
import { connection } from 'next/server';
import { cache } from 'react';
import { HORARIO_POR_DEFECTO, leerHorario, type Horario } from '@/config/horario';
import { SUPABASE_ACTIVO, SUPABASE_ANON_KEY, SUPABASE_URL } from '@/config/supabase';

async function leer(): Promise<Horario> {
  if (!SUPABASE_ACTIVO) return HORARIO_POR_DEFECTO;
  // En cada visita, no en el build: un cambio del panel se ve en la siguiente visita
  await connection();
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (url, init) => fetch(url, { ...init, cache: 'no-store' }) },
  });
  const { data, error } = await supabase.from('configuracion').select('valor').eq('clave', 'horario').maybeSingle();
  if (error) console.error('No se pudo leer el horario de Supabase; se muestra el horario por defecto.', error);
  return leerHorario(data?.valor) ?? HORARIO_POR_DEFECTO;
}

/** Horario de la petición en curso (una sola lectura aunque lo pidan el layout y la página) */
export const obtenerHorario = cache(leer);
