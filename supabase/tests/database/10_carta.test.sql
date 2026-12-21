-- Carta fija del 17/12/2026: columna categoria_menu y datos de supabase/carta.sql (seed local).
-- Volumen de bebidas y horario editable (migración 20261220235500).
begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

-- ── Esquema ──────────────────────────────────────────────────────────────────
select has_column('public', 'menu', 'categoria_menu', 'menu tiene la columna categoria_menu');
select col_not_null('public', 'menu', 'categoria_menu', 'categoria_menu es obligatoria');
select throws_ok($$ update public.menu set categoria_menu = 'especiales' where slug = 'bandeja-paisa' $$, '23514', null,
  'categoria_menu solo admite las cinco secciones de la carta');

-- ── Datos de la carta ────────────────────────────────────────────────────────
select is((select count(*)::int from public.menu where estado = 'activo'), 51, 'la carta tiene 51 referencias activas');
select results_eq(
  $$ select categoria_menu, count(*)::int from public.menu where estado = 'activo' group by 1 order by min(orden) $$,
  $$ values ('platos-principales', 10), ('desayunos-entradas', 15), ('parrilla-postres', 15), ('bebidas-carta', 8), ('extras', 3) $$,
  'cinco secciones con 10, 15, 15, 8 y 3 referencias, en ese orden');
select is((select count(*)::int from public.menu where estado = 'activo' and (precio_estimado or bajo_reserva or dias <> '{}')), 0,
  'ningún plato activo tiene precio estimado ni es especial de fin de semana');
select is((select array_agg(slug order by slug) from public.menu where estado = 'inactivo'),
  array['bowl-montanero', 'fiambre-antioqueno'], 'Bowl montañero y Fiambre se desactivan, no se borran');
select is((select nombre || ' ' || precio from public.menu where slug = 'porcion-de-lechona'), 'Lechona 17.00',
  'los platos que siguen conservan su slug y toman el nombre y el precio nuevos');
select is((select id_menu from public.menu where slug = 'bandeja-paisa'), 1, 'la bandeja paisa conserva su id (pedidos antiguos)');
select is((select descripcion from public.menu where slug = 'migado-montanero'), null, 'el migado montañero va sin descripción publicable');
select is((select count(*)::int from public.menu m join public.producto p using (slug) where m.estado = 'activo'), 0,
  'ningún plato activo comparte slug con un producto de la tienda');

-- ── Sede de recogida ─────────────────────────────────────────────────────────
select is((select direccion from public.sede where activa and recoger), 'Singel 494', 'la sede de recogida es Singel 494');

-- ── Volumen de bebidas y envases ─────────────────────────────────────────────
select has_column('public', 'producto', 'volumen', 'producto tiene la columna volumen');
select has_column('public', 'menu', 'volumen', 'menu tiene la columna volumen');
select lives_ok($$update public.producto set volumen = '1,5 L' where slug = (select slug from public.producto order by slug limit 1)$$,
  'el volumen acepta valores de la lista como "1,5 L"');
select is((select string_agg(slug || '=' || volumen, ', ' order by slug) from public.menu where volumen is not null),
  'aguapanela-con-limon=400 ml, claro-de-mazamorra=400 ml, jugos-tropicales=400 ml, limonada-de-coco=400 ml, limonada-natural=400 ml, postobon-colombiana-carta=350 ml',
  'carta.sql pone los volúmenes aprobados de las bebidas de la carta');
select throws_ok($$update public.menu set volumen = '330ml' where slug = 'bandeja-paisa'$$, '23514', null,
  'el volumen rechaza formatos fuera de la lista');

-- ── Horario editable ─────────────────────────────────────────────────────────
select is((select valor #>> '{dias,martes,abre}' || '-' || (valor #>> '{dias,domingo,cierra}') || ' lunes=' || coalesce(valor #>> '{dias,lunes}', 'cerrado')
             || ' festivos=' || (valor ->> 'festivos') from public.configuracion where clave = 'horario'),
  '10:00-22:00 lunes=cerrado festivos=igual', 'horario inicial de Diana: martes a domingo 10:00-22:00, lunes cerrado, festivos igual');
set local role anon;
select is((select count(*)::int from public.configuracion where clave = 'horario'), 1, 'un visitante puede leer el horario');
select throws_ok($$update public.configuracion set valor = '{}' where clave = 'horario'$$, '42501', null,
  'un visitante no puede cambiar el horario');
reset role;

select * from finish();
rollback;
