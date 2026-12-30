-- 017: progress photos. A private storage bucket; each account can see, add and delete only its own pictures.
-- Path: <user id>/<body | skill-<skill id>>/<yyyy-mm-dd>-<random>.jpg. Safe to run more than once.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 409600, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = 409600, allowed_mime_types = array['image/jpeg'];

create schema if not exists private;
grant usage on schema private to authenticated;

-- How many pictures the caller already has. A policy can't count its own table directly, so a function does it.
create or replace function private.my_photo_count() returns integer
  language sql stable security definer set search_path = '' as $$
  select count(*)::int from storage.objects where bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text $$;
revoke all on function private.my_photo_count() from public, anon;
grant execute on function private.my_photo_count() to authenticated;

drop policy if exists "read own photos" on storage.objects;
drop policy if exists "add own photos" on storage.objects;
drop policy if exists "delete own photos" on storage.objects;
create policy "read own photos" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "add own photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos'
    and name ~ ('^' || (select auth.uid())::text || '/(body|skill-[A-Za-z0-9_-]{1,40})/[0-9]{4}-[0-9]{2}-[0-9]{2}-[a-z0-9]{4,20}[.]jpg$')
    and (select private.my_photo_count()) < 60);
create policy "delete own photos" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
