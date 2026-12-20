// Modo demo: cuentas de prueba para enseñar la app sin backend. Solo se activan con
// NEXT_PUBLIC_DEMO_MODE=true y las credenciales vienen de apps/web/.env.local (ver
// .env.local.example). Son cuentas ficticias de la demo, nunca contraseñas reales.
// Con el login real de Supabase activo, el modo demo se apaga solo: esas cuentas no existen allí.
import { SUPABASE_ACTIVO } from './supabase';

export const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === 'true' && !SUPABASE_ACTIVO;

export interface CuentaDemo {
  email: string;
  password: string;
}

export const DEMO_CLIENTE: CuentaDemo = {
  email: process.env.NEXT_PUBLIC_DEMO_CLIENTE_EMAIL ?? '',
  password: process.env.NEXT_PUBLIC_DEMO_CLIENTE_PASSWORD ?? '',
};

export const DEMO_ADMIN: CuentaDemo = {
  email: process.env.NEXT_PUBLIC_DEMO_ADMIN_EMAIL ?? '',
  password: process.env.NEXT_PUBLIC_DEMO_ADMIN_PASSWORD ?? '',
};

const completa = (c: CuentaDemo) => Boolean(c.email && c.password);

/** true si el modo demo está activo y la cuenta tiene correo y contraseña configurados */
export const demoDisponible = (cuenta: CuentaDemo) => DEMO_MODE && completa(cuenta);

/** ids fijos de las cuentas demo, para asociarles pedidos semilla */
export const ID_CLIENTE_DEMO = 'u-demo-cliente';
export const ID_ADMIN_DEMO = 'u-demo-admin';
