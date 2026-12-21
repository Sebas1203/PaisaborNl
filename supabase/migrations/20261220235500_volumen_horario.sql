-- Volumen de bebidas y envases, y horario del restaurante editable desde el panel.
--
-- volumen: lo elige la administradora en una lista del panel ("330 ml", "1,5 L"...) y la tienda lo
-- muestra junto a la descripción. Opcional: los platos de comida no lo llevan.
--
-- horario (configuracion): horario del restaurante, de recogida y de atención online. Valor inicial
-- según Diana (20/12/2026): martes a domingo de 10:00 a 22:00, lunes cerrado, festivos igual.
-- dias.<dia> = null significa cerrado; festivos = 'igual' | 'cerrado'. Se edita en /admin/horario.

alter table public.producto
  add column volumen text
    constraint producto_volumen_check check (volumen is null or volumen ~ '^[0-9]+(,[0-9]+)? (ml|L)$');

alter table public.menu
  add column volumen text
    constraint menu_volumen_check check (volumen is null or volumen ~ '^[0-9]+(,[0-9]+)? (ml|L)$');

comment on column public.producto.volumen is 'Volumen del envase, p. ej. "330 ml" o "1,5 L". null = no aplica.';
comment on column public.menu.volumen is 'Volumen de la bebida, p. ej. "400 ml". null = no aplica.';

insert into public.configuracion (clave, valor, descripcion)
values (
  'horario',
  '{
     "dias": {
       "lunes": null,
       "martes":    {"abre": "10:00", "cierra": "22:00"},
       "miercoles": {"abre": "10:00", "cierra": "22:00"},
       "jueves":    {"abre": "10:00", "cierra": "22:00"},
       "viernes":   {"abre": "10:00", "cierra": "22:00"},
       "sabado":    {"abre": "10:00", "cierra": "22:00"},
       "domingo":   {"abre": "10:00", "cierra": "22:00"}
     },
     "festivos": "igual"
   }'::jsonb,
  'Horario del restaurante, de recogida y de atención online. dias.<dia> = null: cerrado. festivos: igual | cerrado. Se edita en /admin/horario.'
)
on conflict (clave) do nothing;
