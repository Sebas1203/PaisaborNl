-- Pedidos y catering: totales con IVA y envío, validaciones, estados, cancelación y consulta pública.
-- Las funciones se llaman como lo hará apps/api (rol con EXECUTE y la sesión del cliente en los claims).
begin;
create extension if not exists pgtap with schema extensions;
select plan(43);

create function pg_temp.usuario(p_id uuid, p_email text) returns void
language sql as $$
  insert into auth.users (id, email, raw_user_meta_data)
  values (p_id, p_email, '{"nombre": "Prueba", "apellido": "Usuario"}');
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
select pg_temp.como('00000000-0000-0000-0000-0000000000c1');

-- ── Crear pedido a domicilio: 2 bandejas paisas (27) + 3 Coca-Cola (2,50) ──────
create temp table p1 as select * from public.crear_pedido(
  '[{"tipo": "menu", "slug": "bandeja-paisa", "cantidad": 2}, {"tipo": "producto", "slug": "coca-cola", "cantidad": 3}]',
  'domicilio', null, null, null, null, 'Calle de prueba 1', '1012 AB', 'Ámsterdam');

select matches((select codigo from p1), '^PB-[0-9]{4}-0001$', 'el primer pedido del año tiene código PB-AAAA-0001');
select is((select subtotal from p1), 61.50, 'subtotal = 2 × 27 + 3 × 2,50 = 61,50');
select is((select base from p1), 56.42, 'base sin IVA = 61,50 / 1,09 redondeado = 56,42');
select is((select iva from p1), 5.08, 'IVA incluido = 61,50 − 56,42 = 5,08');
select is((select total from p1), 71.50, 'total a domicilio = subtotal + envío de 10 (sin IVA en el envío)');
select is((select costo_envio from public.domicilio where id_pedido = (select id_pedido from p1)), 10.00,
  'el domicilio guarda el costo de envío del momento');
select is((select count(*)::int from public.detalle_pedido where id_pedido = (select id_pedido from p1)), 2,
  'el pedido tiene 2 líneas de detalle');
select is((select id_estado_nuevo::int from public.pedido_historial where id_pedido = (select id_pedido from p1)), 1,
  'el historial registra la creación en estado pendiente');

-- ── Recoger en el local ─────────────────────────────────────────────────────
create temp table p2 as select * from public.crear_pedido('[{"tipo": "menu", "slug": "bandeja-paisa", "cantidad": 1}]', 'recoger');
select is((select total from p2), 27.00, 'recoger no suma envío');
select ok((select id_sede = 1 from p2) and not exists (select 1 from public.domicilio where id_pedido = (select id_pedido from p2)),
  'recoger usa la sede activa y no crea domicilio');

-- ── Validaciones ─────────────────────────────────────────────────────────────
select throws_ok($$ select public.crear_pedido('[{"tipo": "menu", "slug": "bandeja-paisa", "cantidad": 1}]', 'domicilio') $$,
  'P0001', 'Para el domicilio indica dirección, código postal y ciudad', 'domicilio sin dirección: rechazado');
select throws_ok($$ select public.crear_pedido('[]', 'recoger') $$, 'P0001', 'Debes elegir al menos un producto',
  'pedido vacío: rechazado');
select throws_ok($$ select public.crear_pedido('[{"tipo": "producto", "slug": "agua", "cantidad": 0}]', 'recoger') $$,
  'P0001', 'Cantidad no válida para "agua"', 'cantidad 0: rechazada');
select throws_ok($$ select public.crear_pedido('[{"tipo": "producto", "slug": "no-existe", "cantidad": 1}]', 'recoger') $$,
  'P0001', 'El producto "no-existe" no existe', 'producto inexistente: rechazado');
select throws_ok($$ select public.crear_pedido('[{"tipo": "bebida", "slug": "agua", "cantidad": 1}]', 'recoger') $$,
  'P0001', 'Tipo de ítem no válido: "bebida" (usa "menu" o "producto")', 'tipo de ítem inválido: rechazado');
update public.menu set estado = 'inactivo' where slug = 'mondongo';
select throws_like($$ select public.crear_pedido('[{"tipo": "menu", "slug": "mondongo", "cantidad": 1}]', 'recoger') $$,
  '%no está disponible', 'menú inactivo: rechazado');

