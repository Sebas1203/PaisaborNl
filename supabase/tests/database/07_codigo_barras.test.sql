-- Código de barras de los productos envasados (pistola lectora del panel).
begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

select has_column('public', 'producto', 'codigo_barras', 'producto tiene la columna codigo_barras');
select lives_ok($$ update public.producto set codigo_barras = '7702004003508' where slug = 'pony-malta' $$,
  'se puede asignar un código EAN de 13 cifras');
select throws_ok($$ update public.producto set codigo_barras = '7702004003508' where slug = 'coca-cola' $$,
  '23505', null, 'un código de barras no se puede repetir en dos productos');
select throws_ok($$ update public.producto set codigo_barras = 'abc 12' where slug = 'coca-cola' $$,
  '23514', null, 'un código con espacios o símbolos se rechaza');
select is((select count(*)::int from public.producto where codigo_barras is null), (select count(*)::int from public.producto) - 1,
  'los productos sin envase pueden quedarse sin código');

select * from finish();
rollback;
