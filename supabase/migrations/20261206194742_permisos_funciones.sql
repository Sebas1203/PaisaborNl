-- Permisos de las funciones de public.
--
-- Arquitectura: la interfaz nunca llama funciones de la base directamente; solo apps/api, que se
-- conecta como service_role. Por eso se quita EXECUTE a PUBLIC, anon y authenticated en todas las
-- funciones de public y se deja a service_role.
--
-- Excepción: es_admin() y mi_info_usuario_id() se usan DENTRO de las políticas RLS, que se evalúan
-- con el rol de quien consulta; sin EXECUTE, cualquier lectura con anon o authenticated fallaría.
-- Son seguras de exponer: SECURITY DEFINER, search_path fijo, sin argumentos y solo devuelven datos
-- del propio usuario (auth.uid()). El aviso de Supabase sobre ellas es intencionado.
--
-- Las funciones de trigger siguen funcionando: PostgreSQL no comprueba EXECUTE al dispararse un
-- trigger. Pero las funciones que un trigger SECURITY INVOKER llama por dentro sí se comprueban:
-- validar_pedido_update() llama a codigo_estado_pedido(), así que un UPDATE directo sobre pedido con
-- la sesión de un usuario (anon o authenticated) falla. Es lo esperado: los cambios de pedidos los
-- hace apps/api con service_role.

do $$
declare
  f regprocedure;
begin
  for f in
    select p.oid::regprocedure
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prokind = 'f'
      -- no tocar funciones que pertenezcan a una extensión
      and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end
$$;

grant execute on function public.es_admin() to anon, authenticated;
grant execute on function public.mi_info_usuario_id() to anon, authenticated;

-- Que las funciones nuevas no nazcan expuestas: sin EXECUTE para anon y authenticated en public, y
-- sin el EXECUTE que PostgreSQL concede a PUBLIC por defecto a las funciones que cree postgres.
alter default privileges for role postgres in schema public revoke execute on functions from anon, authenticated;
alter default privileges for role postgres revoke execute on functions from public;
