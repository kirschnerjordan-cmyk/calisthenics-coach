-- 021: saved confirmations, and progress photos for adults only. NOT RUN YET: review it first.
-- Run it before the app version that asks these questions goes live. Until then the app can't save an answer, so flips
-- and heavy lifts stay behind their question, and progress photos stay hidden.
-- Safe to run more than once. It changes no existing data and deletes no photo.

begin;
create schema if not exists private;
grant usage on schema private to authenticated;

-- 1. The wording in force for each question. It matches WAIVERS in src/engine/waivers.ts.
--    When the wording changes, raise the number in both places, and run the new version of this function first.
--    Everyone is then asked again. The rows of the old wording stay as they are.
create or replace function private.confirmation_version(kind text) returns text
  language sql immutable set search_path = '' as $$
  select case kind when 'tricks' then '1' when 'heavy' then '1' when 'photos18' then '1' end $$;
revoke all on function private.confirmation_version(text) from public, anon;
grant execute on function private.confirmation_version(text) to authenticated;

-- 2. One row each time an account agrees to a wording. No age and no date of birth.
create table if not exists public.confirmations (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('tricks', 'heavy', 'photos18')),
  version text not null check (length(version) between 1 and 20),
  agreed_at timestamptz not null default now(),
  primary key (user_id, kind, version)
);
alter table public.confirmations enable row level security;

-- An account may send only the kind and the version. The database fills in who and when, so neither can be made up.
-- There is no right to change or delete a row, and no policy for it. Rows go when the account is deleted.
revoke all on public.confirmations from public, anon, authenticated;
grant select on public.confirmations to authenticated;
grant insert (kind, version) on public.confirmations to authenticated;

drop policy if exists "read own confirmations" on public.confirmations;
drop policy if exists "add own confirmations" on public.confirmations;
create policy "read own confirmations" on public.confirmations for select to authenticated
  using (user_id = (select auth.uid()));
create policy "add own confirmations" on public.confirmations for insert to authenticated
  with check (user_id = (select auth.uid()) and version = private.confirmation_version(kind));

-- 3. Adding a photo now also needs a "photos18" row for the current wording. The other rules are the same as in 017.
--    Looking at and deleting photos is not touched, so everyone keeps both for the photos they already have.
drop policy if exists "add own photos" on storage.objects;
create policy "add own photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos'
    and name ~ ('^' || (select auth.uid())::text || '/(body|skill-[A-Za-z0-9_-]{1,40})/[0-9]{4}-[0-9]{2}-[0-9]{2}-[a-z0-9]{4,20}[.]jpg$')
    and (select private.my_photo_count()) < 60
    and exists (select 1 from public.confirmations c
      where c.user_id = (select auth.uid()) and c.kind = 'photos18' and c.version = private.confirmation_version('photos18')));
commit;

-- The app finds the new table by itself. If it still says it can't save an answer a minute later, run:
--   notify pgrst, 'reload schema';
