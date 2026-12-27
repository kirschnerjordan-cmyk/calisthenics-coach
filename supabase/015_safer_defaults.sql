-- 015: three safety nets from the 27 December 2026 security audit. NOT applied yet: review, then run in the SQL editor.
-- Nothing is open today. Every table has row-level security and was checked. These stop the next mistake from becoming a leak.

-- 1. New tables, functions and sequences start closed. Until now anything created in "public" was opened to signed-out
--    visitors by default, so one table made without row-level security would have been readable by anyone. This is how
--    most leaks in apps on Supabase have happened. After this, a migration has to grant what the app needs, by name.
--    Tables and functions that already exist keep the access they have.
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke execute on functions from anon, authenticated;
alter default privileges for role postgres revoke execute on functions from public;

-- 2. The limit of ten waiting requests per account could be passed by sending many at the same instant, because each one
--    counted before the others were saved. Now one account's requests are handled one after another.
create or replace function public.move_request_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended('move_requests:' || auth.uid()::text, 0));
  new.user_id := auth.uid(); new.status := 'new'; new.created_at := now(); new.name := btrim(new.name);
  if (select count(*) from public.move_requests m where m.user_id = new.user_id and m.status = 'new') >= 10 then
    raise exception 'You have 10 requests waiting. We will get to them first.' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke all on function public.move_request_guard() from public, anon, authenticated;

-- 3. guest_ping can be called by anyone, and looked through the whole table each time. The indexes keep it cheap.
create index if not exists guest_devices_first_seen on public.guest_devices (first_seen);
create index if not exists guest_devices_last_seen on public.guest_devices (last_seen);
