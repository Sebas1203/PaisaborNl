-- RLS: qué ve y qué puede cambiar cada rol (anon, cliente, administradora).
begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

-- Ayudas (solo existen dentro de esta transacción)
create function pg_temp.usuario(p_id uuid, p_email text, p_admin boolean default false) returns void
language sql as $$
  insert into auth.users (id, email, raw_user_meta_data)
  values (p_id, p_email, '{"nombre": "Prueba", "apellido": "Usuario"}');
  update public.usuario set id_rol = case when p_admin then 2 else 1 end where id = p_id;
$$;
create function pg_temp.como(p_id uuid) returns void
language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    case when p_id is null then '{"role": "anon"}'
         else json_build_object('sub', p_id, 'role', 'authenticated')::text end, true);
end $$;

select pg_temp.usuario('00000000-0000-0000-0000-0000000000c1', 'cliente.uno@example.com');
select pg_temp.usuario('00000000-0000-0000-0000-0000000000c2', 'cliente.dos@example.com');
select pg_temp.usuario('00000000-0000-0000-0000-0000000000a1', 'admin@example.com', true);

-- Un pedido por cliente, creado como lo haría apps/api con la sesión de cada cliente
select pg_temp.como('00000000-0000-0000-0000-0000000000c1');
select null from public.crear_pedido('[{"tipo": "menu", "slug": "bandeja-paisa", "cantidad": 1}]',
  'domicilio', null, null, null, null, 'Calle de prueba 1', '1012 AB', 'Ámsterdam');
select pg_temp.como('00000000-0000-0000-0000-0000000000c2');
select null from public.crear_pedido('[{"tipo": "producto", "slug": "coca-cola", "cantidad": 2}]', 'recoger');

-- ── Catálogo (anon) ──────────────────────────────────────────────────────────
select pg_temp.como(null);
set local role anon;
select is((select count(*)::int from public.producto), 21, 'anon ve los 21 productos activos y vendibles');
select is((select count(*)::int from public.menu), 51, 'anon ve los 51 platos activos de la carta');
select is((select (valor #>> '{}')::numeric from public.configuracion where clave = 'costo_envio_domicilio'), 10::numeric,
  'anon puede leer la configuración pública (envío 10)');
select throws_ok($$ insert into public.producto (slug, nombre) values ('prueba', 'Prueba') $$, '42501', null,
  'anon no puede crear productos');
reset role;

update public.producto set estado = 'inactivo' where slug = 'agua';
update public.producto set vendible = false where slug = 'agua-tapa-roja';
update public.menu set estado = 'inactivo' where slug = 'mondongo';
update public.sede set activa = false;
set local role anon;
select is((select count(*)::int from public.producto), 19, 'anon no ve productos inactivos ni no vendibles');
select is((select count(*)::int from public.menu), 50, 'anon no ve menús inactivos (ni Bowl montañero ni Fiambre, que salieron de la carta)');
select is((select count(*)::int from public.sede), 0, 'anon no ve sedes inactivas');
reset role;

select pg_temp.como('00000000-0000-0000-0000-0000000000c1');
set local role authenticated;
select is_empty($$ update public.producto set precio = 1 where slug = 'coca-cola' returning 1 $$,
  'un cliente no puede cambiar precios');
reset role;

select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
set local role authenticated;
select isnt_empty($$ update public.producto set precio = 2.75 where slug = 'coca-cola' returning 1 $$,
  'la administradora puede cambiar precios');
reset role;

-- ── Pedidos ──────────────────────────────────────────────────────────────────
select pg_temp.como('00000000-0000-0000-0000-0000000000c1');
set local role authenticated;
select is((select count(*)::int from public.pedido), 1, 'cliente 1 solo ve su pedido');
select is((select count(*)::int from public.detalle_pedido), 1, 'cliente 1 solo ve el detalle de su pedido');
select is((select count(*)::int from public.domicilio), 1, 'cliente 1 ve el domicilio de su pedido');
select is_empty($$ update public.pedido set notas = 'cambio' returning 1 $$,
  'un cliente no puede modificar su pedido directamente');
select throws_ok($$
  insert into public.pedido (codigo, tipo_entrega, nombre_contacto, email_contacto, subtotal, base, iva, total)
  values ('PB-9999-0001', 'recoger', 'X', 'x@example.com', 1, 1, 0, 1)
$$, '42501', null, 'un cliente no puede insertar pedidos directamente');
select is((select count(*)::int from public.info_usuario), 1, 'cliente 1 solo ve sus datos personales');
select isnt_empty($$ update public.info_usuario set telefono = '+31600000001'
  where id_usuario = '00000000-0000-0000-0000-0000000000c1' returning 1 $$, 'cliente 1 puede actualizar sus datos');
select is_empty($$ update public.info_usuario set telefono = '+31600000002'
  where id_usuario = '00000000-0000-0000-0000-0000000000c2' returning 1 $$, 'cliente 1 no puede tocar los datos de otro');
reset role;

select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
set local role authenticated;
select is((select count(*)::int from public.pedido), 2, 'la administradora ve todos los pedidos');
select is((select count(*)::int from public.info_usuario), 3, 'la administradora ve todos los datos de clientes');
-- Por diseño, los cambios de estado los hace apps/api: con la sesión de usuario el trigger de
-- validación no puede ejecutar codigo_estado_pedido() (EXECUTE solo para service_role).
select throws_ok($$ update public.pedido set id_estado_pedido = 2 $$, '42501', null,
  'el cambio de estado directo con sesión de usuario está bloqueado (solo apps/api)');
reset role;

select * from finish();
rollback;
