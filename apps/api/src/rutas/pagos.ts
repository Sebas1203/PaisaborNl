// Pagos con Mollie (modo de pruebas): crear el pago, webhook y comprobación al volver a la tienda.
// Un pedido se identifica por número + correo, así pagan igual los clientes con cuenta y los invitados.
import type { EstadoPago } from '@paisabor/shared';
import type { FastifyBaseLogger, FastifyInstance } from 'fastify';
import { ClientError } from 'mollie-api-typescript/models/errors';
import { z } from 'zod';
import type { Contexto } from '../app.js';
import { enTransaccion } from '../db.js';
import { ErrorHttp } from '../errores.js';
import { EsquemaConsulta } from './pedidos.js';

// Estado de Mollie -> código de la tabla estado_pago
const ESTADO_SEGUN_MOLLIE: Record<string, EstadoPago> = {
  open: 'pendiente',
  pending: 'pendiente',
  authorized: 'pendiente',
  paid: 'pagado',
  failed: 'fallido',
  expired: 'expirado',
  canceled: 'cancelado',
};
// Método de Mollie -> código de la tabla metodo_pago (los que no están quedan sin método)
const METODO_SEGUN_MOLLIE: Record<string, string> = { ideal: 'ideal', creditcard: 'tarjeta' };

interface PedidoParaPago {
  id_pedido: string;
  codigo: string;
  total: string; // numeric llega como texto exacto, p. ej. '67.50' (justo el formato que pide Mollie)
  tipo_pedido: string;
  estado: string;
}

// El correo llega ya en minúsculas (Zod) y la base lo guarda así: la comparación es exacta
async function buscarPedido(ctx: Contexto, codigo: string, email: string) {
  return enTransaccion(ctx.db, null, async (c) => {
    const { rows } = await c.query<PedidoParaPago>(
      `select p.id_pedido, p.codigo, p.total, p.tipo_pedido, e.codigo as estado
         from public.pedido p join public.estado_pedido e using (id_estado_pedido)
        where p.codigo = upper($1) and p.email_contacto = $2`,
      [codigo, email],
    );
    return rows[0];
  });
}

/**
 * Pregunta a Mollie el estado real del pago y lo guarda. Nunca se confía en lo que llega en la
 * petición: el webhook solo trae el id. Es idempotente (Mollie puede avisar varias veces).
 */
export async function sincronizarPago(ctx: Contexto, idMollie: string, log: FastifyBaseLogger) {
  let pago;
  try {
    pago = await ctx.mollie.payments.get({ paymentId: idMollie });
  } catch (error) {
    if (error instanceof ClientError && error.statusCode === 404) return null; // id desconocido
    throw error; // Mollie caído: el webhook responde 500 y Mollie lo reintenta
  }
  const estado = ESTADO_SEGUN_MOLLIE[pago.status] ?? 'pendiente';
  const metodo = pago.method ? (METODO_SEGUN_MOLLIE[pago.method] ?? null) : null;

  // 1) Guardar el estado del pago (y saber si ha cambiado)
  const cambio = await enTransaccion(ctx.db, null, async (c) => {
    const { rows } = await c.query<{ id_pedido: string; estado_anterior: string }>(
      `select pa.id_pedido, ep.codigo as estado_anterior
         from public.pago pa join public.estado_pago ep using (id_estado_pago)
        where pa.referencia_transaccion = $1
        for update of pa`,
      [idMollie],
    );
    const actual = rows[0];
    if (!actual) return null;
    if (actual.estado_anterior !== estado) {
      await c.query(
        `update public.pago set
           id_estado_pago = (select id_estado_pago from public.estado_pago where codigo = $2),
           id_metodo_pago = coalesce((select id_metodo_pago from public.metodo_pago where codigo = $3), id_metodo_pago),
           fecha_pago     = coalesce($4::timestamptz, fecha_pago)
         where referencia_transaccion = $1`,
        [idMollie, estado, metodo, pago.paidAt ?? null],
      );
    }
    return { idPedido: actual.id_pedido, cambiado: actual.estado_anterior !== estado };
  });
  if (!cambio) return null;
  if (!cambio.cambiado || estado !== 'pagado') return estado;

  // 2) Pagado: confirmar el pedido. El trigger descuenta el stock y puede fallar si ya no hay;
  //    en ese caso el dinero ya está cobrado, así que se avisa a la administradora en notas_internas.
  try {
    const confirmado = await enTransaccion(ctx.db, null, async (c) => {
      const { rows } = await c.query<{ codigo: string; email_contacto: string; nombre_contacto: string; total: string }>(
        `update public.pedido
            set id_estado_pedido = (select id_estado_pedido from public.estado_pedido where codigo = 'confirmado')
          where id_pedido = $1
            and id_estado_pedido = (select id_estado_pedido from public.estado_pedido where codigo = 'pendiente')
          returning codigo, email_contacto, nombre_contacto, total`,
        [cambio.idPedido],
      );
      return rows[0];
    });
    if (!confirmado) {
      await anotarParaAdmin(ctx, cambio.idPedido, `Pago ${idMollie} recibido, pero el pedido ya no estaba pendiente.`);
      return estado;
    }
    await ctx.correo.enviar(
      confirmado.email_contacto,
      `Pedido ${confirmado.codigo} confirmado`,
      `Hola ${confirmado.nombre_contacto}:\n\nHemos recibido tu pago de ${confirmado.total} EUR y tu pedido ` +
        `${confirmado.codigo} está confirmado. Puedes seguirlo en ${ctx.config.WEB_URL}/seguimiento\n\n¡Gracias!`,
    );
  } catch (error) {
    log.error({ err: error, idPedido: cambio.idPedido }, 'Pago recibido pero el pedido no se pudo confirmar');
    const motivo = error instanceof Error ? error.message : 'error desconocido';
    await anotarParaAdmin(ctx, cambio.idPedido, `Pago ${idMollie} recibido, pero no se pudo confirmar: ${motivo}`);
  }
  return estado;
}

