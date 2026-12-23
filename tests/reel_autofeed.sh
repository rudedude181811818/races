#!/bin/bash
# Tests reels/bot/autofeed.sql on an empty Postgres. Usage: DB=postgresql://... bash tests/reel_autofeed.sh  (never the live database)
set -euo pipefail
cd "$(dirname "$0")/.."
case "$DB" in *supabase*) echo "not on the live database"; exit 1;; esac
q() { psql "$DB" -v ON_ERROR_STOP=1 -qAtX "$@"; }
is() { if [[ "$2" == $3 ]]; then echo "ok   $1"; else echo "FAIL $1: got '$2', wanted '$3'"; exit 1; fi; }
q -c "create table reel_jobs (id bigserial primary key, name text unique, config jsonb, post jsonb, status text default 'ready', idea_id bigint);
      create role anon; create role authenticated; alter default privileges grant all on tables to anon; alter default privileges grant execute on functions to anon; create table fake (script text, format text, course text, views_48h numeric, posted_at timestamptz)"
q -f reels/bot/autofeed.sql
q -c "create or replace view reel_results with (security_invoker = true) as select * from fake"
python3 reels/bot/script.py rows > /tmp/reel-rows.sql; q -f /tmp/reel-rows.sql; q -f /tmp/reel-rows.sql
is "the bank holds every script, loading twice is safe" "$(q -c 'select count(*) from reel_scripts')" "$(ls reels/scripts/*.json | wc -l)"
is "off by default" "$(q -c 'select reel_autofeed()')" "off"
is "off adds nothing" "$(q -c 'select count(*) from reel_jobs')" 0
q -c "update reel_feed set on_air = true"
is "works with no results at all" "$(q -c 'select why from reel_pick()')" "No results yet*"
q -c "insert into fake values (null,'race story','wasatch-100',900,now()),(null,'race story','hardrock-100',1100,now()),(null,'pace math','hardrock-100',500,now()),
      (null,'who makes it','leadville-100',300,now()),(null,'who makes it','leadville-100',350,now()),(null,'who makes it','leadville-100',200,now()),(null,'weather','x',null,now())"
is "best format wins" "$(q -c 'select why from reel_pick()')" '"race story" scores *2 posts with 1000 views*'
is "a format that keeps failing is out" "$(q -c "select count(*) from reel_scripts s where s.format='who makes it' and s.name in (select name from reel_pick())")" 0
one=$(q -c 'select reel_autofeed()'); is "adds one Reel" "$one" "*race story*"
is "one job, on hold, with its reason" "$(q -c "select count(*) from reel_jobs where post->>'status'='hold' and config->>'style'='3d' and post#>>'{experiment,picked_because}' like '%race story%' and (post->>'scheduled_for')::timestamptz > now() + interval '1 day'")" 1
is "waits for the render" "$(q -c 'select reel_autofeed()')" "a Reel is still waiting*"
q -c "update reel_jobs set status='done'"
c1=$(q -c "select course from reel_scripts where used_at is not null")
is "next one is another race" "$(q -c "select (select course from reel_scripts where name=(select name from reel_pick())) <> '$c1'")" t
q -c 'select reel_autofeed()' >/dev/null; q -c "update reel_jobs set status='done'"
is "two days apart" "$(q -c "select max((post->>'scheduled_for')::timestamptz)::date - min((post->>'scheduled_for')::timestamptz)::date from reel_jobs")" 2
q -c 'select reel_autofeed()' >/dev/null; q -c "update reel_jobs set status='done'"
is "every 4th tests the least tried format" "$(q -c 'select why from reel_pick()')" "Every 4th*"
q -c "select reel_autofeed()" >/dev/null; q -c "update reel_jobs set status='done'"
is "stops when a week is filled" "$(q -c 'select reel_autofeed()')" "a week is already filled"
q -c "update reel_jobs set status='failed' where id > (select max(id)-2 from reel_jobs)"
is "two failures in a row switch it off" "$(q -c 'select reel_autofeed()')" "switched off*"
is "and it stays off" "$(q -c 'select reel_autofeed()')" "off"
q -c "update reel_feed set on_air=true; delete from reel_jobs; update reel_scripts set used_at=now()"
is "says so when the bank is empty" "$(q -c 'select reel_autofeed()')" "the bank is empty*"
q -c "update reel_scripts set used_at=null, use_by=current_date"
is "old facts are not used" "$(q -c 'select reel_autofeed()')" "the bank is empty*"
is "the public key cannot run or read it" "$(q -c "select has_function_privilege('anon','reel_autofeed()','execute') or has_table_privilege('anon','reel_scripts','select') or has_table_privilege('anon','reel_feed','update')")" f
echo "all good"
