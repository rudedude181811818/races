#!/bin/bash
# Tests reels/bot/autofeed.sql on an empty Postgres. Usage: DB=postgresql://... bash tests/reel_autofeed.sh  (never the live database)
set -euo pipefail
cd "$(dirname "$0")/.."
case "$DB" in *supabase*) echo "not on the live database"; exit 1;; esac
rows=$(mktemp); trap 'rm -rf "$rows"' EXIT
q() { psql "$DB" -v ON_ERROR_STOP=1 -qAtX "$@"; }
is() { if [[ "$2" == $3 ]]; then echo "ok   $1"; else echo "FAIL $1: got '$2', wanted '$3'"; exit 1; fi; }
# The live tables, only the columns that are used.
q -c "create table reel_jobs (id bigserial primary key, name text unique, config jsonb, post jsonb, status text default 'ready' check (status in ('ready','copying','done','failed','cancelled')), idea_id bigint, created_by text);
      create table social_posts (id serial primary key, platform text default 'instagram', source text default '100mc-clip', source_video_id text, status text default 'queued', scheduled_for timestamptz, published_at timestamptz, experiment jsonb default '{}');
      create table ig_post_scores (id int, views int, at_48h boolean default true, format text default '3d-v1');
      create role anon; create role authenticated; alter default privileges grant all on tables to anon; alter default privileges grant execute on functions to anon"
q -f reels/bot/autofeed.sql; q -f reels/bot/autofeed.sql
python3 reels/bot/script.py rows > "$rows"; q -f "$rows"; q -f "$rows"
day="(now() at time zone 'America/Chicago')::date"
post() { q -c "insert into social_posts (source_video_id, status, scheduled_for, experiment, source) values ('$1', '${4:-queued}', ($day + $2 + time '$3') at time zone 'America/Chicago', jsonb_build_object('race_slug', '${5:-}'), '${6:-100mc-clip}')"; }
seen() { q -c "with p as (insert into social_posts (source_video_id, status, scheduled_for, published_at, experiment) values ('old', 'published', now() - interval '9 days', now() - interval '9 days', '$2') returning id) insert into ig_post_scores select id, $1 from p"; }
new() { q -c "truncate reel_jobs, social_posts, ig_post_scores; update reel_scripts set used_at = null, why = null; update reel_feed set on_air = true, days_ahead = 14"; }
is "the bank holds every script, loading twice is safe" "$(q -c 'select count(*) from reel_scripts')" "$(ls reels/scripts/*.json | wc -l)"
is "off by default" "$(q -c 'select reel_autofeed()')" "off"
is "off adds nothing" "$(q -c 'select count(*) from reel_jobs')" 0
new
is "works with no results at all" "$(q -c 'select why from reel_pick()')" "No results yet*"
seen 900 '{"story_format":"race story"}'; seen 1100 '{"story_format":"race story"}'; seen 500 '{"story_format":"pace math"}'; for v in 300 350 200; do seen $v '{"story_format":"who makes it"}'; done; seen 800 '{}'
is "best format wins" "$(q -c 'select why from reel_pick()')" '"race story" scores *2 posts with 1000 views*'
is "an older Reel counts for the average only" "$(q -c 'select count(*), count(format) from reel_results')" "7|6"
q -c "update reel_scripts set used_at = now() where format <> 'who makes it'"
is "a format that keeps failing is out" "$(q -c "select count(*) from reel_pick()")" 0
is "and the answer says so" "$(q -c "select reel_autofeed()")" "no script fits*"

