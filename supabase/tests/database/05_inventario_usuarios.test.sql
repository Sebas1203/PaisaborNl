-- Inventario (ajustes, descuento al confirmar, agotado), usuarios y configuración.
begin;
create extension if not exists pgtap with schema extensions;
select plan(21);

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
select pg_temp.usuario('00000000-0000-0000-0000-0000000000a1', 'admin@example.com', true);

-- ── Ajustes de stock (administradora) ───────────────────────────────────────
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
select throws_like($$ select public.admin_ajustar_stock(7, 5, 'compra') $$, '%no tiene control de stock%',
  'un producto sin control de stock no se puede ajustar');
update public.producto set stock = 10 where id_producto = 7;   -- empanada de carne
select is((select count(*)::int from public.movimiento_inventario where id_producto = 7 and id_tipo_movimiento = 3), 1,
  'activar el stock registra un movimiento de ajuste');
select is((select stock from public.admin_ajustar_stock(7, 5, 'compra', 'Proveedor de prueba')), 15.000,
  'una compra de 5 sube el stock de 10 a 15');
select ok(exists (select 1 from public.movimiento_inventario where id_producto = 7 and id_tipo_movimiento = 1
  and cantidad = 5 and id_usuario = '00000000-0000-0000-0000-0000000000a1' and nota = 'Proveedor de prueba'),
  'la compra queda registrada con su usuario y su nota');
select throws_like($$ select public.admin_ajustar_stock(7, 1, 'regalo') $$, 'Tipo de movimiento no válido%',
  'un tipo de movimiento inválido se rechaza');
select throws_ok($$ select public.admin_ajustar_stock(7, 0, 'ajuste') $$, 'P0001', 'El ajuste no puede ser 0',
  'un ajuste de 0 se rechaza');
select throws_ok($$ select public.admin_ajustar_stock(7, -100, 'merma') $$, 'P0001', 'El stock no puede quedar negativo',
  'el stock no puede quedar negativo');

select pg_temp.como('00000000-0000-0000-0000-0000000000c1');
select throws_ok($$ select public.admin_ajustar_stock(7, 1, 'compra') $$, 'P0001',
  'Solo la administradora puede ajustar el stock', 'un cliente no puede ajustar el stock');

-- ── El stock se descuenta al confirmar el pedido ────────────────────────────
select throws_like($$ select public.crear_pedido('[{"tipo": "producto", "slug": "empanada-de-carne", "cantidad": 20}]', 'recoger') $$,
  'No hay suficiente stock%', 'no se puede pedir más de lo que hay en stock');
create temp table p1 as select * from public.crear_pedido('[{"tipo": "producto", "slug": "empanada-de-carne", "cantidad": 3}]', 'recoger');
update public.pedido set id_estado_pedido = 2 where id_pedido = (select id_pedido from p1);
select is((select stock from public.producto where id_producto = 7), 12.000, 'confirmar un pedido de 3 baja el stock de 15 a 12');
select ok(exists (select 1 from public.movimiento_inventario where id_producto = 7 and id_tipo_movimiento = 2
  and id_pedido = (select id_pedido from p1) and cantidad = -3), 'la salida queda registrada con el pedido');

create temp table p2 as select * from public.crear_pedido('[{"tipo": "producto", "slug": "empanada-de-carne", "cantidad": 5}]', 'recoger');
update public.producto set stock = 2 where id_producto = 7;
select throws_like($$ update public.pedido set id_estado_pedido = 2 where id_pedido = (select id_pedido from p2) $$,
  'Stock insuficiente%', 'si al confirmar ya no hay stock, la confirmación se rechaza');
select is((select id_estado_pedido::int from public.pedido where id_pedido = (select id_pedido from p2)), 1,
  'el pedido rechazado sigue pendiente');

update public.producto set stock = 0 where id_producto = 7;
select is((select estado::text from public.producto where id_producto = 7), 'agotado', 'con stock 0 el producto pasa a agotado');
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
select is((select estado::text from public.admin_ajustar_stock(7, 3, 'compra')), 'activo', 'al reponer, el producto vuelve a activo');

-- ── Usuarios ─────────────────────────────────────────────────────────────────
select ok(exists (select 1 from public.usuario u join public.info_usuario i on i.id_usuario = u.id
  where u.id = '00000000-0000-0000-0000-0000000000c1' and u.id_rol = 1 and i.nombre = 'Prueba'
    and i.email = 'cliente.uno@example.com'), 'el alta en auth crea el usuario como cliente con sus datos');
select ok(public.es_admin(), 'es_admin() es verdadero para la administradora');
select pg_temp.como('00000000-0000-0000-0000-0000000000c1');
select ok(not public.es_admin(), 'es_admin() es falso para un cliente');
set local role authenticated;
select is_empty($$ update public.usuario set id_rol = 2 where id = '00000000-0000-0000-0000-0000000000c1' returning 1 $$,
  'un cliente no puede darse el rol de administradora');
reset role;

-- ── Configuración ────────────────────────────────────────────────────────────
select is(public.calcular_costo_envio(), 10::numeric, 'el envío a domicilio cuesta 10');
select is((select valor from public.configuracion where clave = 'catering_respuesta_horas'), 'null'::jsonb,
  'el plazo de respuesta del catering está por confirmar (null)');

select * from finish();
rollback;
