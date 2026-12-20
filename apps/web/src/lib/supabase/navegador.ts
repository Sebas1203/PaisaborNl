// Cliente de Supabase para el navegador. Guarda la sesión en cookies (no en localStorage) para que
// src/proxy.ts pueda leerla y proteger las rutas antes de pintar la página.
import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '@/config/supabase';

let cliente: SupabaseClient | null = null;

export function supabaseNavegador(): SupabaseClient {
  cliente ??= createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  return cliente;
}
