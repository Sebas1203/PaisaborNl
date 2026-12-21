// Llamadas del navegador a la API propia (apps/api). Si hay sesión de Supabase, envía su token para
// que la API sepa quién es; los errores de la API ya vienen en español y se muestran tal cual.
import { API_URL } from '@/config/api';
import { supabaseNavegador } from '@/lib/supabase/navegador';
import { ServiceError } from '../errores';

/** Error de la API con su código HTTP (p. ej. 404 para «no encontrado») */
export class ErrorApi extends ServiceError {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ErrorApi';
  }
}

// Content-Type solo cuando hay cuerpo: la API rechaza un JSON vacío (p. ej. POST /pedidos/:id/cancelar)
async function cabeceras(conCuerpo: boolean): Promise<Record<string, string>> {
  const base: Record<string, string> = conCuerpo ? { 'Content-Type': 'application/json' } : {};
  const { data } = await supabaseNavegador().auth.getSession();
  return data.session ? { ...base, Authorization: `Bearer ${data.session.access_token}` } : base;
}

export async function llamarApi<T>(ruta: string, opciones: { method?: string; body?: unknown } = {}): Promise<T> {
  let respuesta: Response;
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      method: opciones.method ?? 'GET',
      headers: await cabeceras(opciones.body !== undefined),
      body: opciones.body === undefined ? undefined : JSON.stringify(opciones.body),
    });
  } catch {
    throw new ServiceError('No pudimos conectar con la tienda. Revisa tu conexión e inténtalo de nuevo.');
  }

  const datos = await respuesta.json().catch(() => null);
  if (respuesta.ok) return datos as T;
  if (respuesta.status === 429) throw new ErrorApi('Has enviado varias solicitudes seguidas. Espera un minuto y vuelve a intentarlo.', 429);
  const mensaje = typeof datos?.error === 'string' && respuesta.status < 500 ? datos.error : null;
  throw new ErrorApi(mensaje ?? 'La tienda no pudo procesar la solicitud. Inténtalo de nuevo en unos minutos.', respuesta.status);
}
