-- 013: the admin totals count gym sessions too. NOT applied yet: review, then run in the SQL editor.
--
-- "Workouts logged" on the admin page added up bodyweight sessions (data->'logs') and cardio (data->'running'->'runs').
-- Sessions logged on the Weights tab are saved in data->'weights' and were left out, so the total was too low.
-- This is admin_stats() from 006 with one more kind, 'gym'. Still totals only: no names, emails or ids, and null for
-- anyone who is not the admin. The app shows the gym bars once this has run and works unchanged until then.

-- The function lives in the "private" schema since 016; public.admin_stats() only passes the call on. Either file can run first.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

create or replace function private.admin_stats()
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
    select 'gym', w->>'date' from public.user_state s
      cross join lateral jsonb_array_elements(case when jsonb_typeof(s.data->'weights') = 'array' then s.data->'weights' else '[]'::jsonb end) w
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
    'gymLogsAll', count(*) filter (where kind = 'gym'),
    'gymLogs7d', count(*) filter (where kind = 'gym' and day >= to_char(current_date - 7, 'YYYY-MM-DD')),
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

revoke all on function private.admin_stats() from public, anon;
grant execute on function private.admin_stats() to authenticated;
