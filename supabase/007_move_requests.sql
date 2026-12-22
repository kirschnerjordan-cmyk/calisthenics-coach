-- A person can show us a move the app has no picture for: a YouTube link, a screenshot, or both.
-- Requests wait here until the figure is built. Only the sender can read theirs; nobody else's are visible.

create table if not exists public.move_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 3 and 60),
  kind text check (kind is null or kind in ('pull', 'push', 'core', 'legs', 'balance', 'stretch')),
  link text check (link is null or link ~ '^https://(www\.youtube\.com/(watch\?v=|shorts/)|youtu\.be/)[A-Za-z0-9_-]{11}$'),
  image text check (image is null or (image like 'data:image/jpeg;base64,%' and octet_length(image) <= 200000)),
  status text not null default 'new' check (status in ('new', 'built', 'declined')),
  created_at timestamptz not null default now(),
  check (link is not null or image is not null)
);
create index if not exists move_requests_user on public.move_requests (user_id);
alter table public.move_requests enable row level security;

-- The server, not the sender, decides whose request it is, when it arrived and that it is new. Ten waiting requests per account.
create or replace function public.move_request_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  new.user_id := auth.uid(); new.status := 'new'; new.created_at := now(); new.name := btrim(new.name);
  if (select count(*) from public.move_requests m where m.user_id = new.user_id and m.status = 'new') >= 10 then
    raise exception 'You have 10 requests waiting. We will get to them first.' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke all on function public.move_request_guard() from public, anon, authenticated;
drop trigger if exists move_request_guard on public.move_requests;
create trigger move_request_guard before insert on public.move_requests for each row execute function public.move_request_guard();

revoke all on public.move_requests from anon, authenticated;
grant select, delete on public.move_requests to authenticated;
grant insert (name, kind, link, image) on public.move_requests to authenticated;
drop policy if exists "send own request" on public.move_requests;
drop policy if exists "read own requests" on public.move_requests;
drop policy if exists "delete own requests" on public.move_requests;
create policy "send own request" on public.move_requests for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "read own requests" on public.move_requests for select to authenticated using ((select auth.uid()) = user_id);
create policy "delete own requests" on public.move_requests for delete to authenticated using ((select auth.uid()) = user_id);

-- The admin page shows how many are waiting, and nothing about who sent them.
create or replace function public.admin_move_requests() returns integer
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from auth.users u join public.admins a on lower(a.email) = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null and u.confirmation_sent_at is not null
  ) then return null; end if;
  return (select count(*)::integer from public.move_requests where status = 'new');
end $$;
revoke all on function public.admin_move_requests() from public, anon;
grant execute on function public.admin_move_requests() to authenticated;