-- ── Estados (domicilio): pendiente → confirmado → … → entregado ─────────────
select lives_ok($$ update public.pedido set id_estado_pedido = 2 where id_pedido = (select id_pedido from p1) $$,
  'pendiente → confirmado: permitido');
select throws_like($$ update public.pedido set id_estado_pedido = 6 where id_pedido = (select id_pedido from p1) $$,
  'Cambio de estado no permitido%', 'confirmado → entregado (saltando pasos): rechazado');
select lives_ok($$ do $b$ begin
  update public.pedido set id_estado_pedido = 3 where id_pedido = (select id_pedido from p1);
  update public.pedido set id_estado_pedido = 4 where id_pedido = (select id_pedido from p1);
  update public.pedido set id_estado_pedido = 5 where id_pedido = (select id_pedido from p1);
end $b$ $$, 'confirmado → en preparación → listo → enviado: permitido');
select is((select id_estado_entrega::int from public.domicilio where id_pedido = (select id_pedido from p1)), 2,
  'al enviarse, el domicilio pasa a "en camino"');
update public.pedido set id_estado_pedido = 6 where id_pedido = (select id_pedido from p1);
select is((select id_estado_entrega::int from public.domicilio where id_pedido = (select id_pedido from p1)), 3,
  'al entregarse, el domicilio pasa a "entregado"');
select is((select count(*)::int from public.pedido_historial where id_pedido = (select id_pedido from p1)), 6,
  'el historial guarda la creación y los 5 cambios de estado');

update public.pedido set id_estado_pedido = 2 where id_pedido = (select id_pedido from p2);
update public.pedido set id_estado_pedido = 3 where id_pedido = (select id_pedido from p2);
update public.pedido set id_estado_pedido = 4 where id_pedido = (select id_pedido from p2);
select throws_like($$ update public.pedido set id_estado_pedido = 5 where id_pedido = (select id_pedido from p2) $$,
  'Cambio de estado no permitido%', 'un pedido para recoger no puede pasar a "enviado"');
select throws_like($$ update public.pedido set total = 1 where id_pedido = (select id_pedido from p2) $$,
  '%no se pueden modificar', 'el total de un pedido no se puede modificar');

-- ── Cancelación ──────────────────────────────────────────────────────────────
create temp table p3 as select * from public.crear_pedido('[{"tipo": "producto", "slug": "agua", "cantidad": 1}]', 'recoger');
select pg_temp.como('00000000-0000-0000-0000-0000000000c2');
select throws_ok($$ select public.cancelar_pedido((select id_pedido from p3)) $$, 'P0001',
  'Solo puedes cancelar tus pedidos que estén pendientes', 'otro cliente no puede cancelar el pedido');
select pg_temp.como('00000000-0000-0000-0000-0000000000c1');
select is((select id_estado_pedido::int from public.cancelar_pedido((select id_pedido from p3))), 7,
  'el cliente cancela su pedido pendiente');
select throws_ok($$ select public.cancelar_pedido((select id_pedido from p3)) $$, 'P0001',
  'Solo puedes cancelar tus pedidos que estén pendientes', 'un pedido ya cancelado no se cancela otra vez');

-- ── Catering sin cuenta ──────────────────────────────────────────────────────
select pg_temp.como(null);
create temp table r1 as select * from public.crear_pedido_catering(
  '[{"tipo": "menu", "slug": "bandeja-paisa", "cantidad": 10}]', 'boda', 25, now() + interval '10 days',
  'Ámsterdam', 'Ana Ejemplo', 'Ana.Ejemplo@Example.com');
select matches((select codigo from r1), '^RES-[0-9]{4}-0001$', 'la reserva tiene código RES-AAAA-0001');
select ok((select id_info_usuario is null and tipo_pedido = 'catering' from r1), 'la reserva se crea sin cuenta (invitado)');
select ok((select total = subtotal and subtotal = 270.00 from r1), 'la reserva no suma envío: total = subtotal = 10 × 27 = 270');
select is((select email_contacto from r1), 'ana.ejemplo@example.com', 'el correo de la reserva se guarda en minúsculas');
-- La carta del 17/12/2026 no tiene precios estimados: se marca uno para probar la regla
update public.menu set precio_estimado = true where slug = 'sancocho-de-res-pecho';
select ok((select hay_precio_estimado from public.crear_pedido_catering(
  '[{"tipo": "menu", "slug": "sancocho-de-res-pecho", "cantidad": 5}]', 'cumpleanos', 5, now() + interval '5 days',
  'Ámsterdam', 'Ana Ejemplo', 'ana@example.com')), 'un plato con precio estimado marca la reserva como estimada');
