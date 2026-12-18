// Conexión a Postgres (Supabase) y transacciones "en nombre de" un usuario.
import pg from 'pg';

// Las fechas sin hora (tipo date, OID 1082) se devuelven como texto 'AAAA-MM-DD' y no como Date,
// para que no cambien de día por la zona horaria del servidor.
pg.types.setTypeParser(1082, (valor) => valor);

export function crearPool(connectionString: string): pg.Pool {
  return new pg.Pool({ connectionString, max: 10 });
}

/**
 * Ejecuta `fn` dentro de una transacción con el rol service_role (el único que puede ejecutar las
 * funciones de negocio). Si se pasa `idUsuario`, la base ve la sesión de ese usuario: auth.uid(),
 * es_admin() y mi_info_usuario_id() responden igual que si llamara él mismo.
 * Todo es "local" a la transacción: al terminar, la conexión vuelve limpia al pool.
 */
export async function enTransaccion<T>(
  pool: pg.Pool,
  idUsuario: string | null,
  fn: (cliente: pg.PoolClient) => Promise<T>,
): Promise<T> {
  const cliente = await pool.connect();
  try {
    await cliente.query('begin');
    await cliente.query('set local role service_role');
    if (idUsuario) {
      await cliente.query(
        `select set_config('request.jwt.claims',
                           json_build_object('sub', $1::text, 'role', 'authenticated')::text, true)`,
        [idUsuario],
      );
    }
    const resultado = await fn(cliente);
    await cliente.query('commit');
    return resultado;
  } catch (error) {
    await cliente.query('rollback').catch(() => undefined);
    throw error;
  } finally {
    cliente.release();
  }
}
