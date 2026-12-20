-- Reservas de catering: marca de hora por confirmar
begin;
select plan(3);

select has_column('public', 'pedido', 'hora_por_confirmar', 'pedido tiene hora_por_confirmar');
select col_not_null('public', 'pedido', 'hora_por_confirmar', 'hora_por_confirmar no admite null');
select col_default_is('public', 'pedido', 'hora_por_confirmar', 'false', 'por defecto la hora está indicada');

select * from finish();
rollback;
