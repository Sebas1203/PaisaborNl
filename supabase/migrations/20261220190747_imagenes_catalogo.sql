-- Imágenes del catálogo (productos y menús) en Supabase Storage.
--
-- Bucket "catalogo":
--   - público para LEER: la tienda muestra las fotos sin sesión (URL pública del objeto);
--   - solo las administradoras (public.es_admin()) pueden subir, cambiar o borrar fotos;
--   - límite de 5 MB por archivo y solo JPEG, PNG o WebP.
-- La URL de cada foto se guarda en producto.imagen / menu.imagen.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('catalogo', 'catalogo', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- El bucket público ya sirve las fotos por su URL; esta política deja además listar y
-- leer los objetos por la API a las administradoras (la necesita, por ejemplo, el reemplazo).
create policy "catalogo: administradoras leen"
  on storage.objects for select to authenticated
  using (bucket_id = 'catalogo' and (select public.es_admin()));

create policy "catalogo: administradoras suben"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'catalogo' and (select public.es_admin()));

create policy "catalogo: administradoras cambian"
  on storage.objects for update to authenticated
  using (bucket_id = 'catalogo' and (select public.es_admin()))
  with check (bucket_id = 'catalogo' and (select public.es_admin()));

create policy "catalogo: administradoras borran"
  on storage.objects for delete to authenticated
  using (bucket_id = 'catalogo' and (select public.es_admin()));
