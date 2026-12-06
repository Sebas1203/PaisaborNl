SET local check_function_bodies = off;

CREATE TABLE "public"."categoria_producto" (
  "id_categoria"     smallint GENERATED ALWAYS AS IDENTITY NOT NULL,
  "codigo"           text     NOT NULL,
  "nombre_categoria" text     NOT NULL,
  CONSTRAINT "categoria_producto_codigo_key" UNIQUE (codigo),
  CONSTRAINT "categoria_producto_pkey" PRIMARY KEY (id_categoria)
);

ALTER TABLE "public"."categoria_producto"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."configuracion" (
  "clave"       text                     NOT NULL,
  "valor"       jsonb                    NOT NULL,
  "descripcion" text,
  "updated_at"  timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "configuracion_pkey" PRIMARY KEY (clave)
);

ALTER TABLE "public"."configuracion"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."contador" (
  "anio"   integer NOT NULL,
  "tipo"   text    NOT NULL,
  "ultimo" integer NOT NULL DEFAULT 0,
  CONSTRAINT "contador_pkey" PRIMARY KEY (anio, tipo)
);

ALTER TABLE "public"."contador"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."contador" FROM "anon", "authenticated";

CREATE TABLE "public"."detalle_pedido" (
  "id_detalle_pedido" bigint        GENERATED ALWAYS AS IDENTITY NOT NULL,
  "id_pedido"         bigint        NOT NULL,
  "id_producto"       integer,
  "id_menu"           integer,
  "nombre"            text          NOT NULL,
  "cantidad"          integer       NOT NULL,
  "precio_unitario"   numeric(10,2) NOT NULL,
  "btw"               numeric(4,3)  NOT NULL,
  "precio_estimado"   boolean       NOT NULL DEFAULT false,
  "subtotal"          numeric(10,2) GENERATED ALWAYS AS (round(((cantidad)::numeric * precio_unitario), 2)) STORED,
  CONSTRAINT "detalle_pedido_cantidad_check" CHECK ((cantidad > 0)),
  CONSTRAINT "detalle_pedido_pkey" PRIMARY KEY (id_detalle_pedido),
  CONSTRAINT "detalle_pedido_precio_unitario_check" CHECK ((precio_unitario > (0)::numeric)),
  CONSTRAINT "detalle_producto_o_menu" CHECK (((id_producto IS NOT NULL) <> (id_menu IS NOT NULL)))
);

ALTER TABLE "public"."detalle_pedido"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."detalle_pedido" FROM "anon";

CREATE TABLE "public"."domicilio" (
  "id_domicilio"      bigint                 GENERATED ALWAYS AS IDENTITY NOT NULL,
  "id_pedido"         bigint                 NOT NULL,
  "direccion"         text                   NOT NULL,
  "ciudad"            text                   NOT NULL,
  "codigo_postal"     text                   NOT NULL,
  "pais"              text                   NOT NULL DEFAULT 'Países Bajos'::text,
  "fecha_entrega"     date,
  "hora_entrega"      time without time zone,
  "costo_envio"       numeric(10,2)          NOT NULL DEFAULT 0,
  "observaciones"     text,
  "id_estado_entrega" smallint               NOT NULL DEFAULT 1,
  CONSTRAINT "domicilio_costo_envio_check" CHECK ((costo_envio >= (0)::numeric)),
  CONSTRAINT "domicilio_id_pedido_key" UNIQUE (id_pedido),
  CONSTRAINT "domicilio_pkey" PRIMARY KEY (id_domicilio)
);

ALTER TABLE "public"."domicilio"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."domicilio" FROM "anon";

CREATE TABLE "public"."estado_entrega" (
  "id_estado_entrega" smallint NOT NULL,
  "codigo"            text     NOT NULL,
  "nombre_estado"     text     NOT NULL,
  CONSTRAINT "estado_entrega_codigo_key" UNIQUE (codigo),
  CONSTRAINT "estado_entrega_pkey" PRIMARY KEY (id_estado_entrega)
);

ALTER TABLE "public"."estado_entrega"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."estado_pago" (
  "id_estado_pago" smallint NOT NULL,
  "codigo"         text     NOT NULL,
  "nombre_estado"  text     NOT NULL,
  CONSTRAINT "estado_pago_codigo_key" UNIQUE (codigo),
  CONSTRAINT "estado_pago_pkey" PRIMARY KEY (id_estado_pago)
);

ALTER TABLE "public"."estado_pago"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."estado_pedido" (
  "id_estado_pedido" smallint NOT NULL,
  "codigo"           text     NOT NULL,
  "nombre_estado"    text     NOT NULL,
  CONSTRAINT "estado_pedido_codigo_key" UNIQUE (codigo),
  CONSTRAINT "estado_pedido_pkey" PRIMARY KEY (id_estado_pedido)
);

ALTER TABLE "public"."estado_pedido"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."info_usuario" (
  "id_info_usuario" bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  "id_usuario"      uuid                     NOT NULL,
  "nombre"          text                     NOT NULL DEFAULT ''::text,
  "apellido"        text                     NOT NULL DEFAULT ''::text,
  "email"           text                     NOT NULL DEFAULT ''::text,
  "telefono"        text,
  "updated_at"      timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "info_usuario_id_usuario_key" UNIQUE (id_usuario),
  CONSTRAINT "info_usuario_pkey" PRIMARY KEY (id_info_usuario)
);

ALTER TABLE "public"."info_usuario"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."info_usuario" FROM "anon";

CREATE TABLE "public"."menu_ingrediente" (
  "id_menu_ingrediente" integer       GENERATED ALWAYS AS IDENTITY NOT NULL,
  "id_menu"             integer       NOT NULL,
  "id_producto"         integer       NOT NULL,
  "cantidad_requerida"  numeric(12,3) NOT NULL,
  CONSTRAINT "menu_ingrediente_cantidad_requerida_check" CHECK ((cantidad_requerida > (0)::numeric)),
  CONSTRAINT "menu_ingrediente_id_menu_id_producto_key" UNIQUE (id_menu, id_producto),
  CONSTRAINT "menu_ingrediente_pkey" PRIMARY KEY (id_menu_ingrediente)
);

ALTER TABLE "public"."menu_ingrediente"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."menu_ingrediente" FROM "anon";

