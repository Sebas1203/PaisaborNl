-- Reservas de catering sin hora elegida: fecha_evento guarda una hora orientativa y esta marca
-- dice que la hora real está por confirmar (el panel y los correos muestran solo el día).
-- No cambia permisos: la escribe la API (service_role) al crear la reserva.
alter table public.pedido
  add column hora_por_confirmar boolean not null default false;

comment on column public.pedido.hora_por_confirmar is
  'Solo catering: true si el cliente no indicó la hora del evento (la de fecha_evento es orientativa).';
