-- Verificación de una copia de seguridad de Paisabor (solo lectura).
--
-- Ejecútala en las DOS bases y compara los resultados línea por línea:
--   · base remota: editor SQL del panel de Supabase (pega el contenido de este archivo)
--   · base local restaurada: psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -f docs/sql/verificar-copia.sql
-- Si todo coincide, la copia está completa y se restaura bien. No hay cifras fijas que memorizar:
-- la referencia es siempre la base remota del mismo día.

-- 1. Esquema y permisos
select
  (select count(*) from pg_tables where schemaname = 'public') as tablas,
  (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity) as tablas_con_rls,
  (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public') as funciones,
  (select count(*) from pg_policies where schemaname = 'public') as politicas,
  (select count(*) from pg_trigger t join pg_class c on c.oid = t.tgrelid join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and not t.tgisinternal) as triggers_public,
  (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute')) as funciones_anon,
  (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funciones_authenticated,
  (select count(*) from information_schema.role_table_grants
    where table_schema = 'public' and grantee = 'anon') as permisos_tabla_anon;

-- 2. Datos: filas y huella md5 de cada tabla de public (la huella cambia si cambia cualquier valor)
select
  t.table_name as tabla,
  (xpath('/row/filas/text()', query_to_xml(format(
     'select count(*) as filas from public.%I', t.table_name), false, true, '')))[1]::text::bigint as filas,
  (xpath('/row/huella/text()', query_to_xml(format(
     'select md5(coalesce(string_agg(x::text, %L order by x::text), %L)) as huella from public.%I x',
     E'\n', '', t.table_name), false, true, '')))[1]::text as huella
from information_schema.tables t
where t.table_schema = 'public' and t.table_type = 'BASE TABLE'
order by t.table_name;
