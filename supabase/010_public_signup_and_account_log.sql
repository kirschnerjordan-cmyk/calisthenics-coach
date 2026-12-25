-- 010: public sign-up and an account log (applied 25 Dec 2026).
-- 1. Anyone can create an account: the approved-email check on auth.users is removed.
drop trigger if exists enforce_allowed_email_insert on auth.users;
drop trigger if exists enforce_allowed_email_update on auth.users;

-- 2. Admin stays one account. public.admins holds only jordan.kirschner@icloud.com, and the admin card still needs a confirmed email. Everyone else is a regular user.

-- 3. Account log: sign-ups, email confirmations and sign-ins. Holds user id, event, role and time only. Nobody can read it through the API.
create table if not exists public.account_log (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  user_id uuid,
  event text not null check (event in ('signed_up', 'email_confirmed', 'signed_in')),
  role text not null default 'user' check (role in ('admin', 'user'))
);
alter table public.account_log enable row level security;
revoke all on public.account_log from anon, authenticated;

create or replace function public.log_account_event()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
declare
  ev text;
  is_admin boolean;
begin
  if tg_op = 'INSERT' then
    ev := 'signed_up';
  elsif old.email_confirmed_at is null and new.email_confirmed_at is not null then
    ev := 'email_confirmed';
  elsif new.last_sign_in_at is distinct from old.last_sign_in_at then
    ev := 'signed_in';
  else
    return new;
  end if;
  is_admin := exists (select 1 from public.admins a where lower(a.email) = lower(coalesce(new.email, '')));
  insert into public.account_log (user_id, event, role)
  values (new.id, ev, case when is_admin then 'admin' else 'user' end);
  return new;
end;
$$;

drop trigger if exists log_account_insert on auth.users;
create trigger log_account_insert after insert on auth.users
  for each row execute function public.log_account_event();

drop trigger if exists log_account_update on auth.users;
create trigger log_account_update after update of email_confirmed_at, last_sign_in_at on auth.users
  for each row execute function public.log_account_event();
