// Horario real con Supabase (navegador): fila 'horario' de la tabla configuracion. Las políticas
// RLS dejan leerla a cualquiera y cambiarla solo a las administradoras (es_admin()).
import { HORARIO_POR_DEFECTO, leerHorario, validarHorario } from '@/config/horario';
import { supabaseNavegador } from '@/lib/supabase/navegador';
import { ServiceError } from '../errores';
import type { HorarioService } from '../horario';

const CLAVE = 'horario';
const DESCRIPCION =
  'Horario del restaurante, de recogida y de atención online. dias.<dia> = null: cerrado. festivos: igual | cerrado. Se edita en /admin/horario.';

export const supabaseHorarioService: HorarioService = {
  async obtener() {
    const { data, error } = await supabaseNavegador().from('configuracion').select('valor').eq('clave', CLAVE).maybeSingle();
    if (error) throw new ServiceError('No pudimos cargar el horario.');
    return leerHorario(data?.valor) ?? structuredClone(HORARIO_POR_DEFECTO);
  },

  async guardar(horario) {
    const invalido = validarHorario(horario);
    if (invalido) throw new ServiceError(invalido);
    const { error } = await supabaseNavegador()
      .from('configuracion')
      .upsert({ clave: CLAVE, valor: horario, descripcion: DESCRIPCION }, { onConflict: 'clave' });
    if (error?.code === '42501') throw new ServiceError('No tienes permiso para cambiar el horario.');
    if (error) throw new ServiceError('No pudimos guardar el horario.');
    return horario;
  },
};
