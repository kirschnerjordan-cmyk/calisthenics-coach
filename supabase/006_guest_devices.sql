-- Counts the browsers that use the app as a guest. A row is a random id the browser made up and two dates:
-- no name, no email, no IP address and nothing that was logged. Nobody can read the table through the API.

create table if not exists public.guest_devices (
  id uuid primary key,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now()
);
alter table public.guest_devices enable row level security;
revoke all on public.guest_devices from anon, authenticated;

create or replace function public.guest_ping(device uuid)
returns void
language plpgsql
security definer
set search_path to ''
as $$
begin
  if device is null then return; end if;
  -- Devices not seen for 13 months are removed.
  delete from public.guest_devices where last_seen < now() - interval '13 months';
  update public.guest_devices set last_seen = now() where id = device;
  if found then return; end if;
  -- Anyone can call this, so new rows are capped per day to keep a script from filling the database.
  if (select count(*) from public.guest_devices where first_seen >= now() - interval '1 day') >= 500 then return; end if;
  insert into public.guest_devices (id) values (device) on conflict (id) do nothing;
end;
$$;

-- Turning the count off removes this browser's row.
create or replace function public.guest_forget(device uuid)
returns void
language sql
security definer
set search_path to ''
as $$ delete from public.guest_devices where id = device $$;

revoke all on function public.guest_ping(uuid) from public;
revoke all on function public.guest_forget(uuid) from public;
grant execute on function public.guest_ping(uuid) to anon, authenticated;
grant execute on function public.guest_forget(uuid) to anon, authenticated;

-- admin_stats, as in 005, now with the guest totals.
create or replace function public.admin_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $$
declare
  first_day text := to_char(current_date - 400, 'YYYY-MM-DD');
  last_day text := to_char(current_date + 1, 'YYYY-MM-DD');  -- people ahead of UTC can already be on tomorrow's date
  week_ago timestamptz := now() - interval '7 days';
  result jsonb;
begin
  if not exists (
    select 1 from auth.users u join public.admins a on lower(a.email) = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null and u.confirmation_sent_at is not null
  ) then
    return null;
  end if;

  with ev as materialized (
    select 'newUsers' as kind, to_char(u.created_at at time zone 'UTC', 'YYYY-MM-DD') as day from auth.users u
    union all
    select 'guests', to_char(g.first_seen at time zone 'UTC', 'YYYY-MM-DD') from public.guest_devices g
    union all
    select 'cal', l->>'date' from public.user_state s
      cross join lateral jsonb_array_elements(case when jsonb_typeof(s.data->'logs') = 'array' then s.data->'logs' else '[]'::jsonb end) l
    union all
    select 'cardio', r->>'date' from public.user_state s
      cross join lateral jsonb_array_elements(case when jsonb_typeof(s.data->'running'->'runs') = 'array' then s.data->'running'->'runs' else '[]'::jsonb end) r
    union all
    select 'steps', m.value->>'date' from public.user_state s
      cross join lateral jsonb_each(case when jsonb_typeof(s.data->'skills') = 'object' then s.data->'skills' else '{}'::jsonb end) sk
      cross join lateral jsonb_each(case when jsonb_typeof(sk.value->'manual') = 'object' then sk.value->'manual' else '{}'::jsonb end) m
      where coalesce(m.value->>'note', '') not in ('From your starting check', 'Set in setup')
  ), per_day as (
    select kind, day, count(*) as n from ev
    where day ~ '^\d{4}-\d{2}-\d{2}$' and day between first_day and last_day group by kind, day
  ), daily as (
    select coalesce(jsonb_object_agg(kind, days), '{}'::jsonb) as v
    from (select kind, jsonb_object_agg(day, n) as days from per_day group by kind) k
  )
  select jsonb_build_object(
    'users', count(*) filter (where kind = 'newUsers'),
    'newUsers7d', (select count(*) from auth.users where created_at >= week_ago),
    'newUsers30d', (select count(*) from auth.users where created_at >= now() - interval '30 days'),
    -- Active: signed in, or saved something, in the last 7 days. People stay signed in, so sign-ins alone miss most of them.
    'activeUsers7d', (select count(*) from auth.users u left join public.user_state s on s.user_id = u.id
      where u.last_sign_in_at >= week_ago
         or case when jsonb_typeof(s.data->'updatedAt') = 'number' then (s.data->>'updatedAt')::numeric >= extract(epoch from week_ago) * 1000 else false end),
    'calLogsAll', count(*) filter (where kind = 'cal'),
    'calLogs7d', count(*) filter (where kind = 'cal' and day >= to_char(current_date - 7, 'YYYY-MM-DD')),
    'cardioLogsAll', count(*) filter (where kind = 'cardio'),
    'cardioLogs7d', count(*) filter (where kind = 'cardio' and day >= to_char(current_date - 7, 'YYYY-MM-DD')),
    'goalsReached', count(*) filter (where kind = 'steps'),
    'guests', (select count(*) from public.guest_devices),
    'guests7d', (select count(*) from public.guest_devices where last_seen >= week_ago),
    'daily', (select v from daily)
  ) into result from ev;
  return result;
end;
$$;

revoke all on function public.admin_stats() from public, anon;
grant execute on function public.admin_stats() to authenticated;
