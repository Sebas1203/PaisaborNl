// Primera barrera de rutas. En Next.js 16 "middleware.ts" pasó a llamarse "proxy.ts" (misma API).
// Con Supabase: lee (y renueva si caducó) la sesión de las cookies y pregunta a la base si es
// administradora (es_admin()). Sin Supabase: cookie de la demo. La segunda barrera es <RequireRole>,
// y la protección de los datos la ponen las políticas RLS y la API.

import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { SUPABASE_ACTIVO, SUPABASE_ANON_KEY, SUPABASE_URL } from '@/config/supabase';
import { COOKIE_SESION, leerSesionCookie } from '@/services/mock/sesion';
import type { Rol } from '@/services/tipos';

// El checkout NO está aquí: se puede comprar sin cuenta (el invitado sigue su pedido en /seguimiento)
const RUTAS_CON_SESION = ['/mis-pedidos', '/perfil'];
const RUTAS_DE_ACCESO = ['/login', '/registro'];

const dentroDe = (ruta: string, base: string) => ruta === base || ruta.startsWith(`${base}/`);

interface Sesion {
  /** Solo se pregunta a la base cuando la ruta lo necesita */
  rol: () => Promise<Rol>;
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  let respuesta = NextResponse.next({ request });
  let sesion: Sesion | null;

  if (SUPABASE_ACTIVO) {
    const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        // Si la sesión se renovó, las cookies nuevas van a la petición (para las páginas) y a la respuesta
        setAll(cookies, cabeceras) {
          cookies.forEach(({ name, value }) => request.cookies.set(name, value));
          respuesta = NextResponse.next({ request });
          cookies.forEach(({ name, value, options }) => respuesta.cookies.set(name, value, options));
          Object.entries(cabeceras ?? {}).forEach(([nombre, valor]) => respuesta.headers.set(nombre, valor));
        },
      },
    });
    const { data } = await supabase.auth.getClaims();
    sesion = data?.claims
      ? {
          rol: async () => {
            const { data: esAdmin } = await supabase.rpc('es_admin');
            return esAdmin === true ? 'admin' : 'cliente';
          },
        }
      : null;
  } else {
    const demo = leerSesionCookie(request.cookies.get(COOKIE_SESION)?.value);
    sesion = demo ? { rol: async () => demo.rol } : null;
  }

  // Las redirecciones conservan las cookies renovadas
  const ir = (destino: string) => {
    const redireccion = NextResponse.redirect(new URL(destino, request.url));
    respuesta.cookies.getAll().forEach((cookie) => redireccion.cookies.set(cookie));
    return redireccion;
  };
  const volver = encodeURIComponent(pathname + search);

  // Login del panel: la administradora con sesión va directo al resumen
  if (pathname === '/admin/login') return sesion && (await sesion.rol()) === 'admin' ? ir('/admin') : respuesta;

  // /admin/** exige rol de administradora
  if (dentroDe(pathname, '/admin')) {
    if (!sesion) return ir(`/admin/login?next=${volver}`);
    if ((await sesion.rol()) !== 'admin') return ir('/?acceso=denegado');
    return respuesta;
  }

  // Zona de cliente: cualquier sesión (cliente o administradora)
  if (RUTAS_CON_SESION.some((base) => dentroDe(pathname, base)) && !sesion) return ir(`/login?next=${volver}`);

  // Con sesión no tiene sentido volver a entrar o registrarse
  if (RUTAS_DE_ACCESO.includes(pathname) && sesion) return ir((await sesion.rol()) === 'admin' ? '/admin' : '/');

  return respuesta;
}

export const config = {
  matcher: ['/admin/:path*', '/mis-pedidos/:path*', '/perfil/:path*', '/login', '/registro'],
};
