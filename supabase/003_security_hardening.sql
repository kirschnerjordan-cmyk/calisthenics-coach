-- Security hardening (22 December 2026).

-- 1. Email ownership must be proven. The old trigger marked every approved address as confirmed, so anyone who
--    knew an approved address could register it. Now the confirmation email decides.
create or replace function public.enforce_allowed_email()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
  if new.email is null or not exists (
    select 1 from public.allowed_emails a where lower(a.email) = lower(new.email)
  ) then
    raise exception 'This app is private. That email is not approved.';
  end if;
  return new;
end;
$$;

-- 2. Admin rights need a listed address whose owner clicked a confirmation link that was really sent.
--    Checked against the live user record, not the token, so it can't be stale. Holds even if auto-confirm is switched on.
create or replace function public.admin_overview()
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
begin
  if not exists (
    select 1 from auth.users u join public.admins a on lower(a.email) = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null and u.confirmation_sent_at is not null
  ) then
    return null;
  end if;
  return jsonb_build_object('users', (select count(*) from auth.users));
end;
$$;

-- 3. A cap on each account's save, so one person can't fill the database. The app stops at 2 MB; this is the hard stop.
alter table public.user_state drop constraint if exists user_state_data_size;
alter table public.user_state add constraint user_state_data_size
  check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 3000000);

-- 4. Least privilege: signed-out visitors get nothing, signed-in users only what the app uses.
revoke all on public.user_state from anon;
revoke truncate, references, trigger on public.user_state from authenticated;

-- 5. Functions the app does not call are closed until the feature exists.
--    To reopen: grant execute on function ... to authenticated;
revoke execute on function public.admin_user_count() from public, anon, authenticated;
revoke execute on function public.friends_get_state() from public, anon, authenticated;
revoke execute on function public.friends_publish(jsonb) from public, anon, authenticated;
revoke execute on function public.friends_remove(uuid) from public, anon, authenticated;
revoke execute on function public.friends_request(text) from public, anon, authenticated;
revoke execute on function public.friends_respond(uuid, boolean) from public, anon, authenticated;
revoke execute on function public.friends_set_profile(text, text) from public, anon, authenticated;

create index if not exists friendships_addressee_idx on public.friendships (addressee);
