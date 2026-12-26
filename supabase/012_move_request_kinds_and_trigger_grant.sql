-- 012: two small fixes found in the 26 December 2026 audit. NOT applied yet: review, then run in the SQL editor.

-- 1. The list of allowed kinds stops at the ones from 011, so the app has to send a "Flips & tricks" request with no
--    kind at all (src/screens/Skills.tsx), and the admin's list can't say what type of move it is. With 'tricks' allowed,
--    the app can send it in a later change. 'plyo' and 'rings' are added now so those sections won't need another migration.
--    Run this BEFORE shipping an app change that sends any of the new kinds: until then the database refuses them.
alter table public.move_requests drop constraint if exists move_requests_kind_check;
alter table public.move_requests add constraint move_requests_kind_check
  check (kind is null or kind in ('pull', 'push', 'core', 'legs', 'balance', 'stretch', 'tricks', 'plyo', 'rings', 'weights'));

-- 2. log_account_event() only runs as a trigger on auth.users. It was still listed as callable through the API
--    (/rest/v1/rpc/log_account_event). A direct call fails, because a trigger function can't be called on its own,
--    but nothing outside the database should be able to reach it at all.
revoke all on function public.log_account_event() from public, anon, authenticated;