CREATE TABLE "public"."menu" (
  "id_menu"         integer       GENERATED ALWAYS AS IDENTITY NOT NULL,
  "slug"            text          NOT NULL,
  "nombre"          text          NOT NULL,
  "descripcion"     text,
  "precio"          numeric(10,2) NOT NULL,
  "precio_estimado" boolean       NOT NULL DEFAULT false,
  "btw"             numeric(4,3)  NOT NULL DEFAULT 0.090,
  CONSTRAINT "menu_btw_check" CHECK (((btw >= (0)::numeric) AND (btw < (1)::numeric))),
  CONSTRAINT "menu_pkey" PRIMARY KEY (id_menu),
  CONSTRAINT "menu_precio_check" CHECK ((precio > (0)::numeric)),
  CONSTRAINT "menu_slug_check" CHECK ((slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'::text)),
  CONSTRAINT "menu_slug_key" UNIQUE (slug)
);

ALTER TABLE "public"."menu"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."metodo_pago" (
  "id_metodo_pago" smallint NOT NULL,
  "codigo"         text     NOT NULL,
  "nombre_metodo"  text     NOT NULL,
  CONSTRAINT "metodo_pago_codigo_key" UNIQUE (codigo),
  CONSTRAINT "metodo_pago_pkey" PRIMARY KEY (id_metodo_pago)
);

ALTER TABLE "public"."metodo_pago"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."movimiento_inventario" (
  "id_movimiento"      bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  "id_producto"        integer                  NOT NULL,
  "id_tipo_movimiento" smallint                 NOT NULL,
  "id_usuario"         uuid,
  "id_pedido"          bigint,
  "cantidad"           numeric(12,3)            NOT NULL,
  "stock_resultante"   numeric(12,3)            NOT NULL,
  "nota"               text,
  "fecha"              timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "movimiento_inventario_cantidad_check" CHECK ((cantidad <> (0)::numeric)),
  CONSTRAINT "movimiento_inventario_pkey" PRIMARY KEY (id_movimiento)
);

ALTER TABLE "public"."movimiento_inventario"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."movimiento_inventario" FROM "anon";

CREATE TABLE "public"."pago" (
  "id_pago"                bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  "id_pedido"              bigint                   NOT NULL,
  "id_metodo_pago"         smallint,
  "id_estado_pago"         smallint                 NOT NULL DEFAULT 1,
  "fecha_pago"             timestamp with time zone,
  "monto"                  numeric(10,2)            NOT NULL,
  "referencia_transaccion" text,
  "checkout_url"           text,
  "created_at"             timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"             timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "pago_monto_check" CHECK ((monto > (0)::numeric)),
  CONSTRAINT "pago_pkey" PRIMARY KEY (id_pago),
  CONSTRAINT "pago_referencia_transaccion_key" UNIQUE (referencia_transaccion)
);

ALTER TABLE "public"."pago"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."pago" FROM "anon";

CREATE TABLE "public"."pedido_historial" (
  "id_historial"       bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  "id_pedido"          bigint                   NOT NULL,
  "id_estado_anterior" smallint,
  "id_estado_nuevo"    smallint                 NOT NULL,
  "id_usuario"         uuid,
  "fecha"              timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "pedido_historial_pkey" PRIMARY KEY (id_historial)
);

ALTER TABLE "public"."pedido_historial"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."pedido_historial" FROM "anon";

CREATE TABLE "public"."pedido" (
  "id_pedido"        bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  "codigo"           text                     NOT NULL,
  "id_info_usuario"  bigint,
  "id_estado_pedido" smallint                 NOT NULL DEFAULT 1,
  "fecha_pedido"     timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "pedido_codigo_key" UNIQUE (codigo),
  CONSTRAINT "pedido_pkey" PRIMARY KEY (id_pedido)
);

ALTER TABLE "public"."pedido"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."pedido" FROM "anon";

CREATE TABLE "public"."producto" (
  "id_producto"     integer       GENERATED ALWAYS AS IDENTITY NOT NULL,
  "slug"            text          NOT NULL,
  "id_categoria"    smallint,
  "nombre"          text          NOT NULL,
  "descripcion"     text,
  "precio"          numeric(10,2) NOT NULL DEFAULT 0,
  "precio_estimado" boolean       NOT NULL DEFAULT false,
  "btw"             numeric(4,3)  NOT NULL DEFAULT 0.090,
  "stock"           numeric(12,3),
  "stock_minimo"    numeric(12,3) NOT NULL DEFAULT 5,
  "unidad_medida"   text          NOT NULL DEFAULT 'unidad'::text,
  CONSTRAINT "producto_btw_check" CHECK (((btw >= (0)::numeric) AND (btw < (1)::numeric))),
  CONSTRAINT "producto_pkey" PRIMARY KEY (id_producto),
  CONSTRAINT "producto_precio_check" CHECK ((precio >= (0)::numeric)),
  CONSTRAINT "producto_slug_check" CHECK ((slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'::text)),
  CONSTRAINT "producto_slug_key" UNIQUE (slug),
  CONSTRAINT "producto_stock_check" CHECK (((stock IS NULL) OR (stock >= (0)::numeric))),
  CONSTRAINT "producto_stock_minimo_check" CHECK ((stock_minimo >= (0)::numeric))
);

ALTER TABLE "public"."producto"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."rol" (
  "id_rol"     smallint NOT NULL,
  "codigo"     text     NOT NULL,
  "nombre_rol" text     NOT NULL,
  CONSTRAINT "rol_codigo_key" UNIQUE (codigo),
  CONSTRAINT "rol_pkey" PRIMARY KEY (id_rol)
);

ALTER TABLE "public"."rol"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."sede" (
  "id_sede"       integer                  GENERATED ALWAYS AS IDENTITY NOT NULL,
  "slug"          text                     NOT NULL,
  "nombre"        text                     NOT NULL,
  "direccion"     text                     NOT NULL,
  "codigo_postal" text,
  "ciudad"        text                     NOT NULL,
  "pais"          text                     NOT NULL DEFAULT 'Países Bajos'::text,
  "telefono"      text,
  "recoger"       boolean                  NOT NULL DEFAULT true,
  "activa"        boolean                  NOT NULL DEFAULT true,
  "created_at"    timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "sede_pkey" PRIMARY KEY (id_sede),
  CONSTRAINT "sede_slug_key" UNIQUE (slug)
);

ALTER TABLE "public"."sede"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."tipo_movimiento" (
  "id_tipo_movimiento" smallint NOT NULL,
  "codigo"             text     NOT NULL,
  "nombre_tipo"        text     NOT NULL,
  CONSTRAINT "tipo_movimiento_codigo_key" UNIQUE (codigo),
  CONSTRAINT "tipo_movimiento_pkey" PRIMARY KEY (id_tipo_movimiento)
);

ALTER TABLE "public"."tipo_movimiento"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."usuario" (
  "id"             uuid                     NOT NULL,
  "nombre_usuario" text                     NOT NULL,
  "id_rol"         smallint                 NOT NULL DEFAULT 1,
  "created_at"     timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "usuario_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."usuario"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."usuario" FROM "anon";

CREATE TYPE "public"."dia_especial" AS ENUM (
  'sabado',
  'domingo'
);

CREATE TYPE "public"."estado_catalogo" AS ENUM (
  'activo',
  'inactivo',
  'agotado'
);

ALTER TABLE "public"."menu"
  ADD COLUMN "estado" public.estado_catalogo NOT NULL DEFAULT 'activo'::public.estado_catalogo;

ALTER TABLE "public"."menu"
  ADD COLUMN "bajo_reserva" boolean NOT NULL DEFAULT false;

ALTER TABLE "public"."menu"
  ADD COLUMN "dias" public.dia_especial[] NOT NULL DEFAULT '{}'::public.dia_especial[];

ALTER TABLE "public"."menu"
  ADD COLUMN "imagen" text;

ALTER TABLE "public"."menu"
  ADD COLUMN "orden" integer NOT NULL DEFAULT 0;

ALTER TABLE "public"."menu"
  ADD COLUMN "created_at" timestamp WITH time zone NOT NULL DEFAULT now();

ALTER TABLE "public"."menu"
  ADD COLUMN "updated_at" timestamp WITH time zone NOT NULL DEFAULT now();

ALTER TABLE "public"."producto"
  ADD COLUMN "estado" public.estado_catalogo NOT NULL DEFAULT 'activo'::public.estado_catalogo;

ALTER TABLE "public"."producto"
  ADD COLUMN "vendible" boolean NOT NULL DEFAULT true;

ALTER TABLE "public"."producto"
  ADD COLUMN "imagen" text;

ALTER TABLE "public"."producto"
  ADD COLUMN "orden" integer NOT NULL DEFAULT 0;

ALTER TABLE "public"."producto"
  ADD COLUMN "created_at" timestamp WITH time zone NOT NULL DEFAULT now();

ALTER TABLE "public"."producto"
  ADD COLUMN "updated_at" timestamp WITH time zone NOT NULL DEFAULT now();

CREATE TYPE "public"."tipo_entrega" AS ENUM (
  'recoger',
  'domicilio'
);

CREATE TYPE "public"."tipo_pedido" AS ENUM (
  'normal',
  'catering'
);

ALTER TABLE "public"."pedido"
  ADD COLUMN "tipo_pedido" public.tipo_pedido NOT NULL DEFAULT 'normal'::public.tipo_pedido;

ALTER TABLE "public"."pedido"
  ADD COLUMN "tipo_entrega" public.tipo_entrega NOT NULL;

ALTER TABLE "public"."pedido"
  ADD COLUMN "id_sede" integer;

ALTER TABLE "public"."pedido"
  ADD COLUMN "fecha_evento" timestamp WITH time zone;

ALTER TABLE "public"."pedido"
  ADD COLUMN "numero_personas" integer;

ALTER TABLE "public"."pedido"
  ADD COLUMN "tipo_evento" text;

ALTER TABLE "public"."pedido"
  ADD COLUMN "ubicacion_evento" text;

ALTER TABLE "public"."pedido"
  ADD COLUMN "nombre_contacto" text NOT NULL;

ALTER TABLE "public"."pedido"
  ADD COLUMN "email_contacto" text NOT NULL;

ALTER TABLE "public"."pedido"
  ADD COLUMN "telefono_contacto" text;

ALTER TABLE "public"."pedido"
  ADD COLUMN "notas" text;

ALTER TABLE "public"."pedido"
  ADD COLUMN "notas_internas" text;

ALTER TABLE "public"."pedido"
  ADD COLUMN "subtotal" numeric(10,2) NOT NULL;

ALTER TABLE "public"."pedido"
  ADD COLUMN "base" numeric(10,2) NOT NULL;

ALTER TABLE "public"."pedido"
  ADD COLUMN "iva" numeric(10,2) NOT NULL;

ALTER TABLE "public"."pedido"
  ADD COLUMN "total" numeric(10,2) NOT NULL;

ALTER TABLE "public"."pedido"
  ADD COLUMN "hay_precio_estimado" boolean NOT NULL DEFAULT false;

ALTER TABLE "public"."pedido"
  ADD COLUMN "updated_at" timestamp WITH time zone NOT NULL DEFAULT now();

CREATE OR REPLACE FUNCTION public.admin_ajustar_stock (
  p_id_producto integer,
  p_cantidad    numeric,
  p_tipo        text    DEFAULT 'ajuste'::text,
  p_nota        text    DEFAULT NULL::text
)
  RETURNS public.producto
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
declare
  v_prod public.producto;
begin
  if not public.es_admin() then
    raise exception 'Solo la administradora puede ajustar el stock';
  end if;
  if p_tipo not in ('compra', 'merma', 'ajuste') then
    raise exception 'Tipo de movimiento no válido: % (usa compra, merma o ajuste)', p_tipo;
  end if;
  if p_cantidad is null or p_cantidad = 0 then
    raise exception 'El ajuste no puede ser 0';
  end if;

  perform set_config('paisabor.tipo_mov', p_tipo, true);
  perform set_config('paisabor.nota', coalesce(p_nota, ''), true);
  begin
    update public.producto set stock = stock + p_cantidad
    where id_producto = p_id_producto and stock is not null
    returning * into v_prod;
  exception when check_violation then
    perform set_config('paisabor.tipo_mov', '', true);
    perform set_config('paisabor.nota', '', true);
    raise exception 'El stock no puede quedar negativo';
  end;
  perform set_config('paisabor.tipo_mov', '', true);
  perform set_config('paisabor.nota', '', true);

  -- (no usar FOUND aquí: PERFORM lo reinicia)
  if v_prod.id_producto is null then
    raise exception 'Ese producto no tiene control de stock (actívalo primero en el inventario)';
  end if;
  return v_prod;
end $function$;

REVOKE ALL ON FUNCTION "public"."admin_ajustar_stock"(integer, numeric, text, text) FROM PUBLIC, "anon";

CREATE OR REPLACE FUNCTION public.calcular_costo_envio (
  p_codigo_postal text DEFAULT NULL::text
)
  RETURNS numeric
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
  select coalesce((select (valor #>> '{}')::numeric from public.configuracion where clave = 'costo_envio_domicilio'), 0)
$function$;

REVOKE ALL ON FUNCTION "public"."calcular_costo_envio"(text) FROM PUBLIC, "anon";

CREATE OR REPLACE FUNCTION public.calcular_insumos (
  p_id_menu  integer,
  p_personas integer
)
  RETURNS TABLE (
    id_producto   integer,
    nombre        text,
    cantidad      numeric,
    unidad_medida text
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
  select p.id_producto, p.nombre, mi.cantidad_requerida * p_personas, p.unidad_medida
  from public.menu_ingrediente mi
  join public.producto p on p.id_producto = mi.id_producto
  where mi.id_menu = p_id_menu and public.es_admin()
  order by p.nombre
$function$;

REVOKE ALL ON FUNCTION "public"."calcular_insumos"(integer, integer) FROM PUBLIC, "anon";

CREATE OR REPLACE FUNCTION public.cancelar_pedido (
  p_id_pedido bigint
)
  RETURNS public.pedido
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
declare
  v_pedido public.pedido;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión';
  end if;
  update public.pedido set id_estado_pedido = 7
  where id_pedido = p_id_pedido
    and id_info_usuario = public.mi_info_usuario_id()
    and id_estado_pedido = 1
  returning * into v_pedido;
  if not found then
    raise exception 'Solo puedes cancelar tus pedidos que estén pendientes';
  end if;
  return v_pedido;
end $function$;

REVOKE ALL ON FUNCTION "public"."cancelar_pedido"(bigint) FROM PUBLIC, "anon";

CREATE OR REPLACE FUNCTION public.codigo_estado_pedido (
  p_id smallint
)
  RETURNS text
  LANGUAGE sql
  STABLE
  AS $function$
  select codigo from public.estado_pedido where id_estado_pedido = p_id
$function$;

CREATE OR REPLACE FUNCTION public.crear_pedido (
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
  RETURNS public.pedido
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
declare
  v_uid    uuid := auth.uid();
  v_info   public.info_usuario;
  v_tot    record;
  v_envio  numeric(10,2) := 0;
  v_sede   integer := p_id_sede;
  v_nombre text;
  v_email  text;
  v_pedido public.pedido;
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión para hacer un pedido';
  end if;
  select * into v_info from public.info_usuario where id_usuario = v_uid;

  v_nombre := nullif(btrim(coalesce(p_nombre, btrim(v_info.nombre || ' ' || v_info.apellido))), '');
  v_email  := nullif(btrim(coalesce(p_email, v_info.email)), '');
  if v_nombre is null or v_email is null then
    raise exception 'Faltan el nombre o el correo de contacto';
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

REVOKE ALL ON FUNCTION "public"."crear_pedido"(jsonb, public.tipo_entrega, integer, text, text, text, text, text, text, date, time WITHOUT time zone, text) FROM PUBLIC, "anon";

CREATE OR REPLACE FUNCTION public.crear_pedido_catering (
  p_items            jsonb,
  p_tipo_evento      text,
  p_numero_personas  integer,
  p_fecha_evento     timestamp with time zone,
  p_ubicacion_evento text,
  p_nombre           text,
  p_email            text,
  p_telefono         text                     DEFAULT NULL::text,
  p_notas            text                     DEFAULT NULL::text,
  p_tipo_entrega     public.tipo_entrega      DEFAULT 'domicilio'::public.tipo_entrega
)
  RETURNS public.pedido
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
declare
  v_info   bigint := public.mi_info_usuario_id();
  v_tot    record;
  v_sede   integer;
  v_pedido public.pedido;
begin
  if nullif(btrim(p_tipo_evento), '') is null
     or nullif(btrim(p_ubicacion_evento), '') is null
     or nullif(btrim(p_nombre), '') is null then
    raise exception 'Faltan datos obligatorios de la reserva';
  end if;
  if p_email is null or p_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'El correo no es válido';
  end if;
  if p_numero_personas is null or p_numero_personas < 1 then
    raise exception 'El número de personas debe ser al menos 1';
  end if;
  if p_fecha_evento is null
     or (p_fecha_evento at time zone 'Europe/Amsterdam')::date <= (now() at time zone 'Europe/Amsterdam')::date then
    raise exception 'La fecha del evento debe ser futura';
  end if;

  select * into v_tot from public.totalizar_items(p_items, false);

  if p_tipo_entrega = 'recoger' then
    select id_sede into v_sede from public.sede where activa and recoger order by id_sede limit 1;
  end if;

  insert into public.pedido (
    codigo, id_info_usuario, tipo_pedido, tipo_entrega, id_sede,
    fecha_evento, numero_personas, tipo_evento, ubicacion_evento,
    nombre_contacto, email_contacto, telefono_contacto, notas,
    subtotal, base, iva, total, hay_precio_estimado
  ) values (
    public.siguiente_codigo('catering', 'RES'), v_info, 'catering', p_tipo_entrega, v_sede,
    p_fecha_evento, p_numero_personas, btrim(p_tipo_evento), btrim(p_ubicacion_evento),
    btrim(p_nombre), lower(btrim(p_email)), nullif(btrim(p_telefono), ''), nullif(btrim(p_notas), ''),
    v_tot.subtotal, v_tot.base, v_tot.iva, v_tot.subtotal, v_tot.hay_estimado
  ) returning * into v_pedido;

  perform public.insertar_detalle(v_pedido.id_pedido, p_items);
  if (select sum(subtotal) from public.detalle_pedido where id_pedido = v_pedido.id_pedido) is distinct from v_tot.subtotal then
    raise exception 'Los precios cambiaron mientras hacías la reserva; inténtalo de nuevo';
  end if;

  insert into public.pedido_historial (id_pedido, id_estado_anterior, id_estado_nuevo, id_usuario)
  values (v_pedido.id_pedido, null, 1, auth.uid());

  return v_pedido;
end $function$;

CREATE OR REPLACE FUNCTION public.es_admin()
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
  select exists (
    select 1 from public.usuario u join public.rol r using (id_rol)
    where u.id = auth.uid() and r.codigo = 'administrador'
  )
$function$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
begin
  insert into public.usuario (id, nombre_usuario, id_rol)
  values (new.id, coalesce(new.email, new.id::text), 1);

  insert into public.info_usuario (id_usuario, nombre, apellido, email, telefono)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nombre', ''),
    coalesce(new.raw_user_meta_data ->> 'apellido', ''),
    coalesce(new.email, ''),
    nullif(new.raw_user_meta_data ->> 'telefono', '')
  );
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.insertar_detalle (
  p_id_pedido bigint,
  p_items     jsonb
)
  RETURNS void
  LANGUAGE sql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
  insert into public.detalle_pedido (id_pedido, id_menu, nombre, cantidad, precio_unitario, btw, precio_estimado)
  select p_id_pedido, m.id_menu, m.nombre, n.cantidad, m.precio, m.btw, m.precio_estimado
  from public.normalizar_items(p_items) n join public.menu m on n.tipo = 'menu' and m.slug = n.slug;

  insert into public.detalle_pedido (id_pedido, id_producto, nombre, cantidad, precio_unitario, btw, precio_estimado)
  select p_id_pedido, pr.id_producto, pr.nombre, n.cantidad, pr.precio, pr.btw, pr.precio_estimado
  from public.normalizar_items(p_items) n join public.producto pr on n.tipo = 'producto' and pr.slug = n.slug and pr.vendible;
$function$;

REVOKE ALL ON FUNCTION "public"."insertar_detalle"(bigint, jsonb) FROM PUBLIC, "anon", "authenticated";

CREATE OR REPLACE FUNCTION public.mi_info_usuario_id()
  RETURNS bigint
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
  select id_info_usuario from public.info_usuario where id_usuario = auth.uid()
$function$;

CREATE OR REPLACE FUNCTION public.normalizar_items (
  p_items jsonb
)
  RETURNS TABLE (
    tipo     text,
    slug     text,
    cantidad integer
  )
  LANGUAGE sql
  IMMUTABLE
  AS $function$
  select e ->> 'tipo', e ->> 'slug', sum((e ->> 'cantidad')::integer)::integer
  from jsonb_array_elements(p_items) e
  group by 1, 2
$function$;

REVOKE ALL ON FUNCTION "public"."normalizar_items"(jsonb) FROM PUBLIC, "anon", "authenticated";

CREATE OR REPLACE FUNCTION public.obtener_pedido_publico (
  p_codigo text,
  p_email  text
)
  RETURNS jsonb
  LANGUAGE plpgsql
  STABLE
  SECURITY DEFINER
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
         '[]'::jsonb));
end $function$;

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

CREATE OR REPLACE FUNCTION public.producto_estado_por_stock()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  AS $function$
begin
  if new.stock is not null then
    if new.stock = 0 and new.estado = 'activo' then
      new.estado := 'agotado';
    elsif tg_op = 'UPDATE' and new.stock > 0 and old.estado = 'agotado' and new.estado = 'agotado' then
      new.estado := 'activo';
    end if;
  end if;
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.producto_registrar_movimiento()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
declare
  v_delta numeric := coalesce(new.stock, 0) - coalesce(old.stock, 0);
  v_tipo  smallint;
begin
  if new.stock is null or v_delta = 0 then
    return new;
  end if;
  select id_tipo_movimiento into v_tipo from public.tipo_movimiento
  where codigo = coalesce(nullif(current_setting('paisabor.tipo_mov', true), ''), 'ajuste');

  insert into public.movimiento_inventario
    (id_producto, id_tipo_movimiento, id_usuario, id_pedido, cantidad, stock_resultante, nota)
  values (
    new.id_producto, v_tipo, auth.uid(),
    nullif(current_setting('paisabor.id_pedido', true), '')::bigint,
    v_delta, new.stock,
    nullif(current_setting('paisabor.nota', true), '')
  );
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.proteger_usuario()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  AS $function$
begin
  if new.id_rol is distinct from old.id_rol and auth.uid() is not null and not public.es_admin() then
    raise exception 'No puedes cambiar tu rol';
  end if;
  if new.id is distinct from old.id then
    raise exception 'No se puede cambiar el id del usuario';
  end if;
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.set_updated_at()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  AS $function$
begin
  new.updated_at = now();
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.siguiente_codigo (
  p_tipo    text,
  p_prefijo text
)
  RETURNS text
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
declare
  v_anio integer := extract(year from (now() at time zone 'Europe/Amsterdam'))::integer;
  v_n    integer;
begin
  insert into public.contador (anio, tipo, ultimo) values (v_anio, p_tipo, 1)
  on conflict (anio, tipo) do update set ultimo = public.contador.ultimo + 1
  returning ultimo into v_n;
  return p_prefijo || '-' || v_anio || '-' || lpad(v_n::text, 4, '0');
end $function$;

REVOKE ALL ON FUNCTION "public"."siguiente_codigo"(text, text) FROM PUBLIC, "anon", "authenticated";

CREATE OR REPLACE FUNCTION public.totalizar_items (
  p_items         jsonb,
  p_validar_stock boolean DEFAULT false
)
  RETURNS TABLE (
    subtotal     numeric,
    base         numeric,
    iva          numeric,
    hay_estimado boolean
  )
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
declare
  r      record;
  m      public.menu;
  pr     public.producto;
  v_sub  numeric := 0;
  v_base numeric := 0;
  v_est  boolean := false;
  v_linea numeric;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Debes elegir al menos un producto';
  end if;

  for r in select * from public.normalizar_items(p_items) loop
    if r.cantidad is null or r.cantidad < 1 or r.cantidad > 1000 then
      raise exception 'Cantidad no válida para "%"', r.slug;
    end if;

    if r.tipo = 'menu' then
      select * into m from public.menu where slug = r.slug;
      if not found then raise exception 'El menú "%" no existe', r.slug; end if;
      if m.estado <> 'activo' then raise exception '"%" no está disponible', m.nombre; end if;
      v_linea := m.precio * r.cantidad;
      v_base  := v_base + v_linea / (1 + m.btw);
      v_est   := v_est or m.precio_estimado;
    elsif r.tipo = 'producto' then
      select * into pr from public.producto where slug = r.slug and vendible;
      if not found then raise exception 'El producto "%" no existe', r.slug; end if;
      if pr.estado <> 'activo' then raise exception '"%" no está disponible', pr.nombre; end if;
      if p_validar_stock and pr.stock is not null and r.cantidad > pr.stock then
        raise exception 'No hay suficiente stock de "%" (quedan %)', pr.nombre, trim_scale(pr.stock);
      end if;
      v_linea := pr.precio * r.cantidad;
      v_base  := v_base + v_linea / (1 + pr.btw);
      v_est   := v_est or pr.precio_estimado;
    else
      raise exception 'Tipo de ítem no válido: "%" (usa "menu" o "producto")', r.tipo;
    end if;
    v_sub := v_sub + v_linea;
  end loop;

  subtotal := round(v_sub, 2);
  base := round(v_base, 2);
  iva := subtotal - base;
  hay_estimado := v_est;
  return next;
end $function$;

REVOKE ALL ON FUNCTION "public"."totalizar_items"(jsonb, boolean) FROM PUBLIC, "anon", "authenticated";

CREATE OR REPLACE FUNCTION public.validar_pedido_update()
  RETURNS TRIGGER
  LANGUAGE plpgsql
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
    ) then
      raise exception 'Cambio de estado no permitido: % -> % (pedido para %)', v_old, v_new, new.tipo_entrega;
    end if;
    if v_new = 'enviado' and not exists (select 1 from public.domicilio where id_pedido = new.id_pedido) then
      raise exception 'Registra los datos del domicilio antes de marcar el pedido como enviado';
    end if;
  end if;
  return new;
end $function$;

ALTER TABLE "public"."domicilio"
  ADD CONSTRAINT "domicilio_id_estado_entrega_fkey" FOREIGN KEY (id_estado_entrega) REFERENCES public.estado_entrega(id_estado_entrega);

ALTER TABLE "public"."detalle_pedido"
  ADD CONSTRAINT "detalle_pedido_id_menu_fkey" FOREIGN KEY (id_menu) REFERENCES public.menu(id_menu) ON DELETE RESTRICT;

ALTER TABLE "public"."menu_ingrediente"
  ADD CONSTRAINT "menu_ingrediente_id_menu_fkey" FOREIGN KEY (id_menu) REFERENCES public.menu(id_menu) ON DELETE CASCADE;

ALTER TABLE "public"."pago"
  ADD CONSTRAINT "pago_id_estado_pago_fkey" FOREIGN KEY (id_estado_pago) REFERENCES public.estado_pago(id_estado_pago);

ALTER TABLE "public"."pago"
  ADD CONSTRAINT "pago_id_metodo_pago_fkey" FOREIGN KEY (id_metodo_pago) REFERENCES public.metodo_pago(id_metodo_pago);

ALTER TABLE "public"."pedido"
  ADD CONSTRAINT "pedido_base_check" CHECK ((base >= (0)::numeric));

ALTER TABLE "public"."pedido"
  ADD CONSTRAINT "pedido_catering_coherente"
    CHECK
    ((((tipo_pedido = 'normal'::public.tipo_pedido) AND (fecha_evento IS NULL) AND (numero_personas IS NULL)) OR ((tipo_pedido = 'catering'::public.tipo_pedido) AND (fecha_evento
    IS NOT NULL) AND (numero_personas >= 1))));

ALTER TABLE "public"."pedido"
  ADD CONSTRAINT "pedido_id_estado_pedido_fkey" FOREIGN KEY (id_estado_pedido) REFERENCES public.estado_pedido(id_estado_pedido);

ALTER TABLE "public"."pedido"
  ADD CONSTRAINT "pedido_id_info_usuario_fkey" FOREIGN KEY (id_info_usuario) REFERENCES public.info_usuario(id_info_usuario) ON DELETE SET NULL;

ALTER TABLE "public"."pedido"
  ADD CONSTRAINT "pedido_iva_check" CHECK ((iva >= (0)::numeric));

ALTER TABLE "public"."detalle_pedido"
  ADD CONSTRAINT "detalle_pedido_id_pedido_fkey" FOREIGN KEY (id_pedido) REFERENCES public.pedido(id_pedido) ON DELETE CASCADE;

ALTER TABLE "public"."domicilio"
  ADD CONSTRAINT "domicilio_id_pedido_fkey" FOREIGN KEY (id_pedido) REFERENCES public.pedido(id_pedido) ON DELETE CASCADE;

ALTER TABLE "public"."movimiento_inventario"
  ADD CONSTRAINT "movimiento_inventario_id_pedido_fkey" FOREIGN KEY (id_pedido) REFERENCES public.pedido(id_pedido) ON DELETE SET NULL;

ALTER TABLE "public"."pago"
  ADD CONSTRAINT "pago_id_pedido_fkey" FOREIGN KEY (id_pedido) REFERENCES public.pedido(id_pedido) ON DELETE RESTRICT;

ALTER TABLE "public"."pedido"
  ADD CONSTRAINT "pedido_subtotal_check" CHECK ((subtotal >= (0)::numeric));

ALTER TABLE "public"."pedido"
  ADD CONSTRAINT "pedido_total_check" CHECK ((total >= (0)::numeric));

ALTER TABLE "public"."pedido_historial"
  ADD CONSTRAINT "pedido_historial_id_estado_anterior_fkey" FOREIGN KEY (id_estado_anterior) REFERENCES public.estado_pedido(id_estado_pedido);

ALTER TABLE "public"."pedido_historial"
  ADD CONSTRAINT "pedido_historial_id_estado_nuevo_fkey" FOREIGN KEY (id_estado_nuevo) REFERENCES public.estado_pedido(id_estado_pedido);

ALTER TABLE "public"."pedido_historial"
  ADD CONSTRAINT "pedido_historial_id_pedido_fkey" FOREIGN KEY (id_pedido) REFERENCES public.pedido(id_pedido) ON DELETE CASCADE;

ALTER TABLE "public"."producto"
  ADD CONSTRAINT "producto_id_categoria_fkey" FOREIGN KEY (id_categoria) REFERENCES public.categoria_producto(id_categoria);

ALTER TABLE "public"."detalle_pedido"
  ADD CONSTRAINT "detalle_pedido_id_producto_fkey" FOREIGN KEY (id_producto) REFERENCES public.producto(id_producto) ON DELETE RESTRICT;

ALTER TABLE "public"."menu_ingrediente"
  ADD CONSTRAINT "menu_ingrediente_id_producto_fkey" FOREIGN KEY (id_producto) REFERENCES public.producto(id_producto) ON DELETE RESTRICT;

ALTER TABLE "public"."movimiento_inventario"
  ADD CONSTRAINT "movimiento_inventario_id_producto_fkey" FOREIGN KEY (id_producto) REFERENCES public.producto(id_producto) ON DELETE CASCADE;

ALTER TABLE "public"."producto"
  ADD CONSTRAINT "producto_vendible_requiere_precio" CHECK (((NOT vendible) OR ((precio > (0)::numeric) AND (id_categoria IS NOT NULL))));

ALTER TABLE "public"."pedido"
  ADD CONSTRAINT "pedido_id_sede_fkey" FOREIGN KEY (id_sede) REFERENCES public.sede(id_sede);

ALTER TABLE "public"."movimiento_inventario"
  ADD CONSTRAINT "movimiento_inventario_id_tipo_movimiento_fkey" FOREIGN KEY (id_tipo_movimiento) REFERENCES public.tipo_movimiento(id_tipo_movimiento);

ALTER TABLE "public"."usuario"
  ADD CONSTRAINT "usuario_id_fkey" FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE "public"."usuario"
  ADD CONSTRAINT "usuario_id_rol_fkey" FOREIGN KEY (id_rol) REFERENCES public.rol(id_rol);

ALTER TABLE "public"."info_usuario"
  ADD CONSTRAINT "info_usuario_id_usuario_fkey" FOREIGN KEY (id_usuario) REFERENCES public.usuario(id) ON DELETE CASCADE;

CREATE VIEW "public"."v_stock_bajo" WITH (security_invoker=true) AS  SELECT id_producto,
    slug,
    nombre,
    stock,
    stock_minimo,
    unidad_medida
   FROM public.producto
  WHERE ((stock IS NOT NULL) AND (stock <= stock_minimo) AND (estado <> 'inactivo'::public.estado_catalogo) AND public.es_admin());

REVOKE ALL ON TABLE "public"."v_stock_bajo" FROM "anon";

CREATE INDEX detalle_pedido_idx ON public.detalle_pedido USING btree (id_pedido);

CREATE UNIQUE INDEX detalle_unico_menu_idx ON public.detalle_pedido USING btree (id_pedido, id_menu)
  WHERE (id_menu IS NOT NULL);

CREATE UNIQUE INDEX detalle_unico_producto_idx ON public.detalle_pedido USING btree (id_pedido, id_producto)
  WHERE (id_producto IS NOT NULL);

CREATE INDEX movimiento_producto_idx ON public.movimiento_inventario USING btree (id_producto, fecha DESC);

CREATE INDEX pago_pedido_idx ON public.pago USING btree (id_pedido);

CREATE INDEX pedido_estado_idx ON public.pedido USING btree (id_estado_pedido, fecha_pedido DESC);

CREATE INDEX pedido_evento_idx ON public.pedido USING btree (fecha_evento)
  WHERE (tipo_pedido = 'catering'::public.tipo_pedido);

CREATE INDEX pedido_historial_idx ON public.pedido_historial USING btree (id_pedido, fecha);

CREATE INDEX pedido_usuario_idx ON public.pedido USING btree (id_info_usuario, fecha_pedido DESC);

CREATE INDEX producto_categoria_idx ON public.producto USING btree (id_categoria, orden);

CREATE UNIQUE INDEX usuario_nombre_usuario_idx ON public.usuario USING btree (lower(nombre_usuario));

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

CREATE TRIGGER configuracion_updated_at
  BEFORE UPDATE ON public.configuracion
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER info_usuario_updated_at
  BEFORE UPDATE ON public.info_usuario
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER menu_updated_at
  BEFORE UPDATE ON public.menu
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER pago_updated_at
  BEFORE UPDATE ON public.pago
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER pedido_1_validar
  BEFORE UPDATE ON public.pedido
  FOR EACH ROW
  EXECUTE FUNCTION public.validar_pedido_update();

CREATE TRIGGER pedido_2_estado
  AFTER UPDATE ON public.pedido
  FOR EACH ROW
  EXECUTE FUNCTION public.pedido_estado_cambiado();

CREATE TRIGGER pedido_updated_at
  BEFORE UPDATE ON public.pedido
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER producto_1_estado
  BEFORE INSERT OR UPDATE ON public.producto
  FOR EACH ROW
  EXECUTE FUNCTION public.producto_estado_por_stock();

CREATE TRIGGER producto_2_movimiento
  AFTER UPDATE OF stock ON public.producto
  FOR EACH ROW
  EXECUTE FUNCTION public.producto_registrar_movimiento();

CREATE TRIGGER producto_updated_at
  BEFORE UPDATE ON public.producto
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER usuario_proteger
  BEFORE UPDATE ON public.usuario
  FOR EACH ROW
  EXECUTE FUNCTION public.proteger_usuario();

CREATE POLICY "categoria_admin" ON "public"."categoria_producto"
  FOR ALL
  TO PUBLIC
  USING (public.es_admin())
  WITH CHECK (public.es_admin());

CREATE POLICY "categoria_select" ON "public"."categoria_producto"
  FOR SELECT
  TO PUBLIC
  USING (true);

CREATE POLICY "configuracion_admin" ON "public"."configuracion"
  FOR ALL
  TO PUBLIC
  USING (public.es_admin())
  WITH CHECK (public.es_admin());

CREATE POLICY "configuracion_select" ON "public"."configuracion"
  FOR SELECT
  TO PUBLIC
  USING (true);

CREATE POLICY "detalle_select" ON "public"."detalle_pedido"
  FOR SELECT
  TO PUBLIC
  USING ((public.es_admin() OR (EXISTS ( SELECT 1
   FROM public.pedido p
  WHERE ((p.id_pedido = detalle_pedido.id_pedido) AND (p.id_info_usuario = public.mi_info_usuario_id()))))));

CREATE POLICY "domicilio_admin" ON "public"."domicilio"
  FOR ALL
  TO PUBLIC
  USING (public.es_admin())
  WITH CHECK (public.es_admin());

CREATE POLICY "domicilio_select" ON "public"."domicilio"
  FOR SELECT
  TO PUBLIC
  USING ((public.es_admin() OR (EXISTS ( SELECT 1
   FROM public.pedido p
  WHERE ((p.id_pedido = domicilio.id_pedido) AND (p.id_info_usuario = public.mi_info_usuario_id()))))));

CREATE POLICY "estado_entrega_select" ON "public"."estado_entrega"
  FOR SELECT
  TO PUBLIC
  USING (true);

CREATE POLICY "estado_pago_select" ON "public"."estado_pago"
  FOR SELECT
  TO PUBLIC
  USING (true);

CREATE POLICY "estado_pedido_select" ON "public"."estado_pedido"
  FOR SELECT
  TO PUBLIC
  USING (true);

CREATE POLICY "info_usuario_select" ON "public"."info_usuario"
  FOR SELECT
  TO PUBLIC
  USING (((id_usuario = auth.uid()) OR public.es_admin()));

CREATE POLICY "info_usuario_update" ON "public"."info_usuario"
  FOR UPDATE
  TO PUBLIC
  USING (((id_usuario = auth.uid()) OR public.es_admin()))
  WITH CHECK (((id_usuario = auth.uid()) OR public.es_admin()));

CREATE POLICY "menu_admin" ON "public"."menu"
  FOR ALL
  TO PUBLIC
  USING (public.es_admin())
  WITH CHECK (public.es_admin());

CREATE POLICY "menu_select" ON "public"."menu"
  FOR SELECT
  TO PUBLIC
  USING (((estado <> 'inactivo'::public.estado_catalogo) OR public.es_admin()));

CREATE POLICY "menu_ingrediente_admin" ON "public"."menu_ingrediente"
  FOR ALL
  TO PUBLIC
  USING (public.es_admin())
  WITH CHECK (public.es_admin());

CREATE POLICY "metodo_pago_select" ON "public"."metodo_pago"
  FOR SELECT
  TO PUBLIC
  USING (true);

CREATE POLICY "movimiento_admin_select" ON "public"."movimiento_inventario"
  FOR SELECT
  TO PUBLIC
  USING (public.es_admin());

CREATE POLICY "pago_select" ON "public"."pago"
  FOR SELECT
  TO PUBLIC
  USING ((public.es_admin() OR (EXISTS ( SELECT 1
   FROM public.pedido p
  WHERE ((p.id_pedido = pago.id_pedido) AND (p.id_info_usuario = public.mi_info_usuario_id()))))));

CREATE POLICY "pedido_admin_update" ON "public"."pedido"
  FOR UPDATE
  TO PUBLIC
  USING (public.es_admin())
  WITH CHECK (public.es_admin());

CREATE POLICY "pedido_select" ON "public"."pedido"
  FOR SELECT
  TO PUBLIC
  USING (((id_info_usuario = public.mi_info_usuario_id()) OR public.es_admin()));

CREATE POLICY "historial_select" ON "public"."pedido_historial"
  FOR SELECT
  TO PUBLIC
  USING ((public.es_admin() OR (EXISTS ( SELECT 1
   FROM public.pedido p
  WHERE ((p.id_pedido = pedido_historial.id_pedido) AND (p.id_info_usuario = public.mi_info_usuario_id()))))));

CREATE POLICY "producto_admin" ON "public"."producto"
  FOR ALL
  TO PUBLIC
  USING (public.es_admin())
  WITH CHECK (public.es_admin());

CREATE POLICY "producto_select" ON "public"."producto"
  FOR SELECT
  TO PUBLIC
  USING ((((estado <> 'inactivo'::public.estado_catalogo) AND vendible) OR public.es_admin()));

CREATE POLICY "rol_select" ON "public"."rol"
  FOR SELECT
  TO PUBLIC
  USING (true);

CREATE POLICY "sede_admin" ON "public"."sede"
  FOR ALL
  TO PUBLIC
  USING (public.es_admin())
  WITH CHECK (public.es_admin());

CREATE POLICY "sede_select" ON "public"."sede"
  FOR SELECT
  TO PUBLIC
  USING ((activa OR public.es_admin()));

CREATE POLICY "tipo_movimiento_select" ON "public"."tipo_movimiento"
  FOR SELECT
  TO PUBLIC
  USING (true);

CREATE POLICY "usuario_admin_update" ON "public"."usuario"
  FOR UPDATE
  TO PUBLIC
  USING (public.es_admin())
  WITH CHECK (public.es_admin());

CREATE POLICY "usuario_select" ON "public"."usuario"
  FOR SELECT
  TO PUBLIC
  USING (((id = auth.uid()) OR public.es_admin()));

GRANT EXECUTE ON FUNCTION "public"."admin_ajustar_stock"(integer, numeric, text, text) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."admin_ajustar_stock"(integer, numeric, text, text) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."admin_ajustar_stock"(integer, numeric, text, text) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."admin_ajustar_stock"(integer, numeric, text, text) TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."calcular_costo_envio"(text) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."calcular_costo_envio"(text) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."calcular_costo_envio"(text) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."calcular_costo_envio"(text) TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."calcular_insumos"(integer, integer) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."calcular_insumos"(integer, integer) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."calcular_insumos"(integer, integer) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."calcular_insumos"(integer, integer) TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."cancelar_pedido"(bigint) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."cancelar_pedido"(bigint) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."cancelar_pedido"(bigint) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."cancelar_pedido"(bigint) TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."codigo_estado_pedido"(smallint) TO PUBLIC, "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."codigo_estado_pedido"(smallint) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."codigo_estado_pedido"(smallint) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."codigo_estado_pedido"(smallint) TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."crear_pedido"(jsonb, public.tipo_entrega, integer, text, text, text, text, text, text, date, time WITHOUT time zone, text) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."crear_pedido"(jsonb, public.tipo_entrega, integer, text, text, text, text, text, text, date, time WITHOUT time zone, text) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."crear_pedido"(jsonb, public.tipo_entrega, integer, text, text, text, text, text, text, date, time WITHOUT time zone, text) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."crear_pedido"(jsonb, public.tipo_entrega, integer, text, text, text, text, text, text, date, time WITHOUT time zone, text) TO "service_role";

REVOKE ALL ON FUNCTION "public"."crear_pedido_catering"(jsonb, text, integer, timestamp WITH time zone, text, text, text, text, text, public.tipo_entrega) FROM PUBLIC;

GRANT EXECUTE
  ON FUNCTION "public"."crear_pedido_catering"(jsonb, text, integer, timestamp WITH time zone, text, text, text, text, text, public.tipo_entrega)
  TO "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."crear_pedido_catering"(jsonb, text, integer, timestamp WITH time zone, text, text, text, text, text, public.tipo_entrega) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."crear_pedido_catering"(jsonb, text, integer, timestamp WITH time zone, text, text, text, text, text, public.tipo_entrega) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."crear_pedido_catering"(jsonb, text, integer, timestamp WITH time zone, text, text, text, text, text, public.tipo_entrega) TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."es_admin"() TO PUBLIC, "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."es_admin"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."es_admin"() TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."es_admin"() TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."handle_new_user"() TO PUBLIC, "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."handle_new_user"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."handle_new_user"() TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."handle_new_user"() TO "service_role";

REVOKE ALL ON FUNCTION "public"."insertar_detalle"(bigint, jsonb) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."insertar_detalle"(bigint, jsonb) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."insertar_detalle"(bigint, jsonb) TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."mi_info_usuario_id"() TO PUBLIC, "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."mi_info_usuario_id"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."mi_info_usuario_id"() TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."mi_info_usuario_id"() TO "service_role";

REVOKE ALL ON FUNCTION "public"."normalizar_items"(jsonb) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."normalizar_items"(jsonb) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."normalizar_items"(jsonb) TO "service_role";

REVOKE ALL ON FUNCTION "public"."obtener_pedido_publico"(text, text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION "public"."obtener_pedido_publico"(text, text) TO "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."obtener_pedido_publico"(text, text) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."obtener_pedido_publico"(text, text) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."obtener_pedido_publico"(text, text) TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."pedido_estado_cambiado"() TO PUBLIC, "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."pedido_estado_cambiado"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."pedido_estado_cambiado"() TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."pedido_estado_cambiado"() TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."producto_estado_por_stock"() TO PUBLIC, "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."producto_estado_por_stock"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."producto_estado_por_stock"() TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."producto_estado_por_stock"() TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."producto_registrar_movimiento"() TO PUBLIC, "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."producto_registrar_movimiento"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."producto_registrar_movimiento"() TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."producto_registrar_movimiento"() TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."proteger_usuario"() TO PUBLIC, "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."proteger_usuario"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."proteger_usuario"() TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."proteger_usuario"() TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."set_updated_at"() TO PUBLIC, "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."set_updated_at"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."set_updated_at"() TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."set_updated_at"() TO "service_role";

REVOKE ALL ON FUNCTION "public"."siguiente_codigo"(text, text) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."siguiente_codigo"(text, text) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."siguiente_codigo"(text, text) TO "service_role";

REVOKE ALL ON FUNCTION "public"."totalizar_items"(jsonb, boolean) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."totalizar_items"(jsonb, boolean) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."totalizar_items"(jsonb, boolean) TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."validar_pedido_update"() TO PUBLIC, "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."validar_pedido_update"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."validar_pedido_update"() TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."validar_pedido_update"() TO "service_role";

REVOKE ALL ON SEQUENCE "public"."categoria_producto_id_categoria_seq" FROM "anon";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."categoria_producto_id_categoria_seq" TO "anon";

REVOKE ALL ON SEQUENCE "public"."categoria_producto_id_categoria_seq" FROM "authenticated";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."categoria_producto_id_categoria_seq" TO "authenticated";

REVOKE ALL ON SEQUENCE "public"."categoria_producto_id_categoria_seq" FROM "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."categoria_producto_id_categoria_seq" TO "postgres";

REVOKE ALL ON SEQUENCE "public"."categoria_producto_id_categoria_seq" FROM "service_role";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."categoria_producto_id_categoria_seq" TO "service_role";

REVOKE ALL ON SEQUENCE "public"."detalle_pedido_id_detalle_pedido_seq" FROM "anon";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."detalle_pedido_id_detalle_pedido_seq" TO "anon";

REVOKE ALL ON SEQUENCE "public"."detalle_pedido_id_detalle_pedido_seq" FROM "authenticated";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."detalle_pedido_id_detalle_pedido_seq" TO "authenticated";

REVOKE ALL ON SEQUENCE "public"."detalle_pedido_id_detalle_pedido_seq" FROM "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."detalle_pedido_id_detalle_pedido_seq" TO "postgres";

REVOKE ALL ON SEQUENCE "public"."detalle_pedido_id_detalle_pedido_seq" FROM "service_role";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."detalle_pedido_id_detalle_pedido_seq" TO "service_role";

REVOKE ALL ON SEQUENCE "public"."domicilio_id_domicilio_seq" FROM "anon";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."domicilio_id_domicilio_seq" TO "anon";

REVOKE ALL ON SEQUENCE "public"."domicilio_id_domicilio_seq" FROM "authenticated";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."domicilio_id_domicilio_seq" TO "authenticated";

REVOKE ALL ON SEQUENCE "public"."domicilio_id_domicilio_seq" FROM "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."domicilio_id_domicilio_seq" TO "postgres";

REVOKE ALL ON SEQUENCE "public"."domicilio_id_domicilio_seq" FROM "service_role";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."domicilio_id_domicilio_seq" TO "service_role";

REVOKE ALL ON SEQUENCE "public"."info_usuario_id_info_usuario_seq" FROM "anon";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."info_usuario_id_info_usuario_seq" TO "anon";

REVOKE ALL ON SEQUENCE "public"."info_usuario_id_info_usuario_seq" FROM "authenticated";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."info_usuario_id_info_usuario_seq" TO "authenticated";

REVOKE ALL ON SEQUENCE "public"."info_usuario_id_info_usuario_seq" FROM "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."info_usuario_id_info_usuario_seq" TO "postgres";

REVOKE ALL ON SEQUENCE "public"."info_usuario_id_info_usuario_seq" FROM "service_role";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."info_usuario_id_info_usuario_seq" TO "service_role";

REVOKE ALL ON SEQUENCE "public"."menu_id_menu_seq" FROM "anon";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."menu_id_menu_seq" TO "anon";

REVOKE ALL ON SEQUENCE "public"."menu_id_menu_seq" FROM "authenticated";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."menu_id_menu_seq" TO "authenticated";

REVOKE ALL ON SEQUENCE "public"."menu_id_menu_seq" FROM "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."menu_id_menu_seq" TO "postgres";

REVOKE ALL ON SEQUENCE "public"."menu_id_menu_seq" FROM "service_role";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."menu_id_menu_seq" TO "service_role";

REVOKE ALL ON SEQUENCE "public"."menu_ingrediente_id_menu_ingrediente_seq" FROM "anon";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."menu_ingrediente_id_menu_ingrediente_seq" TO "anon";

REVOKE ALL ON SEQUENCE "public"."menu_ingrediente_id_menu_ingrediente_seq" FROM "authenticated";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."menu_ingrediente_id_menu_ingrediente_seq" TO "authenticated";

REVOKE ALL ON SEQUENCE "public"."menu_ingrediente_id_menu_ingrediente_seq" FROM "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."menu_ingrediente_id_menu_ingrediente_seq" TO "postgres";

REVOKE ALL ON SEQUENCE "public"."menu_ingrediente_id_menu_ingrediente_seq" FROM "service_role";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."menu_ingrediente_id_menu_ingrediente_seq" TO "service_role";

REVOKE ALL ON SEQUENCE "public"."movimiento_inventario_id_movimiento_seq" FROM "anon";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."movimiento_inventario_id_movimiento_seq" TO "anon";

REVOKE ALL ON SEQUENCE "public"."movimiento_inventario_id_movimiento_seq" FROM "authenticated";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."movimiento_inventario_id_movimiento_seq" TO "authenticated";

REVOKE ALL ON SEQUENCE "public"."movimiento_inventario_id_movimiento_seq" FROM "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."movimiento_inventario_id_movimiento_seq" TO "postgres";

REVOKE ALL ON SEQUENCE "public"."movimiento_inventario_id_movimiento_seq" FROM "service_role";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."movimiento_inventario_id_movimiento_seq" TO "service_role";

REVOKE ALL ON SEQUENCE "public"."pago_id_pago_seq" FROM "anon";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."pago_id_pago_seq" TO "anon";

REVOKE ALL ON SEQUENCE "public"."pago_id_pago_seq" FROM "authenticated";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."pago_id_pago_seq" TO "authenticated";

REVOKE ALL ON SEQUENCE "public"."pago_id_pago_seq" FROM "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."pago_id_pago_seq" TO "postgres";

REVOKE ALL ON SEQUENCE "public"."pago_id_pago_seq" FROM "service_role";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."pago_id_pago_seq" TO "service_role";

REVOKE ALL ON SEQUENCE "public"."pedido_historial_id_historial_seq" FROM "anon";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."pedido_historial_id_historial_seq" TO "anon";

REVOKE ALL ON SEQUENCE "public"."pedido_historial_id_historial_seq" FROM "authenticated";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."pedido_historial_id_historial_seq" TO "authenticated";

REVOKE ALL ON SEQUENCE "public"."pedido_historial_id_historial_seq" FROM "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."pedido_historial_id_historial_seq" TO "postgres";

REVOKE ALL ON SEQUENCE "public"."pedido_historial_id_historial_seq" FROM "service_role";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."pedido_historial_id_historial_seq" TO "service_role";

REVOKE ALL ON SEQUENCE "public"."pedido_id_pedido_seq" FROM "anon";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."pedido_id_pedido_seq" TO "anon";

REVOKE ALL ON SEQUENCE "public"."pedido_id_pedido_seq" FROM "authenticated";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."pedido_id_pedido_seq" TO "authenticated";

REVOKE ALL ON SEQUENCE "public"."pedido_id_pedido_seq" FROM "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."pedido_id_pedido_seq" TO "postgres";

REVOKE ALL ON SEQUENCE "public"."pedido_id_pedido_seq" FROM "service_role";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."pedido_id_pedido_seq" TO "service_role";

REVOKE ALL ON SEQUENCE "public"."producto_id_producto_seq" FROM "anon";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."producto_id_producto_seq" TO "anon";

REVOKE ALL ON SEQUENCE "public"."producto_id_producto_seq" FROM "authenticated";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."producto_id_producto_seq" TO "authenticated";

REVOKE ALL ON SEQUENCE "public"."producto_id_producto_seq" FROM "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."producto_id_producto_seq" TO "postgres";

REVOKE ALL ON SEQUENCE "public"."producto_id_producto_seq" FROM "service_role";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."producto_id_producto_seq" TO "service_role";

REVOKE ALL ON SEQUENCE "public"."sede_id_sede_seq" FROM "anon";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."sede_id_sede_seq" TO "anon";

REVOKE ALL ON SEQUENCE "public"."sede_id_sede_seq" FROM "authenticated";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."sede_id_sede_seq" TO "authenticated";

REVOKE ALL ON SEQUENCE "public"."sede_id_sede_seq" FROM "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."sede_id_sede_seq" TO "postgres";

REVOKE ALL ON SEQUENCE "public"."sede_id_sede_seq" FROM "service_role";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."sede_id_sede_seq" TO "service_role";

REVOKE ALL ON TABLE "public"."categoria_producto" FROM "anon";

GRANT SELECT ON TABLE "public"."categoria_producto" TO "anon";

REVOKE ALL ON TABLE "public"."categoria_producto" FROM "authenticated";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "public"."categoria_producto" TO "authenticated";

REVOKE ALL ON TABLE "public"."categoria_producto" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."categoria_producto" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."categoria_producto" TO "service_role";

REVOKE ALL ON TABLE "public"."configuracion" FROM "anon";

GRANT SELECT ON TABLE "public"."configuracion" TO "anon";

REVOKE ALL ON TABLE "public"."configuracion" FROM "authenticated";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "public"."configuracion" TO "authenticated";

REVOKE ALL ON TABLE "public"."configuracion" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."configuracion" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."configuracion" TO "service_role";

REVOKE ALL ON TABLE "public"."contador" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."contador" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."contador" TO "service_role";

REVOKE ALL ON TABLE "public"."detalle_pedido" FROM "authenticated";

GRANT SELECT ON TABLE "public"."detalle_pedido" TO "authenticated";

REVOKE ALL ON TABLE "public"."detalle_pedido" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."detalle_pedido" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."detalle_pedido" TO "service_role";

REVOKE ALL ON TABLE "public"."domicilio" FROM "authenticated";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "public"."domicilio" TO "authenticated";

REVOKE ALL ON TABLE "public"."domicilio" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."domicilio" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."domicilio" TO "service_role";

REVOKE ALL ON TABLE "public"."estado_entrega" FROM "anon";

GRANT SELECT ON TABLE "public"."estado_entrega" TO "anon";

REVOKE ALL ON TABLE "public"."estado_entrega" FROM "authenticated";

GRANT SELECT ON TABLE "public"."estado_entrega" TO "authenticated";

REVOKE ALL ON TABLE "public"."estado_entrega" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."estado_entrega" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."estado_entrega" TO "service_role";

REVOKE ALL ON TABLE "public"."estado_pago" FROM "anon";

GRANT SELECT ON TABLE "public"."estado_pago" TO "anon";

REVOKE ALL ON TABLE "public"."estado_pago" FROM "authenticated";

GRANT SELECT ON TABLE "public"."estado_pago" TO "authenticated";

REVOKE ALL ON TABLE "public"."estado_pago" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."estado_pago" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."estado_pago" TO "service_role";

REVOKE ALL ON TABLE "public"."estado_pedido" FROM "anon";

GRANT SELECT ON TABLE "public"."estado_pedido" TO "anon";

REVOKE ALL ON TABLE "public"."estado_pedido" FROM "authenticated";

GRANT SELECT ON TABLE "public"."estado_pedido" TO "authenticated";

REVOKE ALL ON TABLE "public"."estado_pedido" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."estado_pedido" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."estado_pedido" TO "service_role";

REVOKE ALL ON TABLE "public"."info_usuario" FROM "authenticated";

GRANT SELECT, UPDATE ON TABLE "public"."info_usuario" TO "authenticated";

REVOKE ALL ON TABLE "public"."info_usuario" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."info_usuario" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."info_usuario" TO "service_role";

REVOKE ALL ON TABLE "public"."menu" FROM "anon";

GRANT SELECT ON TABLE "public"."menu" TO "anon";

REVOKE ALL ON TABLE "public"."menu" FROM "authenticated";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "public"."menu" TO "authenticated";

REVOKE ALL ON TABLE "public"."menu" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."menu" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."menu" TO "service_role";

REVOKE ALL ON TABLE "public"."menu_ingrediente" FROM "authenticated";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "public"."menu_ingrediente" TO "authenticated";

REVOKE ALL ON TABLE "public"."menu_ingrediente" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."menu_ingrediente" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."menu_ingrediente" TO "service_role";

REVOKE ALL ON TABLE "public"."metodo_pago" FROM "anon";

GRANT SELECT ON TABLE "public"."metodo_pago" TO "anon";

REVOKE ALL ON TABLE "public"."metodo_pago" FROM "authenticated";

GRANT SELECT ON TABLE "public"."metodo_pago" TO "authenticated";

REVOKE ALL ON TABLE "public"."metodo_pago" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."metodo_pago" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."metodo_pago" TO "service_role";

REVOKE ALL ON TABLE "public"."movimiento_inventario" FROM "authenticated";

GRANT SELECT ON TABLE "public"."movimiento_inventario" TO "authenticated";

REVOKE ALL ON TABLE "public"."movimiento_inventario" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."movimiento_inventario" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."movimiento_inventario" TO "service_role";

REVOKE ALL ON TABLE "public"."pago" FROM "authenticated";

GRANT SELECT ON TABLE "public"."pago" TO "authenticated";

REVOKE ALL ON TABLE "public"."pago" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."pago" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."pago" TO "service_role";

REVOKE ALL ON TABLE "public"."pedido" FROM "authenticated";

GRANT SELECT, UPDATE ON TABLE "public"."pedido" TO "authenticated";

REVOKE ALL ON TABLE "public"."pedido" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."pedido" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."pedido" TO "service_role";

REVOKE ALL ON TABLE "public"."pedido_historial" FROM "authenticated";

GRANT SELECT ON TABLE "public"."pedido_historial" TO "authenticated";

REVOKE ALL ON TABLE "public"."pedido_historial" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."pedido_historial" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."pedido_historial" TO "service_role";

REVOKE ALL ON TABLE "public"."producto" FROM "anon";

GRANT SELECT ON TABLE "public"."producto" TO "anon";

REVOKE ALL ON TABLE "public"."producto" FROM "authenticated";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "public"."producto" TO "authenticated";

REVOKE ALL ON TABLE "public"."producto" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."producto" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."producto" TO "service_role";

REVOKE ALL ON TABLE "public"."rol" FROM "anon";

GRANT SELECT ON TABLE "public"."rol" TO "anon";

REVOKE ALL ON TABLE "public"."rol" FROM "authenticated";

GRANT SELECT ON TABLE "public"."rol" TO "authenticated";

REVOKE ALL ON TABLE "public"."rol" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."rol" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."rol" TO "service_role";

REVOKE ALL ON TABLE "public"."sede" FROM "anon";

GRANT SELECT ON TABLE "public"."sede" TO "anon";

REVOKE ALL ON TABLE "public"."sede" FROM "authenticated";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "public"."sede" TO "authenticated";

REVOKE ALL ON TABLE "public"."sede" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."sede" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."sede" TO "service_role";

REVOKE ALL ON TABLE "public"."tipo_movimiento" FROM "anon";

GRANT SELECT ON TABLE "public"."tipo_movimiento" TO "anon";

REVOKE ALL ON TABLE "public"."tipo_movimiento" FROM "authenticated";

GRANT SELECT ON TABLE "public"."tipo_movimiento" TO "authenticated";

REVOKE ALL ON TABLE "public"."tipo_movimiento" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."tipo_movimiento" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."tipo_movimiento" TO "service_role";

REVOKE ALL ON TABLE "public"."usuario" FROM "authenticated";

GRANT SELECT, UPDATE ON TABLE "public"."usuario" TO "authenticated";

REVOKE ALL ON TABLE "public"."usuario" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."usuario" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."usuario" TO "service_role";

REVOKE ALL ON TABLE "public"."v_stock_bajo" FROM "authenticated";

GRANT SELECT ON TABLE "public"."v_stock_bajo" TO "authenticated";

REVOKE ALL ON TABLE "public"."v_stock_bajo" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."v_stock_bajo" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."v_stock_bajo" TO "service_role";

