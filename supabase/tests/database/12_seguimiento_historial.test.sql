-- La consulta pública del pedido devuelve el historial (estado y fecha, sin autor) y el estado del pago
begin;
select plan(5);

create temp table p as select * from public.crear_pedido(
  '[{"tipo": "menu", "slug": "bandeja-paisa", "cantidad": 1}]', 'recoger', null,
  'Cliente Prueba', '+31 6 12345678', 'seguimiento@example.com', null, null, null, current_date + 2, '13:30', null);
insert into public.pago (id_pedido, monto, referencia_transaccion) select id_pedido, total, 'tr_prueba_seguimiento' from p;
update public.pago set id_estado_pago = (select id_estado_pago from public.estado_pago where codigo = 'pagado')
 where referencia_transaccion = 'tr_prueba_seguimiento';
update public.pedido set id_estado_pedido = (select id_estado_pedido from public.estado_pedido where codigo = 'confirmado')
 where id_pedido = (select id_pedido from p);

create temp table r as select public.obtener_pedido_publico((select codigo from p), 'seguimiento@example.com') as j;

select is(jsonb_array_length((select j->'historial' from r)), 2, 'el historial tiene la creación y la confirmación');
select is((select j->'historial'->1->>'estado' from r), 'confirmado', 'el segundo paso es confirmado');
select ok((select j->'historial'->0 ? 'fecha' from r) and not (select j->'historial'->0 ? 'por' from r)
          and not (select j->'historial'->0 ? 'id_usuario' from r), 'cada paso lleva fecha y no quién lo hizo');
select is((select j->>'estado_pago' from r), 'pagado', 'devuelve el estado del último pago');
select is(public.obtener_pedido_publico((select codigo from p), 'otro@example.com'), null, 'con otro correo no devuelve nada');

select * from finish();
rollback;
