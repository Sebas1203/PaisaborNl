// Construye la aplicación Fastify: plugins, sesión, manejo de errores y rutas.
import cors from '@fastify/cors';
import formbody from '@fastify/formbody';
import rateLimit from '@fastify/rate-limit';
import Fastify from 'fastify';
import { Client as Mollie } from 'mollie-api-typescript';
import type pg from 'pg';
import { crearLectorDeSesion } from './auth.js';
import type { Config } from './config.js';
import { crearCorreo, type Correo } from './correo.js';
import { crearPool } from './db.js';
import { manejarError } from './errores.js';
import { rutasAdmin } from './rutas/admin.js';
import { rutasCatering } from './rutas/catering.js';
import { rutasPagos } from './rutas/pagos.js';
import { rutasPedidos } from './rutas/pedidos.js';
import { rutasReservas } from './rutas/reservas.js';

/** Lo que necesitan las rutas: se crea una vez al arrancar. */
export interface Contexto {
  config: Config;
  db: pg.Pool;
  mollie: Mollie;
  correo: Correo;
}

export async function crearApp(config: Config) {
  // trustProxy: la API corre detrás del proxy de Coolify; así request.ip es la IP real del cliente
  const app = Fastify({ logger: { level: config.LOG_LEVEL }, trustProxy: true });

  const ctx: Contexto = {
    config,
    db: crearPool(config.DATABASE_URL),
    mollie: new Mollie({ security: { apiKey: config.MOLLIE_API_KEY } }),
    correo: crearCorreo(config.RESEND_API_KEY, config.EMAIL_FROM, app.log),
  };

  await app.register(cors, { origin: config.CORS_ORIGINS, methods: ['GET', 'POST', 'PATCH'] });
  await app.register(formbody); // el webhook de Mollie llega como formulario
  await app.register(rateLimit, { global: false }); // solo en las rutas que lo piden

  // Sesión: en cada petición, request.usuario = usuario de Supabase o null
  const leerSesion = crearLectorDeSesion(config.SUPABASE_URL, config.SUPABASE_ANON_KEY);
  app.decorateRequest('usuario', null);
  app.addHook('onRequest', async (request) => {
    request.usuario = await leerSesion(request);
  });

  app.setErrorHandler(manejarError);
  app.addHook('onClose', async () => {
    await ctx.db.end();
  });

  app.get('/health', async () => ({ status: 'ok' }));
  rutasPedidos(app, ctx);
  rutasCatering(app, ctx);
  rutasPagos(app, ctx);
  rutasAdmin(app, ctx);
  rutasReservas(app, ctx);

  return app;
}
