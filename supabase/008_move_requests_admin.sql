-- The admin's list of moves people asked for. Admin only. Shows what was asked for, never who asked.
create or replace function public.admin_list_move_requests()
returns table (id uuid, name text, kind text, link text, image text, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from auth.users u join public.admins a on lower(a.email) = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null and u.confirmation_sent_at is not null
  ) then raise exception 'not allowed' using errcode = '42501'; end if;
  return query select m.id, m.name, m.kind, m.link, m.image, m.created_at
    from public.move_requests m where m.status = 'new' order by m.created_at;
end $$;
revoke all on function public.admin_list_move_requests() from public, anon;
grant execute on function public.admin_list_move_requests() to authenticated;

-- Marks a request built or declined. Once decided, a picture is removed, unless the request has no link to keep it useful.
create or replace function public.admin_set_move_request(request_id uuid, new_status text)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from auth.users u join public.admins a on lower(a.email) = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null and u.confirmation_sent_at is not null
  ) then raise exception 'not allowed' using errcode = '42501'; end if;
  if new_status not in ('built', 'declined') then raise exception 'unknown status' using errcode = '22023'; end if;
  update public.move_requests
     set status = new_status,
         image = case when link is not null then null else image end
   where id = request_id and status = 'new';
end $$;
revoke all on function public.admin_set_move_request(uuid, text) from public, anon;
grant execute on function public.admin_set_move_request(uuid, text) to authenticated;
