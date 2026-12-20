// Sesiones: el navegador envía el access token de Supabase Auth en "Authorization: Bearer ...".
import { createClient } from '@supabase/supabase-js';
import type { FastifyRequest } from 'fastify';
import type pg from 'pg';
import { enTransaccion } from './db.js';
import { ErrorHttp } from './errores.js';

export interface Usuario {
  id: string;
  email: string | null;
}

// request.usuario existe en todas las peticiones (null si no hay sesión válida)
declare module 'fastify' {
  interface FastifyRequest {
    usuario: Usuario | null;
  }
}

/** Devuelve una función que lee la sesión de la petición preguntándole a Supabase Auth. */
export function crearLectorDeSesion(supabaseUrl: string, anonKey: string) {
  const supabase = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  return async function leerSesion(request: FastifyRequest): Promise<Usuario | null> {
    const cabecera = request.headers.authorization;
    if (!cabecera?.startsWith('Bearer ')) return null;
    const { data, error } = await supabase.auth.getUser(cabecera.slice('Bearer '.length));
    if (error || !data.user) return null;
    return { id: data.user.id, email: data.user.email ?? null };
  };
}

export function exigirUsuario(request: FastifyRequest): Usuario {
  if (!request.usuario) throw new ErrorHttp(401, 'Inicia sesión para continuar');
  return request.usuario;
}

/** La regla "quién es administradora" vive en la base (es_admin()); aquí solo se pregunta. */
export async function exigirAdmin(db: pg.Pool, request: FastifyRequest): Promise<Usuario> {
  const usuario = exigirUsuario(request);
  const esAdmin = await enTransaccion(db, usuario.id, async (c) => {
    const { rows } = await c.query<{ es_admin: boolean }>('select public.es_admin() as es_admin');
    return rows[0]?.es_admin === true;
  });
  if (!esAdmin) throw new ErrorHttp(403, 'Solo la administradora puede hacer esto');
  return usuario;
}
