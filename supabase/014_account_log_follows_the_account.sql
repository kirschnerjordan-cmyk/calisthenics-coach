-- 014: deleting an account also deletes its lines in the account log. NOT applied yet: review, then run in the SQL editor.
--
-- account_log (010) keeps a user id with each sign-up, email confirmation and sign-in, but the id was never tied to
-- auth.users. So when someone deletes their account, those lines stay, although the privacy policy says that deleting the
-- account removes the account from the live database right away. With the link below they go with the account, the same
-- way user_state and move_requests already do. Nothing changes for accounts that still exist.

-- 1. Lines left behind by accounts that are already gone. The link can't be added while they are there.
--    To see how many there are first:
--      select count(*) from public.account_log l where l.user_id is not null and not exists (select 1 from auth.users u where u.id = l.user_id);
delete from public.account_log l
 where l.user_id is not null and not exists (select 1 from auth.users u where u.id = l.user_id);

-- 2. The link, and the index that keeps deleting an account fast when the log is long.
create index if not exists account_log_user on public.account_log (user_id);
alter table public.account_log drop constraint if exists account_log_user_id_fkey;
alter table public.account_log add constraint account_log_user_id_fkey
  foreign key (user_id) references auth.users (id) on delete cascade;