async function anotarParaAdmin(ctx: Contexto, idPedido: string, nota: string) {
  await enTransaccion(ctx.db, null, (c) =>
    c.query(`update public.pedido set notas_internas = concat_ws(E'\\n', notas_internas, $2) where id_pedido = $1`, [
      idPedido,
      nota,
    ]),
  );
}

export function rutasPagos(app: FastifyInstance, ctx: Contexto) {
  // Mollie no puede llamar a localhost: en local no se envía webhookUrl y el estado se comprueba
  // al volver a la tienda (POST /pagos/estado).
  const urlApi = new URL(ctx.config.API_URL);
  const webhookUrl = ['localhost', '127.0.0.1'].includes(urlApi.hostname) ? undefined : `${ctx.config.API_URL}/webhooks/mollie`;
  const limite = { rateLimit: { max: 10, timeWindow: '1 minute' } };

  // Crear (o reutilizar) el pago de un pedido y devolver la URL de Mollie
  app.post('/pagos', { config: limite }, async (request, reply) => {
    const { codigo: numero, email } = EsquemaConsulta.parse(request.body);
    const pedido = await buscarPedido(ctx, numero, email);
    if (!pedido) throw new ErrorHttp(404, 'No encontramos un pedido con ese número y correo');
    if (pedido.tipo_pedido !== 'normal') throw new ErrorHttp(409, 'Las reservas de catering se pagan cuando la tienda confirma el presupuesto');
    if (pedido.estado !== 'pendiente') throw new ErrorHttp(409, 'Este pedido ya no está pendiente de pago');

    // Si ya hay un pago abierto, se reutiliza su enlace en lugar de crear otro
    const abierto = await enTransaccion(ctx.db, null, async (c) => {
      const { rows } = await c.query<{ checkout_url: string }>(
        `select pa.checkout_url from public.pago pa join public.estado_pago ep using (id_estado_pago)
          where pa.id_pedido = $1 and ep.codigo = 'pendiente' and pa.checkout_url is not null
          order by pa.created_at desc limit 1`,
        [pedido.id_pedido],
      );
      return rows[0];
    });
    if (abierto) return { checkout_url: abierto.checkout_url };

    const codigo = encodeURIComponent(pedido.codigo);
    const pago = await ctx.mollie.payments.create({
      paymentRequest: {
        description: `Pedido ${pedido.codigo}`,
        amount: { currency: 'EUR', value: pedido.total },
        redirectUrl: `${ctx.config.WEB_URL}/checkout/exito?pedido=${codigo}`,
        cancelUrl: `${ctx.config.WEB_URL}/checkout/error?pedido=${codigo}`,
        webhookUrl,
        metadata: { id_pedido: pedido.id_pedido, codigo: pedido.codigo },
      },
    });
    const checkoutUrl = pago.links.checkout?.href;
    if (!checkoutUrl) throw new ErrorHttp(502, 'Mollie no devolvió la página de pago');

    await enTransaccion(ctx.db, null, (c) =>
      c.query(
        'insert into public.pago (id_pedido, monto, referencia_transaccion, checkout_url) values ($1, $2, $3, $4)',
        [pedido.id_pedido, pedido.total, pago.id, checkoutUrl],
      ),
    );
    return reply.code(201).send({ checkout_url: checkoutUrl });
  });

  // Al volver de Mollie: comprobar el último pago del pedido y devolver cómo quedó
  app.post('/pagos/estado', { config: limite }, async (request) => {
    const { codigo: numero, email } = EsquemaConsulta.parse(request.body);
    const pedido = await buscarPedido(ctx, numero, email);
    if (!pedido) throw new ErrorHttp(404, 'No encontramos un pedido con ese número y correo');

    const ultimo = await enTransaccion(ctx.db, null, async (c) => {
      const { rows } = await c.query<{ referencia_transaccion: string }>(
        `select referencia_transaccion from public.pago
          where id_pedido = $1 and referencia_transaccion is not null
          order by created_at desc limit 1`,
        [pedido.id_pedido],
      );
      return rows[0];
    });
    if (!ultimo) throw new ErrorHttp(404, 'Este pedido todavía no tiene pago');

    const estadoPago = await sincronizarPago(ctx, ultimo.referencia_transaccion, request.log);
    const actualizado = await buscarPedido(ctx, numero, email);
    return { codigo: pedido.codigo, estado_pago: estadoPago, estado_pedido: actualizado?.estado };
  });

  // Webhook de Mollie: llega como formulario "id=tr_..." (por eso se registra @fastify/formbody)
  app.post('/webhooks/mollie', async (request, reply) => {
    const { id } = z.object({ id: z.string().regex(/^tr_\w+$/) }).parse(request.body);
    await sincronizarPago(ctx, id, request.log);
    return reply.code(200).send(); // también 200 si el id no es nuestro: no se da información
  });
}
