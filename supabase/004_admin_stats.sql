-- Admin dashboard: totals only. Returns combined counts for an admin and null for everyone else.
-- Applied to the live project on 22 December 2026 as migration `admin_stats`.

create or replace function public.admin_stats()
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
  return jsonb_build_object(
    'users', (select count(*) from auth.users),
    'newUsers7d', (select count(*) from auth.users where created_at >= now() - interval '7 days'),
    'newUsers30d', (select count(*) from auth.users where created_at >= now() - interval '30 days'),
    'activeUsers7d', (select count(*) from auth.users where last_sign_in_at >= now() - interval '7 days'),
    'calLogsAll', (select count(*) from public.user_state s cross join lateral jsonb_array_elements(case when jsonb_typeof(s.data->'logs') = 'array' then s.data->'logs' else '[]'::jsonb end) l),
    'calLogs7d', (select count(*) from public.user_state s cross join lateral jsonb_array_elements(case when jsonb_typeof(s.data->'logs') = 'array' then s.data->'logs' else '[]'::jsonb end) l where (l->>'date') >= (current_date - 7)::text),
    'cardioLogsAll', (select count(*) from public.user_state s cross join lateral jsonb_array_elements(case when jsonb_typeof(s.data->'running'->'runs') = 'array' then s.data->'running'->'runs' else '[]'::jsonb end) r),
    'cardioLogs7d', (select count(*) from public.user_state s cross join lateral jsonb_array_elements(case when jsonb_typeof(s.data->'running'->'runs') = 'array' then s.data->'running'->'runs' else '[]'::jsonb end) r where (r->>'date') >= (current_date - 7)::text),
    'goalsReached', (select count(*) from public.user_state s cross join lateral jsonb_each(case when jsonb_typeof(s.data->'skills') = 'object' then s.data->'skills' else '{}'::jsonb end) sk cross join lateral jsonb_each(case when jsonb_typeof(sk.value->'manual') = 'object' then sk.value->'manual' else '{}'::jsonb end) m)
  );
end;
$$;

revoke all on function public.admin_stats() from public, anon;
grant execute on function public.admin_stats() to authenticated;
