-- 018: short progress videos. A second private bucket, so photos keep their own small size limit. Safe to run more than once.
-- Videos are large and free storage is 1 GB, so each account keeps 6 and the whole app 60 (at most 600 MB).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('videos', 'videos', false, 10485760, array['video/mp4', 'video/quicktime', 'video/webm'])
on conflict (id) do update set public = false, file_size_limit = 10485760, allowed_mime_types = array['video/mp4', 'video/quicktime', 'video/webm'];

create or replace function private.video_room() returns boolean
  language sql stable security definer set search_path = '' as $$
  select count(*) < 60 and count(*) filter (where (storage.foldername(name))[1] = auth.uid()::text) < 6
  from storage.objects where bucket_id = 'videos' $$;
revoke all on function private.video_room() from public, anon;
grant execute on function private.video_room() to authenticated;

drop policy if exists "read own videos" on storage.objects;
drop policy if exists "add own videos" on storage.objects;
drop policy if exists "delete own videos" on storage.objects;
create policy "read own videos" on storage.objects for select to authenticated
  using (bucket_id = 'videos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "add own videos" on storage.objects for insert to authenticated
  with check (bucket_id = 'videos'
    and name ~ ('^' || (select auth.uid())::text || '/(body|skill-[A-Za-z0-9_-]{1,40})/[0-9]{4}-[0-9]{2}-[0-9]{2}-[a-z0-9]{4,20}[.](mp4|mov|webm)$')
    and (select private.video_room()));
create policy "delete own videos" on storage.objects for delete to authenticated
  using (bucket_id = 'videos' and (storage.foldername(name))[1] = (select auth.uid())::text);
