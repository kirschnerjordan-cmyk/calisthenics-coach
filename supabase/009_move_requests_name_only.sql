-- A request can be just the move's name. The link and the screenshot are both optional.
alter table public.move_requests drop constraint if exists move_requests_check;