select throws_ok($$ select public.crear_pedido_catering('[{"tipo": "menu", "slug": "bandeja-paisa", "cantidad": 1}]',
  'boda', 0, now() + interval '10 days', 'Ámsterdam', 'Ana', 'ana@example.com') $$, 'P0001',
  'El número de personas debe ser al menos 1', 'catering con 0 personas: rechazado');
select throws_ok($$ select public.crear_pedido_catering('[{"tipo": "menu", "slug": "bandeja-paisa", "cantidad": 1}]',
  'boda', 10, now() + interval '10 days', 'Ámsterdam', 'Ana', 'correo-malo') $$, 'P0001',
  'El correo no es válido', 'catering con correo inválido: rechazado');
select throws_ok($$ select public.crear_pedido_catering('[{"tipo": "menu", "slug": "bandeja-paisa", "cantidad": 1}]',
  'boda', 10, now(), 'Ámsterdam', 'Ana', 'ana@example.com') $$, 'P0001',
  'La fecha del evento debe ser futura', 'catering para hoy: rechazado');

-- ── Consulta pública (número + correo), como apps/api ────────────────────────
grant select on r1 to service_role;
set local role service_role;
select is((select public.obtener_pedido_publico((select codigo from r1), ' ANA.EJEMPLO@example.com ') ->> 'estado'),
  'pendiente', 'la consulta pública encuentra la reserva aunque el correo venga con mayúsculas y espacios');
select is(public.obtener_pedido_publico((select codigo from r1), 'otra@example.com'), null::jsonb,
  'con otro correo la consulta pública no devuelve nada');
reset role;

-- ── Correo en minúsculas ──────────────────────────────────────────────────────
select pg_temp.como('00000000-0000-0000-0000-0000000000c1');
create temp table p4 as select * from public.crear_pedido('[{"tipo": "producto", "slug": "agua", "cantidad": 1}]',
  'recoger', null, null, null, 'Cliente.Uno@Example.COM');
select isnt(public.obtener_pedido_publico((select codigo from p4), 'cliente.uno@example.com'), null::jsonb,
  'un pedido hecho con el correo en mayúsculas se encuentra en la consulta pública');

-- ── Compra sin cuenta (invitado) ──────────────────────────────────────────────
select pg_temp.como(null);
select lives_ok($$ create temp table p5 as select * from public.crear_pedido(
  '[{"tipo": "producto", "slug": "agua", "cantidad": 1}]', 'domicilio',
  null, 'Invitado Prueba', null, ' Invitado@Example.com ', 'Calle de prueba 2', '1013 CD', 'Ámsterdam') $$,
  'un invitado (sin cuenta) puede hacer un pedido');
select ok((select id_info_usuario is null and email_contacto = 'invitado@example.com' and total = subtotal + 10
             and codigo ~ '^PB-[0-9]{4}-' from p5)
          and (select id_usuario is null from public.pedido_historial where id_pedido = (select id_pedido from p5)),
  'el pedido del invitado queda sin cliente, con el correo en minúsculas, envío y código PB');
select throws_ok($$ select public.crear_pedido('[{"tipo": "producto", "slug": "agua", "cantidad": 1}]', 'recoger',
  null, 'Invitado Prueba') $$, 'P0001', 'Faltan el nombre o el correo de contacto', 'un invitado sin correo: rechazado');
select throws_ok($$ select public.crear_pedido('[{"tipo": "producto", "slug": "agua", "cantidad": 1}]', 'recoger',
  null, null, null, 'invitado@example.com') $$, 'P0001', 'Faltan el nombre o el correo de contacto',
  'un invitado sin nombre: rechazado');
select throws_ok($$ select public.crear_pedido('[{"tipo": "producto", "slug": "agua", "cantidad": 1}]', 'recoger',
  null, 'Invitado Prueba', null, 'correo-malo') $$, 'P0001', 'El correo no es válido', 'un correo inválido: rechazado');

select * from finish();
rollback;
