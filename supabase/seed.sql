-- Datos de desarrollo y pruebas: sede y catálogo de Paisabor (cambian en cada cliente de la
-- plantilla). Se aplican con "supabase db reset" en local, después de las migraciones.
-- No usar "db push --include-seed" contra producción.
--
-- Generado desde la copia verificada del 2026-12-06 conservando los mismos id.

-- sede (1 filas)
insert into public.sede (id_sede, slug, nombre, direccion, codigo_postal, ciudad, pais, telefono, recoger, activa, created_at)
overriding system value
values
  ('1', 'sint-jorisstraat', 'Paisabor Ámsterdam', 'Sint Jorisstraat 4', NULL, 'Ámsterdam', 'Países Bajos', '+31 6 42517023', 't', 't', '2026-11-09 12:55:43.887319+00')
on conflict do nothing;
select setval(pg_get_serial_sequence('public.sede', 'id_sede'), (select max(id_sede) from public.sede));

-- producto (21 filas)
insert into public.producto (id_producto, slug, id_categoria, nombre, descripcion, precio, precio_estimado, btw, stock, stock_minimo, unidad_medida, estado, vendible, imagen, orden, created_at, updated_at)
overriding system value
values
  ('1', 'papa-rellena', '1', 'Papa rellena', NULL, '5.00', 'f', '0.090', NULL, '5.000', 'unidad', 'activo', 't', '/images/productos/papa-rellena.jpg', '10', '2026-11-09 12:55:43.887319+00', '2026-11-09 12:55:43.887319+00'),
  ('2', 'almojabana', '1', 'Almojábana', NULL, '3.00', 'f', '0.090', NULL, '5.000', 'unidad', 'activo', 't', '/images/productos/almojabana.jpg', '20', '2026-11-09 12:55:43.887319+00', '2026-11-09 12:55:43.887319+00'),
  ('3', 'bunuelo', '1', 'Buñuelo', NULL, '3.00', 'f', '0.090', NULL, '5.000', 'unidad', 'activo', 't', '/images/productos/bunuelo.jpg', '30', '2026-11-09 12:55:43.887319+00', '2026-11-09 12:55:43.887319+00'),
  ('4', 'empanada-vegetariana', '2', 'Empanada vegetariana', NULL, '3.00', 'f', '0.090', NULL, '5.000', 'unidad', 'activo', 't', '/images/productos/empanada-vegetariana.jpg', '40', '2026-11-09 12:55:43.887319+00', '2026-11-09 12:55:43.887319+00'),
  ('5', 'empanada-de-queso', '2', 'Empanada de queso', NULL, '3.50', 'f', '0.090', NULL, '5.000', 'unidad', 'activo', 't', '/images/productos/empanada-de-queso.jpg', '50', '2026-11-09 12:55:43.887319+00', '2026-11-09 12:55:43.887319+00'),
  ('6', 'empanada-de-pollo', '2', 'Empanada de pollo', NULL, '3.00', 'f', '0.090', NULL, '5.000', 'unidad', 'activo', 't', '/images/productos/empanada-de-pollo.jpg', '60', '2026-11-09 12:55:43.887319+00', '2026-11-09 12:55:43.887319+00'),
  ('7', 'empanada-de-carne', '2', 'Empanada de carne', NULL, '3.00', 'f', '0.090', NULL, '5.000', 'unidad', 'activo', 't', '/images/productos/empanada-de-carne.jpg', '70', '2026-11-09 12:55:43.887319+00', '2026-11-09 12:55:43.887319+00'),
  ('8', 'coca-cola-zero', '3', 'Coca-Cola Zero', NULL, '2.50', 'f', '0.090', NULL, '5.000', 'unidad', 'activo', 't', '/images/productos/coca-cola-zero.jpg', '80', '2026-11-09 12:55:43.887319+00', '2026-11-09 12:55:43.887319+00'),
  ('9', 'coca-cola', '3', 'Coca-Cola', NULL, '2.50', 'f', '0.090', NULL, '5.000', 'unidad', 'activo', 't', '/images/productos/coca-cola.jpg', '90', '2026-11-09 12:55:43.887319+00', '2026-11-09 12:55:43.887319+00'),
  ('10', 'agua', '3', 'Agua', NULL, '2.50', 'f', '0.090', NULL, '5.000', 'unidad', 'activo', 't', '/images/productos/agua.jpg', '100', '2026-11-09 12:55:43.887319+00', '2026-11-09 12:55:43.887319+00'),
  ('11', 'agua-tapa-roja', '3', 'Agua tapa roja', NULL, '2.50', 'f', '0.090', NULL, '5.000', 'unidad', 'activo', 't', '/images/productos/agua-tapa-roja.jpg', '110', '2026-11-09 12:55:43.887319+00', '2026-11-09 12:55:43.887319+00'),
  ('12', 'pony-malta', '3', 'Pony Malta', NULL, '3.50', 'f', '0.090', NULL, '5.000', 'unidad', 'activo', 't', '/images/productos/pony-malta.jpg', '120', '2026-11-09 12:55:43.887319+00', '2026-11-09 12:55:43.887319+00'),
  ('13', 'frescolita', '3', 'Frescolita', NULL, '3.00', 'f', '0.090', NULL, '5.000', 'unidad', 'activo', 't', '/images/productos/frescolita.jpg', '130', '2026-11-09 12:55:43.887319+00', '2026-11-09 12:55:43.887319+00'),
  ('14', 'intis-cola', '3', 'Inti''s cola', NULL, '3.50', 'f', '0.090', NULL, '5.000', 'unidad', 'activo', 't', '/images/productos/intis-cola.jpg', '140', '2026-11-09 12:55:43.887319+00', '2026-11-09 12:55:43.887319+00'),
  ('15', 'inca-kola', '3', 'Inca Kola', NULL, '3.50', 'f', '0.090', NULL, '5.000', 'unidad', 'activo', 't', '/images/productos/inca-kola.jpg', '150', '2026-11-09 12:55:43.887319+00', '2026-11-09 12:55:43.887319+00'),
  ('16', 'hit-lulo', '3', 'Hit Lulo', NULL, '3.50', 'f', '0.090', NULL, '5.000', 'unidad', 'activo', 't', '/images/productos/hit-lulo.jpg', '160', '2026-11-09 12:55:43.887319+00', '2026-11-09 12:55:43.887319+00'),
  ('17', 'hit-mora', '3', 'Hit Mora', NULL, '3.50', 'f', '0.090', NULL, '5.000', 'unidad', 'activo', 't', '/images/productos/hit-mora.jpg', '170', '2026-11-09 12:55:43.887319+00', '2026-11-09 12:55:43.887319+00'),
  ('18', 'hit-mango', '3', 'Hit Mango', NULL, '3.50', 'f', '0.090', NULL, '5.000', 'unidad', 'activo', 't', '/images/productos/hit-mango.jpg', '180', '2026-11-09 12:55:43.887319+00', '2026-11-09 12:55:43.887319+00'),
  ('19', 'postobon-uva', '3', 'Postobón uva', NULL, '3.50', 'f', '0.090', NULL, '5.000', 'unidad', 'activo', 't', '/images/productos/postobon-uva.jpg', '190', '2026-11-09 12:55:43.887319+00', '2026-11-09 12:55:43.887319+00'),
  ('20', 'postobon-colombiana', '3', 'Postobón colombiana', NULL, '3.50', 'f', '0.090', NULL, '5.000', 'unidad', 'activo', 't', '/images/productos/postobon-colombiana.jpg', '200', '2026-11-09 12:55:43.887319+00', '2026-11-09 12:55:43.887319+00'),
  ('21', 'postobon-manzana', '3', 'Postobón manzana', NULL, '3.50', 'f', '0.090', NULL, '5.000', 'unidad', 'activo', 't', '/images/productos/postobon-manzana.jpg', '210', '2026-11-09 12:55:43.887319+00', '2026-11-09 12:55:43.887319+00')
