// Servicios activos de la app. Los componentes importan SIEMPRE desde aquí ('@/services').
// Cada servicio pasa de la demo ('./mock') a Supabase por separado. Ya son reales: la autenticación
// y el inventario (si NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY están configuradas).
import { API_ACTIVA } from '@/config/api';
import { SUPABASE_ACTIVO } from '@/config/supabase';
import { apiMisPedidosService } from './api/misPedidos';
import { apiPagosService } from './api/pagos';
import { apiPedidosService } from './api/pedidos';
import { apiPedidosAdminService } from './api/pedidosAdmin';
import { apiReservasService } from './api/reservas';
import * as activos from './mock';
import { supabaseAuthService } from './supabase/auth';
import { supabaseHorarioService } from './supabase/horario';
import { supabaseInventarioService } from './supabase/inventario';

import type { AuthService } from './auth';
import type { HorarioService } from './horario';
import type { InventarioService } from './inventario';
import type { MenusService } from './menus';
import type { PedidosAdminService, PedidosService } from './pedidos';
import type { ReservasService } from './reservas';

export const authService: AuthService = SUPABASE_ACTIVO ? supabaseAuthService : activos.authService;
// Con la API: los pedidos nuevos, la consulta sin cuenta y «Mis pedidos» van a Supabase. Asociar los
// pedidos de invitado sigue en la demo (en la base aún no existe).
export const pedidosService: PedidosService = API_ACTIVA
  ? { ...activos.pedidosService, ...apiPedidosService, ...apiMisPedidosService }
  : activos.pedidosService;
// Panel de administración: con la API, los pedidos reales de Supabase; si no, los de la demo
export const pedidosAdminService: PedidosAdminService = API_ACTIVA ? apiPedidosAdminService : activos.pedidosService;
// Pagos reales (Mollie, modo de pruebas) solo con la API; sin ella el pago es simulado (null)
export const pagosService = API_ACTIVA ? apiPagosService : null;
export const inventarioService: InventarioService = SUPABASE_ACTIVO ? supabaseInventarioService : activos.inventarioService;
// Con la API (NEXT_PUBLIC_API_URL): las solicitudes de catering se guardan en Supabase y envían correos
export const reservasService: ReservasService = API_ACTIVA ? apiReservasService : activos.reservasService;
export const menusService: MenusService = activos.menusService;
export const horarioService: HorarioService = SUPABASE_ACTIVO ? supabaseHorarioService : activos.horarioService;

export type { AuthService, HorarioService, InventarioService, MenusService, PedidosAdminService, PedidosService, ReservasService };
export type * from './tipos';
export { ConfirmacionPendiente, ServiceError, mensajeDeError } from './errores';
