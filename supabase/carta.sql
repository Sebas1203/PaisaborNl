-- Carta y sede de Paisabor. Carta: menú fijo del 17/12/2026, 51 referencias en cinco secciones, con sancocho de
-- res y tamal incorporados con aprobación de Diana (documento «Paisabor Típico: tienda online»,
-- 20/12/2026). Debe coincidir con apps/web/src/data/menu.ts. Precios con BTW incluido.
--
-- Uso:
--  - Local: se aplica en "supabase db reset" después de seed.sql (config.jsonc → db.seed.sql_paths).
--  - Producción: ejecutarlo en el editor SQL de Supabase DESPUÉS de aplicar las migraciones
--    20261220233000_categoria_menu.sql y 20261220235500_volumen_horario.sql (npx supabase db push).
--    Es idempotente: se puede repetir sin efectos extra.
--
-- Por slug: actualiza los platos que ya existen (conservan su id, su foto y su BTW; los pedidos
-- antiguos los siguen referenciando), crea los nuevos y desactiva los que salen de la carta.
-- También actualiza la sede de recogida (Singel 494).
-- No borra ninguna fila. Los 21 productos de la tienda (tabla producto) no se tocan.

begin;

insert into public.menu (slug, nombre, descripcion, precio, categoria_menu, orden)
values
  ('bandeja-paisa', 'Bandeja paisa', 'Fríjoles, arroz, carne molida, chicharrón, chorizo, huevo frito, plátano maduro, aguacate y arepa.', 27.00, 'platos-principales', 10),
  ('cazuela-de-frijoles', 'Cazuela de fríjoles', 'Fríjoles cremosos con chicharrón, maduro, maíz, aguacate y arroz.', 23.00, 'platos-principales', 20),
  ('sancocho-campesino', 'Sancocho campesino', 'Pollo o gallina, yuca, plátano verde, papa y mazorca; arroz y aguacate.', 20.00, 'platos-principales', 30),
  ('sancocho-de-res-pecho', 'Sancocho de res', 'Sopa tradicional con res, yuca, papa, plátano y mazorca.', 23.00, 'platos-principales', 40),
  ('mondongo', 'Mondongo antioqueño', 'Mondongo, cerdo y verduras, acompañado de arroz, aguacate y banano.', 22.00, 'platos-principales', 50),
  ('sobrebarriga', 'Sobrebarriga', 'Carne de res de cocción lenta en salsa criolla, arroz, papa y maduro.', 25.00, 'platos-principales', 60),
  ('arroz-paisa', 'Arroz paisa', 'Arroz salteado con carnes, chorizo, chicharrón y maduro, al estilo de la casa.', 21.00, 'platos-principales', 70),
  ('porcion-de-lechona', 'Lechona', 'Lechona tradicional colombiana con arepa y hogao.', 17.00, 'platos-principales', 80),
  ('menu-del-dia', 'Menú del día', 'Sopa, proteína del día, arroz, acompañamiento y bebida. Composición variable.', 19.00, 'platos-principales', 90),
  ('tamal-antioqueno-trifasico', 'Tamal antioqueño', 'Masa de maíz con carnes y verduras, envuelta en hoja de plátano; acompañado de arepa.', 17.00, 'platos-principales', 100),
  ('desayuno-ejecutivo', 'Desayuno ejecutivo', 'Huevos pericos, arepa, quesito y chocolate o café.', 15.00, 'desayunos-entradas', 110),
  ('desayuno-tipico', 'Desayuno típico', 'Calentado, chorizo antioqueño, huevo, arepa y quesito.', 18.00, 'desayunos-entradas', 120),
  ('migado-montanero', 'Migado montañero', null, 13.00, 'desayunos-entradas', 130),
  ('empanada-de-carne-carta', 'Empanada de carne', 'Masa de maíz con carne y guiso; 1 unidad.', 3.50, 'desayunos-entradas', 140),
  ('empanada-de-pollo-carta', 'Empanada de pollo', 'Masa de maíz rellena de pollo; 1 unidad.', 3.50, 'desayunos-entradas', 150),
  ('empanada-de-queso-carta', 'Empanada de queso', 'Masa de maíz con queso; 1 unidad.', 4.00, 'desayunos-entradas', 160),
  ('miniempanadas', 'Miniempanadas', '5 unidades.', 8.00, 'desayunos-entradas', 170),
  ('tequenos', 'Tequeños', '5 unidades de palitos de queso envueltos en masa.', 10.00, 'desayunos-entradas', 180),
  ('chorizo-con-arepa', 'Chorizo con arepa', 'Chorizo antioqueño servido con arepa.', 10.00, 'desayunos-entradas', 190),
  ('morcilla-con-arepa', 'Morcilla con arepa', 'Morcilla colombiana acompañada de arepa.', 10.00, 'desayunos-entradas', 200),
  ('chicharron-con-arepa', 'Chicharrón con arepa', 'Chicharrón carnudo y crujiente servido con arepa.', 13.00, 'desayunos-entradas', 210),
  ('arepa-de-chocolo', 'Arepa de chócolo', 'Arepa de maíz tierno con queso.', 8.00, 'desayunos-entradas', 220),
  ('patacon-con-queso-y-hogao', 'Patacón con queso y hogao', 'Plátano verde frito, queso y hogao.', 8.00, 'desayunos-entradas', 230),
  ('patacon-con-carne-desmechada', 'Patacón con carne desmechada', 'Plátano verde frito con carne desmechada.', 15.00, 'desayunos-entradas', 240),
  ('patacon-con-chicharron', 'Patacón con chicharrón', 'Plátano verde frito con chicharrón.', 14.00, 'desayunos-entradas', 250),
  ('chuzo-de-pollo', 'Chuzo de pollo', 'Brocheta de pollo a la parrilla.', 17.00, 'parrilla-postres', 260),
  ('chuzo-de-cerdo', 'Chuzo de cerdo', 'Brocheta de cerdo a la parrilla.', 16.00, 'parrilla-postres', 270),
  ('chuzo-de-res', 'Chuzo de res', 'Brocheta de res a la parrilla.', 18.00, 'parrilla-postres', 280),
  ('carne-asada-montanera', 'Carne asada montañera', 'Carne a la parrilla al estilo antioqueño.', 20.00, 'parrilla-postres', 290),
  ('picada-x1-persona', 'Picada individual', 'Selección de carnes, chicharrón, chorizo, morcilla, papa, arepa y patacón.', 25.00, 'parrilla-postres', 300),
  ('picada-para-2', 'Picada para 2', 'Picada Paisabor para compartir entre dos personas.', 45.00, 'parrilla-postres', 310),
  ('picada-para-4', 'Picada para 4', 'Picada Paisabor para compartir entre cuatro personas.', 85.00, 'parrilla-postres', 320),
  ('experiencia-paisabor-para-dos', 'Experiencia Paisabor para dos', 'Miniempanadas, chicharrón, chorizo, patacones, arepitas, hogao y ají.', 29.50, 'parrilla-postres', 330),
  ('almojabana-carta', 'Almojábana', 'Panecillo colombiano de queso y harina de maíz; 1 unidad.', 4.00, 'parrilla-postres', 340),
  ('pandebono', 'Pandebono', 'Panecillo de queso y almidón de yuca; 1 unidad.', 4.00, 'parrilla-postres', 350),
  ('bunuelo-carta', 'Buñuelo', 'Bocado tradicional frito de queso y almidón; 1 unidad.', 4.00, 'parrilla-postres', 360),
  ('mazamorra-con-panela', 'Mazamorra con panela', 'Maíz cocido con panela.', 6.00, 'parrilla-postres', 370),
  ('arroz-con-leche', 'Arroz con leche', 'Postre cremoso de arroz, leche y azúcar.', 5.50, 'parrilla-postres', 380),
  ('brevas-con-arequipe', 'Brevas con arequipe', 'Brevas en dulce acompañadas de arequipe.', 6.00, 'parrilla-postres', 390),
  ('quesito-con-bocadillo', 'Quesito con bocadillo', 'Queso fresco con dulce de guayaba.', 5.00, 'parrilla-postres', 400),
  ('aguapanela-con-limon', 'Aguapanela con limón', 'Panela, agua y limón.', 3.50, 'bebidas-carta', 410),
  ('jugos-tropicales', 'Jugos tropicales', 'Fruta o pulpa, agua o leche.', 5.50, 'bebidas-carta', 420),
  ('limonada-natural', 'Limonada natural', 'Limón, agua y azúcar según receta.', 4.50, 'bebidas-carta', 430),
  ('limonada-de-coco', 'Limonada de coco', 'Limón y coco.', 6.50, 'bebidas-carta', 440),
  ('postobon-colombiana-carta', 'Postobón / Colombiana', 'Refresco envasado.', 3.50, 'bebidas-carta', 450),
  ('chocolate-colombiano', 'Chocolate colombiano', 'Bebida caliente de chocolate.', 4.00, 'bebidas-carta', 460),
  ('cafe-colombiano', 'Café colombiano', 'Café; formato según preparación.', 3.00, 'bebidas-carta', 470),
  ('claro-de-mazamorra', 'Claro de mazamorra', 'Bebida de cocción del maíz.', 4.00, 'bebidas-carta', 480),
  ('extra-de-aji', 'Extra de ají', 'Salsa de ají colombiano.', 1.00, 'extras', 490),
  ('porcion-de-arroz', 'Porción de arroz', 'Arroz blanco.', 4.00, 'extras', 500),
  ('porcion-de-sopa', 'Porción de sopa', 'Sopa del día; composición variable.', 10.00, 'extras', 510)
