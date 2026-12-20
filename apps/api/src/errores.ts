// Errores: uno propio para respuestas HTTP y el manejador que traduce todo a JSON.
import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { ClientError as ErrorDeMollie } from 'mollie-api-typescript/models/errors';
import pg from 'pg';
import { ZodError } from 'zod';

export class ErrorHttp extends Error {
  constructor(
    readonly statusCode: number,
    message: string,
  ) {
    super(message);
  }
}

// Códigos de Postgres que llegan desde las funciones SQL:
//   P0001 -> "raise exception" de nuestras reglas (el mensaje ya está pensado para el cliente)
//   22xxx -> dato con formato no válido; 23xxx -> restricción (check, unique...); 42501 -> sin permiso
export function manejarError(error: FastifyError | Error, request: FastifyRequest, reply: FastifyReply) {
  if (error instanceof ErrorHttp) {
    return reply.code(error.statusCode).send({ error: error.message });
  }
  if (error instanceof ZodError) {
    const detalles = error.issues.map((problema) => ({ campo: problema.path.join('.'), mensaje: problema.message }));
    return reply.code(400).send({ error: 'Datos no válidos', detalles });
  }
  if (error instanceof pg.DatabaseError) {
    if (error.code === 'P0001') return reply.code(400).send({ error: error.message });
    if (error.code?.startsWith('22')) return reply.code(400).send({ error: 'Algún dato tiene un formato no válido' });
    if (error.code?.startsWith('23')) return reply.code(400).send({ error: 'Los datos no cumplen las reglas de la tienda' });
    if (error.code === '42501') return reply.code(403).send({ error: 'No tienes permiso para esta acción' });
  }
  // Mollie respondió con error: el detalle va al log, nunca al cliente (502 = falló un servicio externo)
  if (error instanceof ErrorDeMollie) {
    request.log.error({ status: error.statusCode, body: error.body }, 'Error de Mollie');
    return reply.code(502).send({ error: 'El servicio de pagos no respondió; inténtalo de nuevo' });
  }
  // Errores de Fastify y sus plugins (JSON mal formado, demasiadas peticiones...) traen su statusCode
  const status = 'statusCode' in error && typeof error.statusCode === 'number' ? error.statusCode : 500;
  if (status < 500) {
    return reply.code(status).send({ error: error.message });
  }
  request.log.error(error);
  return reply.code(500).send({ error: 'Error interno; inténtalo de nuevo más tarde' });
}
