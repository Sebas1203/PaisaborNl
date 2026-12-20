// Conexión pública a Supabase. La URL y la clave anon (o publishable) no son secretas: el navegador
// las necesita y la seguridad la ponen las políticas RLS y los permisos de la base.
// Sin estas dos variables la web sigue en modo demo (cuentas guardadas solo en el navegador).

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

/** true si el login real con Supabase está configurado */
export const SUPABASE_ACTIVO = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
