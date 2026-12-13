-- Compra sin cuenta: crear_pedido acepta invitados.
--
-- Antes exigía sesión ("Debes iniciar sesión para hacer un pedido"). Ahora:
--   - con sesión: igual que antes (nombre, correo y teléfono salen del perfil si no se envían);
--   - sin sesión: el pedido queda sin cliente (id_info_usuario null, como las reservas de catering)
--     y el nombre y el correo de contacto son obligatorios.
-- El correo se guarda siempre en minúsculas y se valida: es la llave con la que un invitado
-- consulta su pedido (obtener_pedido_publico compara en minúsculas).
--
-- Misma firma que antes: CREATE OR REPLACE conserva el dueño y los permisos (EXECUTE solo service_role).

create or replace function public.crear_pedido (
  p_items         jsonb,
  p_tipo_entrega  public.tipo_entrega,
  p_id_sede       integer                DEFAULT NULL::integer,
  p_nombre        text                   DEFAULT NULL::text,
  p_telefono      text                   DEFAULT NULL::text,
  p_email         text                   DEFAULT NULL::text,
  p_direccion     text                   DEFAULT NULL::text,
  p_codigo_postal text                   DEFAULT NULL::text,
  p_ciudad        text                   DEFAULT NULL::text,
  p_fecha_entrega date                   DEFAULT NULL::date,
  p_hora_entrega  time without time zone DEFAULT NULL::time WITHOUT time zone,
  p_notas         text                   DEFAULT NULL::text
)
  returns public.pedido
  language plpgsql
  security definer
  set search_path to 'public'
  as $function$
declare
  v_uid    uuid := auth.uid();   -- null = compra sin cuenta
  v_info   public.info_usuario;  -- queda vacío para un invitado
  v_tot    record;
  v_envio  numeric(10,2) := 0;
  v_sede   integer := p_id_sede;
  v_nombre text;
  v_email  text;
  v_pedido public.pedido;
begin
  if v_uid is not null then
    select * into v_info from public.info_usuario where id_usuario = v_uid;
  end if;

  v_nombre := nullif(btrim(coalesce(p_nombre, btrim(v_info.nombre || ' ' || v_info.apellido))), '');
  v_email  := lower(nullif(btrim(coalesce(p_email, v_info.email)), ''));
  if v_nombre is null or v_email is null then
    raise exception 'Faltan el nombre o el correo de contacto';
  end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'El correo no es válido';
  end if;

  select * into v_tot from public.totalizar_items(p_items, true);

  if p_tipo_entrega = 'recoger' then
    if v_sede is null then
      select id_sede into v_sede from public.sede where activa and recoger order by id_sede limit 1;
    end if;
    if v_sede is null or not exists (select 1 from public.sede where id_sede = v_sede and activa and recoger) then
      raise exception 'La sede elegida no permite recoger pedidos';
    end if;
  else
    v_sede := null;
    if nullif(btrim(p_direccion), '') is null or nullif(btrim(p_codigo_postal), '') is null or nullif(btrim(p_ciudad), '') is null then
      raise exception 'Para el domicilio indica dirección, código postal y ciudad';
    end if;
    v_envio := public.calcular_costo_envio(p_codigo_postal);
  end if;

  insert into public.pedido (
    codigo, id_info_usuario, tipo_pedido, tipo_entrega, id_sede,
    nombre_contacto, email_contacto, telefono_contacto, notas,
    subtotal, base, iva, total, hay_precio_estimado
  ) values (
    public.siguiente_codigo('pedido', 'PB'), v_info.id_info_usuario, 'normal', p_tipo_entrega, v_sede,
    v_nombre, v_email, nullif(btrim(coalesce(p_telefono, v_info.telefono)), ''), nullif(btrim(p_notas), ''),
    v_tot.subtotal, v_tot.base, v_tot.iva, v_tot.subtotal + v_envio, v_tot.hay_estimado
  ) returning * into v_pedido;

  perform public.insertar_detalle(v_pedido.id_pedido, p_items);
  if (select sum(subtotal) from public.detalle_pedido where id_pedido = v_pedido.id_pedido) is distinct from v_tot.subtotal then
    raise exception 'Los precios cambiaron mientras hacías el pedido; inténtalo de nuevo';
  end if;

  if p_tipo_entrega = 'domicilio' then
    insert into public.domicilio (id_pedido, direccion, ciudad, codigo_postal, fecha_entrega, hora_entrega, costo_envio)
    values (v_pedido.id_pedido, btrim(p_direccion), btrim(p_ciudad), btrim(p_codigo_postal), p_fecha_entrega, p_hora_entrega, v_envio);
  end if;

  insert into public.pedido_historial (id_pedido, id_estado_anterior, id_estado_nuevo, id_usuario)
  values (v_pedido.id_pedido, null, 1, v_uid);

  return v_pedido;
end $function$;