new; is "adds one Reel at 4:40 PM two days ahead" "$(q -c 'select reel_autofeed()')" "* for $(q -c "select $day + 2") 16:40.*"
is "one job, on hold, with its reason, named the way reel_jobs wants" "$(q -c "select count(*) from reel_jobs where post->>'status'='hold' and config->>'style'='3d' and post#>>'{experiment,picked_because}' <> '' and post#>>'{experiment,style}' = 'race_data' and post->>'caption' <> '' and post->>'hook' <> '' and name ~ '^[a-z0-9][a-z0-9-]{4,80}\$'")" 1
is "waits for the render" "$(q -c 'select reel_autofeed()')" "a Reel is still waiting*"
q -c "update reel_jobs set status='copying'"
is "waits for the copy" "$(q -c 'select reel_autofeed()')" "a Reel is still waiting*"
done_() { q -c "insert into social_posts (source_video_id, status, scheduled_for, experiment) select name || '.mp4', 'hold', (post->>'scheduled_for')::timestamptz, post->'experiment' from reel_jobs where status <> 'done'; update reel_jobs set status = 'done'"; }
done_; c1=$(q -c "select course from reel_scripts where used_at is not null")
is "next one is another race" "$(q -c "select (select course from reel_scripts where name=(select name from reel_pick())) <> '$c1'")" t
q -c 'select reel_autofeed()' >/dev/null; done_
is "two days apart" "$(q -c "select max(scheduled_for)::date - min(scheduled_for)::date from social_posts")" 2
q -c 'select reel_autofeed()' >/dev/null; done_
is "every 4th tests the least tried format" "$(q -c 'select why from reel_pick()')" "Every 4th*"

new; for i in $(seq 2 14); do post "list-$i.mp4" $i 16:40; post "other-$i.mp4" $i 07:10 hold; done
is "never a third Reel on a day, held ones count" "$(q -c 'select reel_autofeed()')" "every place*"
q -c "update social_posts set status = 'skipped' where source_video_id = 'other-5.mp4'"
is "takes the free morning" "$(q -c 'select reel_autofeed()')" "* for $(q -c "select $day + 5") 07:10.*"
new; for i in $(seq 2 14); do post "list-$i.mp4" $i 16:40; done; post "slides" 2 07:30 queued "" slides-100mc
is "not within two hours of any other post" "$(q -c 'select reel_autofeed()')" "* for $(q -c "select $day + 3") 07:10.*"
new; q -c "update reel_feed set days_ahead = 3; update reel_scripts set used_at = now() where course <> 'wasatch-100'"; post "2027-wasatch-top-3d2.mp4" 4 16:40 queued wasatch-front-100
is "not the day before the same race, whatever its slug" "$(q -c 'select reel_autofeed()')" "wasatch-* for $(q -c "select $day + 2") 16:40.*"
new; q -c "update reel_feed set days_ahead = 3; update reel_scripts set used_at = now() where course <> 'leadville-100'"; post "2026-12-31-dnf-leadville-superior-fly5.mp4" 3 16:40
is "a list that names the race counts too" "$(q -c 'select reel_autofeed()')" "no script fits*"
new; post "2027-wasatch.mp4" 3 07:10 queued wasatch-100
is "the calendar sees names and slugs" "$(q -c "select reel_race_near('wasatch-100', $day + 2, 'America/Chicago'), reel_race_near('wasatch-100', $day + 5, 'America/Chicago'), reel_race_near('hardrock-100', $day + 2, 'America/Chicago')")" "t|f|f"

new; q -c "insert into reel_jobs (name, config, status) values ('aaaaa', '{\"script\":\"x\"}', 'failed'), ('bbbbb', '{\"script\":\"y\"}', 'failed')"
is "two failures in a row switch it off" "$(q -c 'select reel_autofeed()')" "switched off: two*"
is "and it stays off" "$(q -c 'select reel_autofeed()')" "off"
new; for i in 1 2 3 4 5; do seen 100 '{"picked_because":"x"}'; done
is "five weak automatic Reels are not enough" "$(q -c "select reel_autofeed()")" "* for *"
q -c "update reel_jobs set status='done'"; seen 100 '{"picked_because":"x"}'
is "six weak automatic Reels switch it off" "$(q -c "select reel_autofeed()")" "switched off: the last 6*100 views*"
new; q -c "update reel_scripts set used_at=now()"
is "says so when the bank is empty" "$(q -c 'select reel_autofeed()')" "the bank is empty*"
q -c "update reel_scripts set used_at=null, use_by=current_date"
is "old facts are not used" "$(q -c 'select reel_autofeed()')" "the bank is empty*"
is "the public key cannot run or read it" "$(q -c "select has_function_privilege('anon','reel_autofeed()','execute') or has_function_privilege('anon','reel_pick(date)','execute') or has_table_privilege('anon','reel_scripts','select') or has_table_privilege('anon','reel_calendar','select') or has_table_privilege('anon','reel_feed','update')")" f
echo "all good"