on conflict (slug) do update set
  nombre          = excluded.nombre,
  descripcion     = excluded.descripcion,
  precio          = excluded.precio,
  precio_estimado = false,
  estado          = 'activo',
  categoria_menu  = excluded.categoria_menu,
  orden           = excluded.orden,
  bajo_reserva    = false,
  dias            = '{}';

-- Volúmenes de las bebidas de la carta aprobados por Diana (20/12/2026). El chocolate (200–250 ml)
-- queda sin volumen: se elige en el panel.
update public.menu set volumen = '400 ml'
 where slug in ('aguapanela-con-limon', 'jugos-tropicales', 'limonada-natural', 'limonada-de-coco', 'claro-de-mazamorra');
update public.menu set volumen = '350 ml' where slug = 'postobon-colombiana-carta';

-- Sede de recogida: el restaurante pasa a Singel 494 (se actualiza la misma fila: los pedidos
-- la referencian por id). Dirección fiscal y demás datos de empresa: apps/web/src/config/empresa.ts.
update public.sede
   set slug = 'singel-494', nombre = 'Paisabor Típico', direccion = 'Singel 494', telefono = '+31 6 48940613'
 where slug = 'sint-jorisstraat';

-- Salen de la carta: se desactivan (no se borran: pueden estar en pedidos)
update public.menu
   set estado = 'inactivo', bajo_reserva = false, dias = '{}'
 where slug in ('bowl-montanero', 'fiambre-antioqueno');

commit;
