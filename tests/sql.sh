#!/bin/sh
# Tests supabase/020 and 021 on a throwaway Postgres on this machine. It never touches the live database.
# Needs PostgreSQL installed (initdb and pg_ctl). Usage: sh tests/sql.sh
set -e
cd "$(dirname "$0")/.."
B=$(dirname "$(ls /usr/lib/postgresql/*/bin/initdb 2>/dev/null | tail -1 || command -v initdb)"); D=$(mktemp -d); chmod 777 "$D"
as() { if [ "$(id -u)" = 0 ]; then su postgres -s /bin/sh -c "$1"; else sh -c "$1"; fi; }
trap 'as "$B/pg_ctl -D $D/db -m immediate stop" >/dev/null 2>&1; rm -rf "$D"' EXIT
as "$B/initdb -D $D/db -A trust -U postgres" >/dev/null
as "$B/pg_ctl -D $D/db -w -o '-k $D -c listen_addresses=' -l $D/log start" >/dev/null
q() { psql -h "$D" -U postgres -v ON_ERROR_STOP=1 -qtA "$@"; }
# The parts of Supabase the files rely on
q <<'S'
create role anon; create role authenticated; create schema auth; create schema storage;
grant usage on schema public, auth, storage to anon, authenticated;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security; grant all on storage.objects to anon, authenticated;
create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
alter default privileges in schema public grant all on tables to anon, authenticated;
insert into auth.users values ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b');
S
q -f supabase/001_user_state.sql; q -f supabase/017_progress_photos.sql
q -c "alter table public.user_state add constraint user_state_data_size check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 3000000)"
q -c "insert into storage.objects (bucket_id, name) values ('photos', '00000000-0000-0000-0000-00000000000a/body/2026-01-01-abcd.jpg')"
for i in 1 2; do q -f supabase/020_lower_save_limit.sql 2>/dev/null; q -f supabase/021_confirmations.sql 2>/dev/null; done # twice: safe to run again

A=00000000-0000-0000-0000-00000000000a; Z=00000000-0000-0000-0000-00000000000b; bad=0
try() { q -c "set role $1; set request.uid = '$2'; $3" 2>&1; }
yes() { if out=$(try "$2" "$3" "$4"); then echo "PASS $1"; else echo "FAIL $1: $out"; bad=1; fi; }
no() { if out=$(try "$2" "$3" "$4"); then echo "FAIL $1: it was allowed"; bad=1; else echo "PASS $1"; fi; }
is() { out=$(try "$2" "$3" "$4"); if [ "$out" = "$5" ]; then echo "PASS $1"; else echo "FAIL $1: got '$out', expected '$5'"; bad=1; fi; }
photo() { echo "insert into storage.objects (bucket_id, name) values ('photos', '$1/body/2026-01-02-$2.jpg')"; }

no 'a photo is refused before the 18+ answer' authenticated $A "$(photo $A aaaa)"
yes 'an account adds its own answer' authenticated $A "insert into public.confirmations (kind, version) values ('tricks', '1')"
no 'a photo is still refused with only another answer' authenticated $A "$(photo $A aaab)"
no 'an old or made-up wording is refused' authenticated $A "insert into public.confirmations (kind, version) values ('photos18', '0')"
yes 'the 18+ answer is saved' authenticated $A "insert into public.confirmations (kind, version) values ('photos18', '1')"
yes 'sending the same answer again does no harm' authenticated $A "insert into public.confirmations (kind, version) values ('photos18', '1') on conflict (user_id, kind, version) do nothing"
yes 'a photo is accepted after it' authenticated $A "$(photo $A aaac)"
no 'not into someone else’s folder' authenticated $A "$(photo $Z aaad)"
no 'another account still can’t add a photo' authenticated $Z "$(photo $Z aaae)"
no 'an unknown kind is refused' authenticated $A "insert into public.confirmations (kind, version) values ('other', '1')"
no 'the time can’t be sent' authenticated $A "insert into public.confirmations (kind, version, agreed_at) values ('heavy', '1', '2020-01-01')"
no 'nobody answers for someone else' authenticated $A "insert into public.confirmations (user_id, kind, version) values ('$Z', 'heavy', '1')"
no 'an answer can’t be changed' authenticated $A "update public.confirmations set version = '1'"
no 'an answer can’t be deleted' authenticated $A "delete from public.confirmations"
is 'an account reads its own rows, with the time the server set' authenticated $A "select count(*) from public.confirmations where agreed_at > now() - interval '1 minute'" 2
is 'and nobody else’s' authenticated $Z "select count(*) from public.confirmations" 0
no 'a signed-out visitor can’t read' anon '' "select * from public.confirmations"
no 'a signed-out visitor can’t add' anon '' "insert into public.confirmations (kind, version) values ('heavy', '1')"
is 'photos from before can still be seen and deleted' authenticated $A "with d as (delete from storage.objects where name like '%abcd.jpg' returning 1) select count(*) from d" 1
yes 'a save of 2.4 MB fits' authenticated $A "insert into public.user_state (user_id, data) values ('$A', jsonb_build_object('a', repeat('x', 2400000)))"
no 'a save over 2.5 MB is refused' authenticated $A "update public.user_state set data = jsonb_build_object('a', repeat('x', 2500000))"
q -c "delete from auth.users where id = '$A'"
is 'answers go with the account' postgres '' "select count(*) from public.confirmations" 0
exit $bad
