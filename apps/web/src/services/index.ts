// Servicios activos de la app. Los componentes importan SIEMPRE desde aquí ('@/services').
// Cada servicio pasa de la demo ('./mock') a Supabase por separado. Ya son reales: la autenticación
// y el inventario (si NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY están configuradas).
import { SUPABASE_ACTIVO } from '@/config/supabase';
import * as activos from './mock';
import { supabaseAuthService } from './supabase/auth';
import { supabaseInventarioService } from './supabase/inventario';

import type { AuthService } from './auth';
import type { InventarioService } from './inventario';
import type { MenusService } from './menus';
import type { PedidosService } from './pedidos';
import type { ReservasService } from './reservas';

export const authService: AuthService = SUPABASE_ACTIVO ? supabaseAuthService : activos.authService;
export const pedidosService: PedidosService = activos.pedidosService;
export const inventarioService: InventarioService = SUPABASE_ACTIVO ? supabaseInventarioService : activos.inventarioService;
export const reservasService: ReservasService = activos.reservasService;
export const menusService: MenusService = activos.menusService;

export type { AuthService, InventarioService, MenusService, PedidosService, ReservasService };
export type * from './tipos';
export { ConfirmacionPendiente, ServiceError, mensajeDeError } from './errores';
