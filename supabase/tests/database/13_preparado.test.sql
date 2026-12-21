-- Paso «preparado» de los pedidos de la tienda: en preparación -> listo -> entregado (o recogido)
begin;
select plan(5);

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
create temp table p as select pg_temp.nuevo('domicilio') as dom, pg_temp.nuevo('recoger') as rec;
select pg_temp.pasar((select dom from p), 'confirmado');
select pg_temp.pasar((select rec from p), 'confirmado');

-- A domicilio: en preparación -> preparado -> entregado, sin pasar por «enviado»
select lives_ok($$ select pg_temp.pasar((select dom from p), 'en_preparacion'); select pg_temp.pasar((select dom from p), 'listo') $$,
  'a domicilio: en preparación pasa a preparado');
select lives_ok($$ select pg_temp.pasar((select dom from p), 'entregado') $$,
  'a domicilio: preparado pasa directamente a entregado');
select is(
  (select ee.codigo from public.domicilio d join public.estado_entrega ee using (id_estado_entrega) where d.id_pedido = (select dom from p)),
  'entregado', 'el domicilio queda marcado como entregado');

-- Para recoger: en preparación -> preparado -> recogido
select lives_ok($$ select pg_temp.pasar((select rec from p), 'en_preparacion'); select pg_temp.pasar((select rec from p), 'listo'); select pg_temp.pasar((select rec from p), 'entregado') $$,
  'para recoger: en preparación -> preparado -> recogido');

-- Un pedido preparado no vuelve a «en preparación»
select throws_ok($$ select pg_temp.pasar((select rec from p), 'en_preparacion') $$, 'P0001',
  'Cambio de estado no permitido: entregado -> en_preparacion (pedido para recoger)',
  'un pedido recogido no vuelve atrás');

select * from finish();
rollback;