on conflict do nothing;
select setval(pg_get_serial_sequence('public.producto', 'id_producto'), (select max(id_producto) from public.producto));

-- menu (9 filas)
insert into public.menu (id_menu, slug, nombre, descripcion, precio, precio_estimado, btw, estado, bajo_reserva, dias, imagen, orden, created_at, updated_at)
overriding system value
values
  ('1', 'bandeja-paisa', 'Bandeja Paisa', NULL, '25.00', 'f', '0.090', 'activo', 'f', '{}', '/images/menu/bandeja-paisa.jpg', '10', '2026-11-09 12:55:43.887319+00', '2026-11-09 12:55:43.887319+00'),
  ('2', 'bowl-montanero', 'Bowl montañero', NULL, '17.00', 'f', '0.090', 'activo', 'f', '{}', '/images/menu/bowl-montanero.jpg', '20', '2026-11-09 12:55:43.887319+00', '2026-11-09 12:55:43.887319+00'),
  ('3', 'porcion-de-lechona', 'Porción de lechona', NULL, '14.00', 'f', '0.090', 'activo', 'f', '{}', '/images/menu/porcion-de-lechona.jpg', '30', '2026-11-09 12:55:43.887319+00', '2026-11-09 12:55:43.887319+00'),
  ('4', 'picada-x1-persona', 'Picada X1 persona', NULL, '17.00', 'f', '0.090', 'activo', 'f', '{}', '/images/menu/picada-x1-persona.jpg', '40', '2026-11-09 12:55:43.887319+00', '2026-11-09 12:55:43.887319+00'),
  ('5', 'fiambre-antioqueno', 'Fiambre Antioqueño', NULL, '17.00', 'f', '0.090', 'activo', 'f', '{}', '/images/menu/fiambre-antioqueno.jpg', '50', '2026-11-09 12:55:43.887319+00', '2026-11-09 12:55:43.887319+00'),
  ('6', 'tamal-antioqueno-trifasico', 'Tamal antioqueño trifásico', NULL, '14.00', 'f', '0.090', 'activo', 't', '{sabado}', '/images/menu/tamal-antioqueno-trifasico.jpg', '60', '2026-11-09 12:55:43.887319+00', '2026-11-09 12:55:43.887319+00'),
  ('7', 'sancocho-de-res-pecho', 'Sancocho de res (pecho)', NULL, '17.00', 't', '0.090', 'activo', 't', '{sabado}', '/images/menu/sancocho-de-res-pecho.jpg', '70', '2026-11-09 12:55:43.887319+00', '2026-11-09 12:55:43.887319+00'),
  ('8', 'mondongo', 'Mondongo', NULL, '15.00', 't', '0.090', 'activo', 't', '{domingo}', '/images/menu/mondongo.jpg', '80', '2026-11-09 12:55:43.887319+00', '2026-11-09 12:55:43.887319+00'),
  ('9', 'arroz-paisa', 'Arroz paisa', NULL, '15.00', 't', '0.090', 'activo', 't', '{domingo}', '/images/menu/arroz-paisa.jpg', '90', '2026-11-09 12:55:43.887319+00', '2026-11-09 12:55:43.887319+00')
on conflict do nothing;
select setval(pg_get_serial_sequence('public.menu', 'id_menu'), (select max(id_menu) from public.menu));
