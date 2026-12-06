-- Fija el search_path de las 6 funciones que avisó el linter de Supabase
-- (function_search_path_mutable). Sin un search_path fijo, quien ejecuta la función podría cambiar
-- qué objetos resuelven sus nombres sin esquema.
--
-- Se fija en "public", el mismo valor que ya usan las funciones SECURITY DEFINER del esquema, para
-- que sus cuerpos (que usan nombres sin esquema) se comporten exactamente igual que hoy. pg_catalog
-- se busca siempre primero de forma implícita.

alter function public.codigo_estado_pedido(smallint) set search_path = public;
alter function public.normalizar_items(jsonb) set search_path = public;
alter function public.producto_estado_por_stock() set search_path = public;
alter function public.proteger_usuario() set search_path = public;
alter function public.set_updated_at() set search_path = public;
alter function public.validar_pedido_update() set search_path = public;
