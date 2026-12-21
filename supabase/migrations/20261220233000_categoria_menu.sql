-- Carta fija (menú del 17/12/2026): los platos de la tabla menu se agrupan en cinco secciones.
-- Sustituye a los "especiales de fin de semana" (bajo_reserva y dias), que dejan de usarse.
--
-- bajo_reserva y dias se conservan de momento porque la tienda desplegada todavía los lee: borrarlos
-- ahora rompería la carta hasta el siguiente despliegue. Se pueden quitar en una migración posterior.
--
-- Los datos de la carta no van aquí (cambian en cada cliente de la plantilla): están en
-- supabase/carta.sql, que se aplica como seed en local y a mano en producción.

alter table public.menu
  add column categoria_menu text not null default 'platos-principales'
    constraint menu_categoria_menu_check check (
      categoria_menu in ('platos-principales', 'desayunos-entradas', 'parrilla-postres', 'bebidas-carta', 'extras')
    );

comment on column public.menu.categoria_menu is
  'Sección de la carta: platos-principales, desayunos-entradas, parrilla-postres, bebidas-carta o extras.';
comment on column public.menu.bajo_reserva is
  'Obsoleto desde la carta fija del 17/12/2026 (siempre false). Pendiente de borrar.';
comment on column public.menu.dias is
  'Obsoleto desde la carta fija del 17/12/2026 (siempre vacío). Pendiente de borrar.';
