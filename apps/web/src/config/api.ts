// URL pública de la API propia (apps/api). No es secreta. Se lee al compilar: en Coolify debe ser
// una variable de Build time. Sin ella, la web sigue con los servicios de prueba del navegador.
import { SUPABASE_ACTIVO } from './supabase';

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? '').replace(/\/+$/, '');

/** true si la web habla con la API real (necesita también Supabase para las sesiones) */
export const API_ACTIVA = Boolean(API_URL) && SUPABASE_ACTIVO;
