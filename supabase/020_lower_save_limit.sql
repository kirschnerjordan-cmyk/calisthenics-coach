-- 020: a lower cap on how much one account can save. NOT RUN YET: review it first.
--
-- Today one account can store 3 MB (003_security_hardening.sql). This lowers that to 2.5 MB.
--
-- Where the number comes from. The app's own test save holds ten years of training every single day (3,650 workouts of
-- 3 exercises and 3 sets). In the database that is 2.0 MB. Ten years of 3 bodyweight workouts, 3 gym sessions, 2 cardio
-- sessions and 3 stretches a week is 1.5 MB. So 2.5 MB leaves a quarter more than ten years without one day off.
-- The app stops at 2.4 MB, counted the way the database counts (MAX_SAVE in src/cloud/sync.ts), so people see the app's
-- message and never an error from here.
--
-- What it does not do: 200 full accounts would still fill 500 MB. Email confirmation, a CAPTCHA on sign-up and Supabase's
-- sign-up rate limit are what keep fake accounts out. This only makes each one worth less.
--
-- Before running it, this shows the largest save today, and nothing about whose it is:
--   select count(*) as saves, max(octet_length(data::text)) as largest from public.user_state;
-- If `largest` is above 2500000 the change below stops with an error and nothing changes.

begin;
alter table public.user_state drop constraint if exists user_state_data_size;
alter table public.user_state add constraint user_state_data_size
  check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 2500000);
commit;

-- To undo it, run the same three lines with 3000000.
