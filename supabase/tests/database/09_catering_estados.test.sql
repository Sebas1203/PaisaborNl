-- Reservas de catering: confirmada -> realizada o cancelada, y devolución de stock al cancelar
begin;
select plan(8);

-- Receta de prueba: cada Bandeja Paisa usa 2 Pony Malta (hay 10)
update public.producto set stock = 10 where slug = 'pony-malta';
insert into public.menu_ingrediente (id_menu, id_producto, cantidad_requerida)
select m.id_menu, p.id_producto, 2 from public.menu m, public.producto p
where m.slug = 'bandeja-paisa' and p.slug = 'pony-malta';

create function pg_temp.nueva_reserva() returns bigint language sql as $$
  select id_pedido from public.crear_pedido_catering(
    '[{"tipo": "menu", "slug": "bandeja-paisa", "cantidad": 3}]', 'Boda', 10, now() + interval '10 days',
    'Ámsterdam, 1011 AB', 'Ana Ejemplo', 'ana@example.com')
$$;
create function pg_temp.pasar(p_id bigint, p_estado text) returns void language sql as $$
  update public.pedido
     set id_estado_pedido = (select id_estado_pedido from public.estado_pedido where codigo = p_estado)
   where id_pedido = p_id
$$;
create function pg_temp.stock() returns numeric language sql as $$
  select stock from public.producto where slug = 'pony-malta'
$$;
create temp table r as select pg_temp.nueva_reserva() as a, pg_temp.nueva_reserva() as b, pg_temp.nueva_reserva() as c;

-- Confirmar descuenta los ingredientes; cancelar después los devuelve
select lives_ok($$ select pg_temp.pasar((select a from r), 'confirmado') $$, 'se confirma la reserva A');
select is(pg_temp.stock(), 4::numeric, 'al confirmar se descuentan 3 × 2 Pony Malta');
select lives_ok($$ select pg_temp.pasar((select a from r), 'cancelado') $$, 'una reserva confirmada se puede cancelar');
select is(pg_temp.stock(), 10::numeric, 'al cancelar la reserva confirmada vuelve el stock');
select is(
  (select t.codigo from public.movimiento_inventario mv join public.tipo_movimiento t using (id_tipo_movimiento)
    where mv.id_pedido = (select a from r) order by mv.id_movimiento desc limit 1),
  'devolucion_pedido', 'la devolución queda registrada como devolucion_pedido');

-- Confirmada -> realizada (entregado) sin pasos intermedios
select lives_ok($$ select pg_temp.pasar((select b from r), 'confirmado'); select pg_temp.pasar((select b from r), 'entregado') $$,
  'una reserva confirmada se puede marcar como realizada');

-- Lo que sigue prohibido
select throws_ok($$ select pg_temp.pasar((select c from r), 'entregado') $$, 'P0001',
  'Cambio de estado no permitido: pendiente -> entregado (pedido para domicilio)',
  'una reserva pendiente no pasa directamente a realizada');
select throws_ok($$ select pg_temp.pasar((select a from r), 'confirmado') $$, 'P0001',
  'Cambio de estado no permitido: cancelado -> confirmado (pedido para domicilio)',
  'una reserva cancelada no se vuelve a confirmar');

select * from finish();
rollback;
