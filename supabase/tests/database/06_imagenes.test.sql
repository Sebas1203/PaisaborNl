-- Imágenes del catálogo (Storage): bucket público para leer, solo administradoras escriben.
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

create function pg_temp.usuario(p_id uuid, p_email text, p_admin boolean default false) returns void
language sql as $$
  insert into auth.users (id, email, raw_user_meta_data)
  values (p_id, p_email, '{"nombre": "Prueba", "apellido": "Usuario"}');
  update public.usuario set id_rol = case when p_admin then 2 else 1 end where id = p_id;
$$;
create function pg_temp.como(p_id uuid) returns void
language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    case when p_id is null then '{"role": "anon"}'
         else json_build_object('sub', p_id, 'role', 'authenticated')::text end, true);
end $$;

select pg_temp.usuario('00000000-0000-0000-0000-0000000000c1', 'cliente.uno@example.com');
select pg_temp.usuario('00000000-0000-0000-0000-0000000000a1', 'admin@example.com', true);

-- ── Configuración del bucket ──────────────────────────────────────────────────
select ok((select public from storage.buckets where id = 'catalogo'), 'el bucket catalogo es público (la tienda ve las fotos sin sesión)');
select is((select file_size_limit from storage.buckets where id = 'catalogo'), 5242880::bigint, 'límite de 5 MB por foto');
select is((select allowed_mime_types::text[] from storage.buckets where id = 'catalogo'),
  array['image/jpeg', 'image/png', 'image/webp'], 'solo se aceptan JPEG, PNG y WebP');
select is((select count(*)::int from pg_policies where schemaname = 'storage' and tablename = 'objects'
             and policyname like 'catalogo:%'
             and coalesce(qual, '') || coalesce(with_check, '') like '%es_admin()%'), 4,
  'las 4 políticas del bucket exigen es_admin()');

-- ── Quién puede subir ─────────────────────────────────────────────────────────
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
set local role authenticated;
select lives_ok($$ insert into storage.objects (bucket_id, name) values ('catalogo', 'productos/prueba-admin.jpg') $$,
  'la administradora puede subir una foto');
reset role;

select pg_temp.como('00000000-0000-0000-0000-0000000000c1');
set local role authenticated;
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('catalogo', 'productos/prueba-cliente.jpg') $$,
  '42501', null, 'un cliente no puede subir fotos');
select is_empty($$ update storage.objects set name = 'productos/cambiada.jpg' where bucket_id = 'catalogo' returning 1 $$,
  'un cliente no puede cambiar fotos');
reset role;

select pg_temp.como(null);
set local role anon;
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('catalogo', 'productos/prueba-anon.jpg') $$,
  '42501', null, 'sin sesión no se pueden subir fotos');
reset role;

select * from finish();
rollback;
