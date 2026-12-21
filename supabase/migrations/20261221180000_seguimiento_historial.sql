-- «Seguir mi pedido» (sin cuenta) muestra qué pasos están hechos y cuándo: la consulta pública
-- devuelve además el historial de estados (solo estado y fecha, sin quién hizo el cambio) y el estado
-- del último pago. Lo demás no cambia.
-- No cambia permisos: CREATE OR REPLACE con la misma firma conserva los grants; se mantiene el
-- search_path.

CREATE OR REPLACE FUNCTION public.obtener_pedido_publico(p_codigo text, p_email text)
  RETURNS jsonb
  LANGUAGE plpgsql
  STABLE SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
declare
  v_ped public.pedido;
begin
  select * into v_ped from public.pedido
  where codigo = upper(btrim(p_codigo)) and email_contacto = lower(btrim(p_email));
  if not found then
    return null;
  end if;
  return to_jsonb(v_ped)
    || jsonb_build_object('estado', public.codigo_estado_pedido(v_ped.id_estado_pedido))
    || jsonb_build_object('items', coalesce(
         (select jsonb_agg(to_jsonb(d) order by d.nombre) from public.detalle_pedido d where d.id_pedido = v_ped.id_pedido),
         '[]'::jsonb))
    -- Nuevo: pasos con su fecha y estado del último pago
    || jsonb_build_object('historial', coalesce(
         (select jsonb_agg(jsonb_build_object('estado', e.codigo, 'fecha', h.fecha) order by h.fecha, h.id_historial)
            from public.pedido_historial h
            join public.estado_pedido e on e.id_estado_pedido = h.id_estado_nuevo
           where h.id_pedido = v_ped.id_pedido),
         '[]'::jsonb))
    || jsonb_build_object('estado_pago',
         (select ep.codigo from public.pago pa join public.estado_pago ep using (id_estado_pago)
           where pa.id_pedido = v_ped.id_pedido order by pa.created_at desc limit 1));
end $function$;
