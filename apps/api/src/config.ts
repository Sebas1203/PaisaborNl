// Lee y valida las variables de entorno al arrancar. Si falta algo, la API no arranca y dice qué.
import { z } from 'zod';

const listaSeparadaPorComas = z
  .string()
  .default('')
  .transform((texto) => texto.split(',').map((origen) => origen.trim()).filter(Boolean));

const EsquemaConfig = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  HOST: z.string().default('0.0.0.0'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  CORS_ORIGINS: listaSeparadaPorComas,
  WEB_URL: z.url(),
  API_URL: z.url(),
  DATABASE_URL: z.string().startsWith('postgres'),
  SUPABASE_URL: z.url(),
  SUPABASE_ANON_KEY: z.string().min(20),
  // Mollie: acepta la clave de pruebas (test_...) o la de producción (live_...).
  MOLLIE_API_KEY: z.string().regex(/^(test|live)_/, 'La clave de Mollie debe empezar por test_ o live_'),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
  // Buzón del negocio que recibe los avisos (reservas nuevas). Vacío = no se avisa.
  EMAIL_AVISOS: z.preprocess((v) => (v === '' ? undefined : v), z.email().optional()),
});

export type Config = z.infer<typeof EsquemaConfig>;

export function leerConfig(entorno: NodeJS.ProcessEnv = process.env): Config {
  const resultado = EsquemaConfig.safeParse(entorno);
  if (!resultado.success) {
    const detalle = resultado.error.issues
      .map((problema) => `  - ${problema.path.join('.')}: ${problema.message}`)
      .join('\n');
    throw new Error(`Variables de entorno no válidas:\n${detalle}`);
  }
  return resultado.data;
}
