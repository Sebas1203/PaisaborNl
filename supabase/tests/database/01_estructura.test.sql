-- Estructura y seguridad del esquema public.
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

select tables_are('public', array[
  'categoria_producto', 'configuracion', 'contador', 'detalle_pedido', 'domicilio', 'estado_entrega',
  'estado_pago', 'estado_pedido', 'info_usuario', 'menu', 'menu_ingrediente', 'metodo_pago',
  'movimiento_inventario', 'pago', 'pedido', 'pedido_historial', 'producto', 'rol', 'sede',
  'tipo_movimiento', 'usuario'
], 'public tiene las 21 tablas del modelo');

select is_empty($$
  select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
$$, 'todas las tablas de public tienen RLS activado');

select is((select count(*)::int from pg_policies where schemaname = 'public'), 29, 'hay 29 políticas RLS');

select is((select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public'), 21, 'hay 21 funciones en public');

select is_empty($$
  select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%')
$$, 'todas las funciones de public tienen search_path fijo');

select triggers_are('public', 'pedido', array['pedido_1_validar', 'pedido_2_estado', 'pedido_updated_at'],
  'pedido tiene sus triggers de validación, estado y fecha');
select triggers_are('public', 'producto', array['producto_1_estado', 'producto_2_movimiento', 'producto_updated_at'],
  'producto tiene sus triggers de estado por stock, movimientos y fecha');
select is((select count(*)::int from pg_trigger where tgrelid = 'auth.users'::regclass and tgname = 'on_auth_user_created'),
  1, 'auth.users tiene el trigger on_auth_user_created');

select * from finish();
rollback;
