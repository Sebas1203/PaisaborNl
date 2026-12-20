// Autenticación real con Supabase Auth. Cumple el mismo contrato (AuthService) que el mock, así que
// las pantallas no cambian. El rol de administradora lo decide la base con es_admin(), nunca el
// navegador; los datos personales salen de info_usuario (las políticas RLS solo dejan ver los propios).
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { supabaseNavegador } from '@/lib/supabase/navegador';
import { validarEmail, validarNombre, validarPassword, validarTelefono, type AuthService } from '../auth';
import { ConfirmacionPendiente, ServiceError } from '../errores';
import type { Usuario } from '../tipos';

// Códigos de error de Supabase Auth -> mensaje para la persona que usa la tienda
const MENSAJES: Record<string, string> = {
  invalid_credentials: 'Correo o contraseña incorrectos.',
  email_not_confirmed: 'Confirma tu correo antes de entrar: revisa tu bandeja de entrada.',
  user_already_exists: 'Ya existe una cuenta con ese correo.',
  email_exists: 'Ya existe una cuenta con ese correo.',
  weak_password: 'Esa contraseña es demasiado débil. Usa una más larga o menos común.',
  same_password: 'La nueva contraseña debe ser distinta de la anterior.',
  over_request_rate_limit: 'Demasiados intentos seguidos. Espera unos minutos y vuelve a probar.',
  over_email_send_rate_limit: 'Ahora mismo no podemos enviar más correos. Inténtalo dentro de un rato.',
  email_address_not_authorized: 'Ahora mismo no podemos enviar correos a esa dirección. Escríbenos y te ayudamos.',
};

export function errorDeSupabase(error: { code?: string } | null): ServiceError {
  return new ServiceError((error?.code && MENSAJES[error.code]) || 'No pudimos completar la operación. Inténtalo de nuevo.');
}

const lanzarSi = (error: string | null) => {
  if (error) throw new ServiceError(error);
};

interface InfoUsuario {
  nombre: string;
  apellido: string;
  telefono: string | null;
}

async function cargarUsuario(supabase: SupabaseClient, user: User): Promise<Usuario> {
  const [admin, perfil] = await Promise.all([
    supabase.rpc('es_admin'),
    supabase.from('info_usuario').select('nombre, apellido, telefono').eq('id_usuario', user.id).maybeSingle<InfoUsuario>(),
  ]);
  if (admin.error || perfil.error) throw new ServiceError('No pudimos cargar tu cuenta. Recarga la página.');

  const nombre = [perfil.data?.nombre, perfil.data?.apellido].map((parte) => parte?.trim()).filter(Boolean).join(' ');
  const direccion = user.user_metadata?.direccion;
  return {
    id: user.id,
    nombre: nombre || (user.email ?? '').split('@')[0] || '',
    email: user.email ?? '',
    telefono: perfil.data?.telefono ?? undefined,
    direccion: typeof direccion === 'string' && direccion ? direccion : undefined,
    rol: admin.data === true ? 'admin' : 'cliente',
  };
}

async function usuarioActual(supabase: SupabaseClient): Promise<User | null> {
  const { data } = await supabase.auth.getUser();
  return data.user;
}

export const supabaseAuthService: AuthService = {
  async signIn(email, password) {
    lanzarSi(validarEmail(email));
    lanzarSi(validarPassword(password));
    const supabase = supabaseNavegador();
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error || !data.user) throw errorDeSupabase(error);
    return cargarUsuario(supabase, data.user);
  },

  async signUp({ nombre, email, telefono, password }) {
    lanzarSi(validarNombre(nombre));
    lanzarSi(validarEmail(email));
    lanzarSi(validarTelefono(telefono));
    lanzarSi(validarPassword(password));
    const supabase = supabaseNavegador();
    const correo = email.trim().toLowerCase();
    // handle_new_user (en la base) copia nombre, apellido y teléfono de estos metadatos a info_usuario
    const { data, error } = await supabase.auth.signUp({
      email: correo,
      password,
      options: {
        data: { nombre: nombre.trim(), apellido: '', telefono: telefono?.trim() || '' },
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });
    if (error || !data.user) throw errorDeSupabase(error);
    // Con "Confirm email" activado no hay sesión hasta que la persona abre el enlace del correo
    if (!data.session) throw new ConfirmacionPendiente(correo);
    return cargarUsuario(supabase, data.user);
  },

  async signOut() {
    const { error } = await supabaseNavegador().auth.signOut({ scope: 'local' });
    if (error) throw errorDeSupabase(error);
  },

  async resetPassword(email) {
    lanzarSi(validarEmail(email));
    // No se revela si el correo existe: la respuesta es la misma en todos los casos
    await supabaseNavegador().auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/nueva-contrasena`,
    });
  },

  async getSession() {
    const supabase = supabaseNavegador();
    const user = await usuarioActual(supabase);
    return user ? cargarUsuario(supabase, user) : null;
  },

  async updateProfile(id, cambios) {
    if (cambios.nombre !== undefined) lanzarSi(validarNombre(cambios.nombre));
    lanzarSi(validarTelefono(cambios.telefono));
    const supabase = supabaseNavegador();

    const datos: Partial<InfoUsuario> = {};
    if (cambios.nombre !== undefined) Object.assign(datos, { nombre: cambios.nombre.trim(), apellido: '' });
    if (cambios.telefono !== undefined) datos.telefono = cambios.telefono.trim() || null;
    if (Object.keys(datos).length > 0) {
      const { error } = await supabase.from('info_usuario').update(datos).eq('id_usuario', id);
      if (error) throw new ServiceError('No pudimos guardar tus datos. Inténtalo de nuevo.');
    }
    // La dirección por defecto no tiene columna propia: se guarda en los metadatos de la cuenta
    if (cambios.direccion !== undefined) {
      const { error } = await supabase.auth.updateUser({ data: { direccion: cambios.direccion.trim() || null } });
      if (error) throw errorDeSupabase(error);
    }

    const user = await usuarioActual(supabase);
    if (!user) throw new ServiceError('Tu sesión ha caducado. Vuelve a iniciar sesión.');
    return cargarUsuario(supabase, user);
  },
};
