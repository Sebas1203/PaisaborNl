-- Datos de referencia: filas sin las que la tienda no funciona (roles, estados, métodos de pago,
-- tipos de movimiento, categorías y configuración). Van en una migración porque también hacen falta
-- en producción. El catálogo (productos, menús) y la sede son de cada negocio y van en seed.sql.
--
-- Generada desde la copia verificada del 2026-12-06 conservando los mismos id. Es idempotente:
-- "on conflict do nothing" no duplica nada en una base que ya tenga estas filas (la remota).

-- rol (2 filas)
insert into public.rol (id_rol, codigo, nombre_rol)
values
  ('1', 'cliente', 'Cliente'),
  ('2', 'administrador', 'Administradora')
on conflict do nothing;

-- estado_pedido (7 filas)
insert into public.estado_pedido (id_estado_pedido, codigo, nombre_estado)
values
  ('1', 'pendiente', 'Pendiente'),
  ('2', 'confirmado', 'Confirmado'),
  ('3', 'en_preparacion', 'En preparación'),
  ('4', 'listo', 'Listo'),
  ('5', 'enviado', 'Enviado'),
  ('6', 'entregado', 'Entregado'),
  ('7', 'cancelado', 'Cancelado')
on conflict do nothing;

-- estado_entrega (4 filas)
insert into public.estado_entrega (id_estado_entrega, codigo, nombre_estado)
values
  ('1', 'pendiente', 'Pendiente'),
  ('2', 'en_camino', 'En camino'),
  ('3', 'entregado', 'Entregado'),
  ('4', 'fallido', 'Fallido')
on conflict do nothing;

-- estado_pago (6 filas)
insert into public.estado_pago (id_estado_pago, codigo, nombre_estado)
values
  ('1', 'pendiente', 'Pendiente'),
  ('2', 'pagado', 'Pagado'),
  ('3', 'fallido', 'Fallido'),
  ('4', 'expirado', 'Expirado'),
  ('5', 'cancelado', 'Cancelado'),
  ('6', 'reembolsado', 'Reembolsado')
on conflict do nothing;

-- metodo_pago (2 filas)
insert into public.metodo_pago (id_metodo_pago, codigo, nombre_metodo)
values
  ('1', 'ideal', 'iDEAL'),
  ('2', 'tarjeta', 'Tarjeta')
on conflict do nothing;

-- tipo_movimiento (4 filas)
insert into public.tipo_movimiento (id_tipo_movimiento, codigo, nombre_tipo)
values
  ('1', 'compra', 'Entrada por compra'),
  ('2', 'salida_pedido', 'Salida por pedido'),
  ('3', 'ajuste', 'Ajuste manual'),
  ('4', 'merma', 'Merma')
on conflict do nothing;

-- categoria_producto (3 filas)
insert into public.categoria_producto (id_categoria, codigo, nombre_categoria)
overriding system value
values
  ('1', 'fritos', 'Fritos y pasabocas'),
  ('2', 'empanadas', 'Empanadas'),
  ('3', 'bebidas', 'Bebidas')
on conflict do nothing;
select setval(pg_get_serial_sequence('public.categoria_producto', 'id_categoria'), (select max(id_categoria) from public.categoria_producto));

-- configuracion (3 filas)
insert into public.configuracion (clave, valor, descripcion)
values
  ('btw_alimentos', '0.09', 'Tasa de BTW de alimentos (TODO: confirmar bebidas y platos preparados con el contador)'),
  ('catering_respuesta_horas', '24', 'Horas hábiles para responder una reserva de catering (TODO: confirmar con Diana)'),
  ('costo_envio_domicilio', '0', 'Costo del envío a domicilio en EUR (TODO: definir)')
on conflict do nothing;

-- Valores decididos después del esquema inicial
update public.configuracion
set valor = '10'::jsonb,
    descripcion = 'Costo fijo del envío a domicilio en EUR. El envío no lleva IVA (decidido el 2026-11-18).'
where clave = 'costo_envio_domicilio';

update public.configuracion
set valor = 'null'::jsonb,
    descripcion = 'Horas hábiles para responder una reserva de catering. null = por confirmar con Diana.'
where clave = 'catering_respuesta_horas';
