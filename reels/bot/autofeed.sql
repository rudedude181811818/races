-- Fills the Reel queue by itself. Free: it only adds a row to reel_jobs, GitHub does the work.
-- OFF until somebody runs:  update reel_feed set on_air = true;
-- The rule for choosing is in reel_pick() and reels/README.md. Tested on Postgres 16 by tests/reel_autofeed.sh.
-- BEFORE INSTALLING: replace the body of the view reel_results with the real tables. Everything else reads only that view.

create table if not exists reel_scripts (     -- the bank: one row per file in reels/scripts, made by "script.py rows"
  name text primary key, format text not null, course text not null, use_by date not null, post jsonb not null,
  used_at timestamptz, why text);
create table if not exists reel_feed (        -- the switch and its settings, always one row
  one boolean primary key default true check (one),
  on_air boolean not null default false,
  post_status text not null default 'hold' check (post_status in ('hold', 'queued')),
  every_days int not null default 2 check (every_days between 1 and 14),
  post_at time not null default '16:40', zone text not null default 'America/Chicago',
  stop_below numeric not null default 400);   -- a format with 3 or more posts under this average is not used again
insert into reel_feed default values on conflict do nothing;
alter table reel_scripts enable row level security;   -- no policies: only the service role reads or writes
alter table reel_feed enable row level security;

-- One row per posted Reel that is at least 48 hours old. script is empty for older Reels made by hand.
create or replace view reel_results with (security_invoker = true) as
  select null::text as script, null::text as format, null::text as course, null::numeric as views_48h, null::timestamptz as posted_at where false;

-- Which unused script is next, and why, in one sentence a person can check.
create or replace function reel_pick() returns table (name text, why text) language sql stable set search_path = public as $$
  with overall as (select coalesce(avg(views_48h), 0) m from reel_results where views_48h is not null),
  f as (  -- a format's score: its average, pulled towards the overall average as if it had 3 more ordinary posts
    select s.format, count(r.views_48h) n, avg(r.views_48h) a, (coalesce(sum(r.views_48h), 0) + 3 * o.m) / (count(r.views_48h) + 3) score
    from (select distinct format from reel_scripts) s cross join overall o left join reel_results r on r.format = s.format group by s.format, o.m),
  used as (select count(*) c from reel_scripts where used_at is not null),
  recent as (select course from reel_scripts where used_at is not null order by used_at desc limit 1),
  ok as (
    select s.name, s.format, s.course, f.n, f.a, f.score, (select c from used) % 4 = 3 as try_new
    from reel_scripts s join f using (format), reel_feed g
    where s.used_at is null and s.use_by > current_date + 21 and not (f.n >= 3 and f.a < g.stop_below))
  select ok.name, case when try_new then format('Every 4th Reel tests the format with the fewest results: "%s" has %s.', ok.format, n)
                       when n = 0 then format('No results yet for "%s", so it counts as average (%s views).', ok.format, round(score))
                       else format('"%s" scores %s: %s posts with %s views on average at 48 hours.', ok.format, round(score), n, round(a)) end
  from ok
  order by (ok.course = (select course from recent)) is true,  -- never the same race twice in a row if there is another
           case when try_new then n end nulls last, score desc, ok.name
  limit 1
$$;

-- Adds one Reel when the queue has room. Returns what it did.
create or replace function reel_autofeed() returns text language plpgsql set search_path = public as $$
declare g reel_feed; p record; s reel_scripts; last_day date; day date; at timestamptz;
begin
  select * into g from reel_feed for update;  -- two runs at once wait for each other
  if not g.on_air then return 'off'; end if;
  if exists (select 1 from reel_jobs where status = 'ready') then return 'a Reel is still waiting to be rendered'; end if;
  if (select count(*) from (select status from reel_jobs where config ? 'script' order by id desc limit 2) x where status = 'failed') = 2 then
    update reel_feed set on_air = false;
    return 'switched off: two Reels in a row failed their checks';
  end if;
  select max((post->>'scheduled_for')::timestamptz at time zone g.zone)::date into last_day from reel_jobs where config ? 'script' and status <> 'failed';
  if last_day > (now() at time zone g.zone)::date + 6 then return 'a week is already filled'; end if;
  day := greatest(coalesce(last_day + g.every_days, '-infinity'), (now() at time zone g.zone)::date + 2);
  at := (day + g.post_at) at time zone g.zone;
  select * into p from reel_pick();
  if p.name is null then return 'the bank is empty: add scripts'; end if;
  select * into s from reel_scripts where name = p.name;
  insert into reel_jobs (name, config, post) values (
    day || '-' || s.name || '-s1', jsonb_build_object('style', '3d', 'script', s.name),
    jsonb_set(s.post, '{experiment,picked_because}', to_jsonb(p.why)) || jsonb_build_object('status', g.post_status, 'scheduled_for', at));
  update reel_scripts set used_at = now(), why = p.why where name = s.name;
  return s.name || ' for ' || day || '. ' || p.why;
end $$;
revoke all on function reel_autofeed(), reel_pick() from public;
do $$ begin  -- Supabase gives its web roles rights of their own
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on function reel_autofeed(), reel_pick() from anon, authenticated;
    revoke all on reel_scripts, reel_feed, reel_results from anon, authenticated;
  end if;
end $$;

-- Once a day, after the view has been filled in:
--   select cron.schedule('reel-autofeed', '17 13 * * *', 'select reel_autofeed()');
-- Remove all of it:
--   select cron.unschedule('reel-autofeed'); drop function reel_autofeed(), reel_pick(); drop view reel_results; drop table reel_feed, reel_scripts;
