// Correos con Resend. Sin clave configurada, no se envía nada (útil en local).
import type { FastifyBaseLogger } from 'fastify';
import { Resend } from 'resend';

export interface Correo {
  enviar(para: string, asunto: string, texto: string): Promise<void>;
}

export function crearCorreo(apiKey: string | undefined, remitente: string | undefined, log: FastifyBaseLogger): Correo {
  if (!apiKey || !remitente) {
    return {
      async enviar(_para, asunto) {
        log.info({ asunto }, 'Correo no enviado: Resend no está configurado');
      },
    };
  }

  const resend = new Resend(apiKey);
  return {
    async enviar(para, asunto, texto) {
      const { error } = await resend.emails.send({ from: remitente, to: para, subject: asunto, text: texto });
      // Un correo que falla no debe tumbar la operación: se registra y se sigue.
      if (error) log.error({ error, asunto }, 'Resend no pudo enviar el correo');
    },
  };
}
