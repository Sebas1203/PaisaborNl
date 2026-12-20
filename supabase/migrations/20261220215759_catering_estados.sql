-- Estados de las reservas de catering. El flujo de los pedidos de la tienda (preparación, listo,
-- enviado...) no encaja con un evento, así que para tipo_pedido = 'catering' se permite además:
--   confirmado -> entregado  (en el panel: "marcar realizada")
--   confirmado -> cancelado  (el cliente o el negocio cancelan una reserva ya confirmada)
-- Al cancelar una reserva confirmada se devuelve el stock de ingredientes que se descontó al
-- confirmarla (recetas de menu_ingrediente), con el movimiento "devolucion_pedido".
-- No cambia permisos: CREATE OR REPLACE conserva los grants; se mantiene el search_path.

insert into public.tipo_movimiento (id_tipo_movimiento, codigo, nombre_tipo)
values ('5', 'devolucion_pedido', 'Devolución por cancelación')
on conflict do nothing;

-- Igual que en el esquema base, más la rama de catering en las transiciones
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

-- Igual que en el esquema base, más la devolución de stock al cancelar algo ya confirmado
CREATE OR REPLACE FUNCTION public.pedido_estado_cambiado()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
declare
  r     record;
  v_new text;
begin
  if new.id_estado_pedido is not distinct from old.id_estado_pedido then
    return new;
  end if;
  v_new := public.codigo_estado_pedido(new.id_estado_pedido);

  insert into public.pedido_historial (id_pedido, id_estado_anterior, id_estado_nuevo, id_usuario)
  values (new.id_pedido, old.id_estado_pedido, new.id_estado_pedido, auth.uid());

  if v_new = 'confirmado' then
    -- Productos vendidos + insumos de las recetas de los menús del pedido
    perform 1 from public.producto where id_producto in (
        select dp.id_producto from public.detalle_pedido dp
        where dp.id_pedido = new.id_pedido and dp.id_producto is not null
        union
        select mi.id_producto from public.detalle_pedido dp
        join public.menu_ingrediente mi on mi.id_menu = dp.id_menu
        where dp.id_pedido = new.id_pedido
      )
      order by id_producto for update;

    perform set_config('paisabor.tipo_mov', 'salida_pedido', true);
    perform set_config('paisabor.id_pedido', new.id_pedido::text, true);

    for r in
      with consumo as (
        select dp.id_producto as idp, dp.cantidad::numeric as cant
        from public.detalle_pedido dp
        where dp.id_pedido = new.id_pedido and dp.id_producto is not null
        union all
        select mi.id_producto, mi.cantidad_requerida * dp.cantidad
        from public.detalle_pedido dp
        join public.menu_ingrediente mi on mi.id_menu = dp.id_menu
        where dp.id_pedido = new.id_pedido
      )
      select p.id_producto, p.nombre, p.stock, sum(c.cant) as cant
      from consumo c join public.producto p on p.id_producto = c.idp
      where p.stock is not null
      group by p.id_producto, p.nombre, p.stock
      order by p.id_producto
    loop
      if r.stock < r.cant then
        raise exception 'Stock insuficiente de "%": hay %, el pedido necesita %',
          r.nombre, trim_scale(r.stock), trim_scale(r.cant);
      end if;
      update public.producto set stock = stock - r.cant where id_producto = r.id_producto;
    end loop;

    perform set_config('paisabor.tipo_mov', '', true);
    perform set_config('paisabor.id_pedido', '', true);

  elsif v_new = 'cancelado' and public.codigo_estado_pedido(old.id_estado_pedido) = 'confirmado' then
    -- Nuevo: devuelve lo que se descontó al confirmar (mismo cálculo, en sentido contrario)
    perform set_config('paisabor.tipo_mov', 'devolucion_pedido', true);
    perform set_config('paisabor.id_pedido', new.id_pedido::text, true);

    for r in
      with consumo as (
        select dp.id_producto as idp, dp.cantidad::numeric as cant
        from public.detalle_pedido dp
        where dp.id_pedido = new.id_pedido and dp.id_producto is not null
        union all
        select mi.id_producto, mi.cantidad_requerida * dp.cantidad
        from public.detalle_pedido dp
        join public.menu_ingrediente mi on mi.id_menu = dp.id_menu
        where dp.id_pedido = new.id_pedido
      )
      select p.id_producto, sum(c.cant) as cant
      from consumo c join public.producto p on p.id_producto = c.idp
      where p.stock is not null
      group by p.id_producto
      order by p.id_producto
    loop
      update public.producto set stock = stock + r.cant where id_producto = r.id_producto;
    end loop;

    perform set_config('paisabor.tipo_mov', '', true);
    perform set_config('paisabor.id_pedido', '', true);

  elsif v_new = 'enviado' then
    update public.domicilio
       set id_estado_entrega = (select id_estado_entrega from public.estado_entrega where codigo = 'en_camino')
     where id_pedido = new.id_pedido;
  elsif v_new = 'entregado' then
    update public.domicilio
       set id_estado_entrega = (select id_estado_entrega from public.estado_entrega where codigo = 'entregado')
     where id_pedido = new.id_pedido;
  end if;
  return new;
end $function$;
