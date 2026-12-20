// Llamadas del navegador a la API propia (apps/api). Si hay sesión de Supabase, envía su token para
// que la API sepa quién es; los errores de la API ya vienen en español y se muestran tal cual.
import { API_URL } from '@/config/api';
import { supabaseNavegador } from '@/lib/supabase/navegador';
import { ServiceError } from '../errores';

async function cabeceras(): Promise<Record<string, string>> {
  const base: Record<string, string> = { 'Content-Type': 'application/json' };
  const { data } = await supabaseNavegador().auth.getSession();
  return data.session ? { ...base, Authorization: `Bearer ${data.session.access_token}` } : base;
}

export async function llamarApi<T>(ruta: string, opciones: { method?: string; body?: unknown } = {}): Promise<T> {
  let respuesta: Response;
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      method: opciones.method ?? 'GET',
      headers: await cabeceras(),
      body: opciones.body === undefined ? undefined : JSON.stringify(opciones.body),
    });
  } catch {
    throw new ServiceError('No pudimos conectar con la tienda. Revisa tu conexión e inténtalo de nuevo.');
  }

  const datos = await respuesta.json().catch(() => null);
  if (respuesta.ok) return datos as T;
  if (respuesta.status === 429) throw new ServiceError('Has enviado varias solicitudes seguidas. Espera un minuto y vuelve a intentarlo.');
  const mensaje = typeof datos?.error === 'string' && respuesta.status < 500 ? datos.error : null;
  throw new ServiceError(mensaje ?? 'La tienda no pudo procesar la solicitud. Inténtalo de nuevo en unos minutos.');
}
