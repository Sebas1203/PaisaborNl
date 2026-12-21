-- Flujo simple de los pedidos de la tienda: confirmado -> en preparación -> entregado (o recogido)
begin;
select plan(7);

create function pg_temp.nuevo(p_entrega public.tipo_entrega) returns bigint language sql as $$
  select id_pedido from public.crear_pedido(
    '[{"tipo": "menu", "slug": "bandeja-paisa", "cantidad": 1}]', p_entrega, null,
    'Cliente Prueba', '+31 6 12345678', 'cliente@example.com',
    case when p_entrega = 'domicilio' then 'Calle de prueba 1' end,
    case when p_entrega = 'domicilio' then '1012 AB' end,
    case when p_entrega = 'domicilio' then 'Ámsterdam' end,
    current_date + 2, '13:30', null)
$$;
create function pg_temp.pasar(p_id bigint, p_estado text) returns void language sql as $$
  update public.pedido
     set id_estado_pedido = (select id_estado_pedido from public.estado_pedido where codigo = p_estado)
   where id_pedido = p_id
$$;
create function pg_temp.estado(p_id bigint) returns text language sql as $$
  select e.codigo from public.pedido p join public.estado_pedido e using (id_estado_pedido) where p.id_pedido = p_id
$$;
create temp table p as select pg_temp.nuevo('domicilio') as dom, pg_temp.nuevo('recoger') as rec, pg_temp.nuevo('recoger') as otro;
select pg_temp.pasar((select dom from p), 'confirmado');
select pg_temp.pasar((select rec from p), 'confirmado');
select pg_temp.pasar((select otro from p), 'confirmado');

-- A domicilio: en preparación -> entregado, y el domicilio queda entregado
select lives_ok($$ select pg_temp.pasar((select dom from p), 'en_preparacion'); select pg_temp.pasar((select dom from p), 'entregado') $$,
  'a domicilio: en preparación pasa directamente a entregado');
select is(
  (select ee.codigo from public.domicilio d join public.estado_entrega ee using (id_estado_entrega) where d.id_pedido = (select dom from p)),
  'entregado', 'el domicilio queda marcado como entregado');

-- Para recoger: en preparación -> entregado (recogido)
select lives_ok($$ select pg_temp.pasar((select rec from p), 'en_preparacion'); select pg_temp.pasar((select rec from p), 'entregado') $$,
  'para recoger: en preparación pasa directamente a entregado');
select is(pg_temp.estado((select rec from p)), 'entregado', 'el pedido para recoger queda entregado');

-- Lo que sigue prohibido
select throws_ok($$ select pg_temp.pasar((select otro from p), 'entregado') $$, 'P0001',
  'Cambio de estado no permitido: confirmado -> entregado (pedido para recoger)',
  'un pedido de la tienda confirmado no se salta la preparación');
select throws_ok($$ select pg_temp.pasar((select dom from p), 'en_preparacion') $$, 'P0001',
  'Cambio de estado no permitido: entregado -> en_preparacion (pedido para domicilio)',
  'un pedido entregado no vuelve atrás');

-- El flujo antiguo sigue funcionando: en preparación -> listo
select lives_ok($$ select pg_temp.pasar((select otro from p), 'en_preparacion'); select pg_temp.pasar((select otro from p), 'listo') $$,
  'en preparación -> listo sigue permitido');

select * from finish();
rollback;
