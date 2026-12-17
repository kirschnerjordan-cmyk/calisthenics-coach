-- Private access, the admin card and account deletion. These are already applied to the project;
-- the file records them so the database can be rebuilt.
--
-- Already in place from earlier setup (not repeated here): tables `allowed_emails` and `admins`,
-- the trigger `enforce_allowed_email` on auth.users (only listed emails can create an account),
-- and `admin_user_count()`.

-- Admin card: returns the user count for an admin and null (no error) for everyone else.
create or replace function public.admin_overview()
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
begin
  if not exists (
    select 1 from public.admins a
    where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  ) then
    return null;
  end if;
  return jsonb_build_object('users', (select count(*) from auth.users));
end;
$$;

-- Account deletion: removes the signed-in user. user_state, profiles and friendships rows go with it (on delete cascade).
create or replace function public.delete_account()
returns void
language plpgsql
security definer
set search_path to ''
as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  delete from auth.users where id = me;
end;
$$;

revoke all on function public.admin_overview() from public, anon;
revoke all on function public.delete_account() from public, anon;
grant execute on function public.admin_overview() to authenticated;
grant execute on function public.delete_account() to authenticated;
