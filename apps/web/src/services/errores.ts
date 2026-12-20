// Error de negocio de los servicios: el mensaje ya está en español y se puede mostrar al usuario.
export class ServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ServiceError';
  }
}

/** La cuenta se creó pero falta confirmar el correo: no es un fallo, la UI lo muestra como aviso */
export class ConfirmacionPendiente extends ServiceError {
  constructor(readonly email: string) {
    super(`Te enviamos un correo a ${email}. Ábrelo para confirmar tu cuenta y después inicia sesión.`);
    this.name = 'ConfirmacionPendiente';
  }
}

/** Mensaje para la UI a partir de cualquier error capturado */
export function mensajeDeError(error: unknown): string {
  if (error instanceof ServiceError) return error.message;
  return 'Ocurrió un error inesperado. Inténtalo de nuevo.';
}
