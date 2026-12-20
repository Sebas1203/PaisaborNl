-- Código de barras de los productos envasados (EAN/UPC u otro), para actualizar el stock con una
-- pistola lectora desde el panel. Opcional: los productos sin envase no lo llevan. Único: un código
-- identifica un solo producto. La pistola "teclea" el código, así que solo se admiten números,
-- letras y guiones (4 a 64 caracteres).

alter table public.producto
  add column codigo_barras text;

alter table public.producto
  add constraint producto_codigo_barras_formato check (codigo_barras ~ '^[0-9A-Za-z-]{4,64}$');

create unique index producto_codigo_barras_key on public.producto (codigo_barras) where codigo_barras is not null;

comment on column public.producto.codigo_barras is 'Código de barras del envase (EAN/UPC). Lo lee la pistola del panel para ajustar el stock.';
