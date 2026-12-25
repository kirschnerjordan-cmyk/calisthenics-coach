-- Lifts people can't find in the weights library are sent to the admin like any other missing move, filed as 'weights'.
alter table public.move_requests drop constraint if exists move_requests_kind_check;
alter table public.move_requests add constraint move_requests_kind_check
  check (kind is null or kind in ('pull', 'push', 'core', 'legs', 'balance', 'stretch', 'weights'));
