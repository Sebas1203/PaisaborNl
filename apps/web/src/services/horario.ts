// Horario del restaurante (recogida y atención online): interfaz + implementación mock.
// Con Supabase: tabla configuracion, clave 'horario' (lectura pública, edición solo admin).

import { HORARIO_POR_DEFECTO, validarHorario, type Horario } from '@/config/horario';
import { ServiceError } from './errores';
import { CLAVES, copia, espera, guardar, leer } from './mock/almacen';

export interface HorarioService {
  obtener(): Promise<Horario>;
  guardar(horario: Horario): Promise<Horario>;
}

// ── Implementación mock ──────────────────────────────────────────────────────

export const mockHorarioService: HorarioService = {
  async obtener() {
    await espera();
    return copia(leer<Horario>(CLAVES.horario, () => copia(HORARIO_POR_DEFECTO)));
  },

  async guardar(horario) {
    await espera();
    const error = validarHorario(horario);
    if (error) throw new ServiceError(error);
    guardar(CLAVES.horario, horario);
    return copia(horario);
  },
};
