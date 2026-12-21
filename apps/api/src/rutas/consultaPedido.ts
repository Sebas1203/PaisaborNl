// Consulta de un pedido de la tienda completo: líneas, datos de entrega, estado del último pago e
// historial de estados. La usan el panel (/admin/pedidos) y «Mis pedidos» (/pedidos); cada ruta añade
// su WHERE. Corre como service_role: el filtro por cliente o por administradora lo pone cada ruta.

// Estado del último pago del pedido (Mollie), o null si no tiene
const ULTIMO_PAGO = `(select ep.codigo from public.pago pa join public.estado_pago ep using (id_estado_pago)
   where pa.id_pedido = p.id_pedido order by pa.created_at desc limit 1)`;

/**
 * conAutor: el historial dice quién hizo cada cambio (solo para el panel). Los cambios sin usuario son
 * del cliente (al crear) o del pago con Mollie (al confirmar).
 */
export function selectPedido({ conAutor }: { conAutor: boolean }) {
  const autor = conAutor
    ? `, 'por', coalesce(nullif(trim(concat_ws(' ', iu.nombre, iu.apellido)), ''),
                       case eh.codigo when 'pendiente' then 'Cliente'
                                      when 'confirmado' then 'Pago con Mollie'
                                      else 'Sistema' end)`
    : '';
  const unirAutor = conAutor ? 'left join public.info_usuario iu on iu.id_usuario = h.id_usuario' : '';
  return `
  select p.id_pedido, p.codigo, e.codigo as estado, p.tipo_pedido, p.tipo_entrega, p.id_info_usuario,
         p.nombre_contacto, p.email_contacto, p.telefono_contacto, p.notas,
         ${conAutor ? 'p.notas_internas,' : ''}
         p.subtotal, p.base, p.iva, p.total, p.hay_precio_estimado, p.fecha_pedido,
         d.direccion, d.codigo_postal, d.ciudad, d.fecha_entrega, d.hora_entrega, d.costo_envio,
         ${ULTIMO_PAGO} as estado_pago,
         coalesce((select jsonb_agg(jsonb_build_object(
                     'nombre', dp.nombre, 'cantidad', dp.cantidad, 'precio_unitario', dp.precio_unitario,
                     'subtotal', dp.subtotal) order by dp.nombre)
                     from public.detalle_pedido dp where dp.id_pedido = p.id_pedido), '[]') as items,
         coalesce((select jsonb_agg(jsonb_build_object('estado', eh.codigo, 'fecha', h.fecha${autor})
                            order by h.fecha, h.id_historial)
                     from public.pedido_historial h
                     join public.estado_pedido eh on eh.id_estado_pedido = h.id_estado_nuevo
                     ${unirAutor}
                    where h.id_pedido = p.id_pedido), '[]') as historial
    from public.pedido p
    join public.estado_pedido e using (id_estado_pedido)
    left join public.domicilio d using (id_pedido)`;
}
