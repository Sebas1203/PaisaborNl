-- Paso «preparado» en los pedidos de la tienda: en preparación -> preparado (listo) -> entregado
-- (o recogido). Para recoger, listo -> entregado ya estaba permitido; se añade para domicilio, sin
-- pasar por «enviado». en_preparacion -> entregado sigue permitido para los pedidos ya en curso.
-- No cambia permisos: CREATE OR REPLACE conserva los grants; se mantiene el search_path.

-- Igual que en 20261221170000_entrega_directa.sql, más la transición listo -> entregado a domicilio
CREATE OR REPLACE FUNCTION public.validar_pedido_update()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SET search_path TO 'public'
  AS $function$
declare
  v_old text := public.codigo_estado_pedido(old.id_estado_pedido);
  v_new text := public.codigo_estado_pedido(new.id_estado_pedido);
begin
  if new.codigo       is distinct from old.codigo
  or new.tipo_pedido  is distinct from old.tipo_pedido
  or new.tipo_entrega is distinct from old.tipo_entrega
  -- id_info_usuario solo puede pasar a null (cuando se borra la cuenta del cliente)
  or (new.id_info_usuario is distinct from old.id_info_usuario and new.id_info_usuario is not null)
  or new.subtotal     is distinct from old.subtotal
  or new.base         is distinct from old.base
  or new.iva          is distinct from old.iva
  or new.total        is distinct from old.total then
    raise exception 'Los datos económicos, el código y el tipo de pedido o de entrega no se pueden modificar';
  end if;

  if new.id_estado_pedido is distinct from old.id_estado_pedido then
    if not (
         (v_old = 'pendiente'      and v_new in ('confirmado', 'cancelado'))
      or (v_old = 'confirmado'     and v_new = 'en_preparacion')
      or (v_old = 'en_preparacion' and v_new = 'listo')
      or (v_old = 'listo'          and new.tipo_entrega = 'domicilio' and v_new = 'enviado')
      or (v_old = 'listo'          and new.tipo_entrega = 'recoger'   and v_new = 'entregado')
      or (v_old = 'enviado'        and v_new = 'entregado')
      -- Pedidos de la tienda: la administradora marca «en preparación» y después «entregado»
      -- (o «recogido»), sin pasar por «listo» ni «enviado»
      or (new.tipo_pedido = 'normal' and v_old = 'en_preparacion' and v_new = 'entregado')
      -- Pedidos de la tienda: de «preparado» (listo) a «entregado» también a domicilio, sin pasar por
      -- «enviado» (para recoger ya estaba permitido arriba)
      or (new.tipo_pedido = 'normal' and v_old = 'listo' and v_new = 'entregado')
      -- Reservas de catering: de confirmada a realizada o cancelada, sin pasos intermedios
      or (new.tipo_pedido = 'catering' and v_old = 'confirmado' and v_new in ('entregado', 'cancelado'))
    ) then
      raise exception 'Cambio de estado no permitido: % -> % (pedido para %)', v_old, v_new, new.tipo_entrega;
    end if;
    if v_new = 'enviado' and not exists (select 1 from public.domicilio where id_pedido = new.id_pedido) then
      raise exception 'Registra los datos del domicilio antes de marcar el pedido como enviado';
    end if;
  end if;
  return new;
end $function$;
