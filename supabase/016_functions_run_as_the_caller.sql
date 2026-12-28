-- 016: clears the "public can execute a SECURITY DEFINER function" warnings from the Supabase security advisor.
--
-- The app calls eight functions that need more rights than the person calling them, such as deleting an account or
-- adding up totals for the admin. Each one checks who is asking, so nothing was open. But they sat in "public", the part
-- of the database the web API exposes. Here the functions move, unchanged and with the same permissions, to a schema the
-- API can't reach. A plain function with the same name takes their place in "public" and only passes the call on, with the
-- caller's own rights. The app calls the same names as before. Safe to run more than once.
--
-- To undo one: drop function public.<name>(...); alter function private.<name>(...) set schema public;

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

do $$
declare f text;
begin
  foreach f in array array[
    'guest_ping(uuid)', 'guest_forget(uuid)', 'delete_account()', 'admin_overview()', 'admin_stats()',
    'admin_move_requests()', 'admin_list_move_requests()', 'admin_set_move_request(uuid, text)'
  ] loop
    if to_regprocedure('private.' || f) is null then
      execute format('alter function public.%s set schema private', f);
    end if;
  end loop;
end $$;

create or replace function public.guest_ping(device uuid) returns void
  language sql security invoker set search_path = '' as $$ select private.guest_ping(device) $$;
create or replace function public.guest_forget(device uuid) returns void
  language sql security invoker set search_path = '' as $$ select private.guest_forget(device) $$;
create or replace function public.delete_account() returns void
  language sql security invoker set search_path = '' as $$ select private.delete_account() $$;
create or replace function public.admin_overview() returns jsonb
  language sql security invoker set search_path = '' as $$ select private.admin_overview() $$;
create or replace function public.admin_stats() returns jsonb
  language sql stable security invoker set search_path = '' as $$ select private.admin_stats() $$;
create or replace function public.admin_move_requests() returns integer
  language sql stable security invoker set search_path = '' as $$ select private.admin_move_requests() $$;
create or replace function public.admin_list_move_requests()
  returns table (id uuid, name text, kind text, link text, image text, created_at timestamptz)
  language sql stable security invoker set search_path = '' as $$ select * from private.admin_list_move_requests() $$;
create or replace function public.admin_set_move_request(request_id uuid, new_status text) returns void
  language sql security invoker set search_path = '' as $$ select private.admin_set_move_request(request_id, new_status) $$;

-- The same people as before may call each one: guests for the device count, signed-in accounts for the rest.
revoke all on function public.guest_ping(uuid), public.guest_forget(uuid) from public;
grant execute on function public.guest_ping(uuid), public.guest_forget(uuid) to anon, authenticated;
revoke all on function public.delete_account(), public.admin_overview(), public.admin_stats(), public.admin_move_requests(),
  public.admin_list_move_requests(), public.admin_set_move_request(uuid, text) from public, anon;
grant execute on function public.delete_account(), public.admin_overview(), public.admin_stats(), public.admin_move_requests(),
  public.admin_list_move_requests(), public.admin_set_move_request(uuid, text) to authenticated;

-- log_account_event() only runs as a trigger, so nobody needs to be able to call it (also in 012, part 2; harmless twice).
revoke all on function public.log_account_event() from public, anon, authenticated;
notify pgrst, 'reload schema';
