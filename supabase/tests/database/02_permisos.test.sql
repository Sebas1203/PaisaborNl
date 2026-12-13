-- Permisos por rol: la interfaz no llama funciones; solo apps/api (service_role).
begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

select is((select array_agg(p.proname::text collate "C" order by p.proname::text collate "C") from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute')),
  array['es_admin', 'mi_info_usuario_id'] collate "C", 'anon solo ejecuta es_admin y mi_info_usuario_id');

select is((select array_agg(p.proname::text collate "C" order by p.proname::text collate "C") from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')),
  array['es_admin', 'mi_info_usuario_id'] collate "C", 'authenticated solo ejecuta es_admin y mi_info_usuario_id');

select is_empty($$
  select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and not has_function_privilege('service_role', p.oid, 'execute')
$$, 'service_role (apps/api) ejecuta todas las funciones de public');

select is_empty($$
  select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname not in ('es_admin', 'mi_info_usuario_id')
    and has_function_privilege('public', p.oid, 'execute')
$$, 'PUBLIC no ejecuta ninguna otra función');

select is((select array_agg(distinct table_name::text collate "C" order by table_name::text collate "C") from information_schema.role_table_grants
  where table_schema = 'public' and grantee = 'anon'),
  array['categoria_producto', 'configuracion', 'estado_entrega', 'estado_pago', 'estado_pedido',
        'menu', 'metodo_pago', 'producto', 'rol', 'sede', 'tipo_movimiento'] collate "C",
  'anon solo tiene permiso en las 11 tablas de catálogo y referencia');

select is_empty($$
  select 1 from information_schema.role_table_grants
  where table_schema = 'public' and grantee = 'anon' and privilege_type <> 'SELECT'
$$, 'anon solo puede leer (SELECT)');

select is_empty($$
  select 1 from pg_default_acl d join pg_namespace n on n.oid = d.defaclnamespace
  where n.nspname = 'public' and d.defaclobjtype = 'f'
    and pg_get_userbyid(d.defaclrole) = 'postgres'
    and (array_to_string(d.defaclacl, ',') like '%anon=%' or array_to_string(d.defaclacl, ',') like '%authenticated=%')
$$, 'las funciones nuevas de public no nacen ejecutables por anon ni authenticated');

set local role anon;
select throws_ok($$ select public.obtener_pedido_publico('PB-0000-0000', 'nadie@example.com') $$,
  '42501', null, 'anon no puede llamar a obtener_pedido_publico');
select throws_ok($$ select * from public.pedido $$, '42501', null, 'anon no puede leer la tabla pedido');
reset role;

set local role authenticated;
select throws_ok($$ select public.cancelar_pedido(1) $$, '42501', null, 'authenticated no puede llamar a cancelar_pedido');
reset role;

select * from finish();
rollback;
