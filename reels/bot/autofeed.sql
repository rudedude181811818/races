-- Fills the Reel queue by itself. Free: it only adds a row to reel_jobs, GitHub does the work.
-- OFF until somebody runs:  update reel_feed set on_air = true;
-- The rule for choosing is in reel_pick(), the rule for the day in reel_autofeed(). Tested on Postgres 16 by tests/reel_autofeed.sh.

create table if not exists reel_scripts (     -- the bank: one row per file in reels/scripts, made by "script.py rows"
  name text primary key, format text not null, course text not null, use_by date not null, post jsonb not null,
  used_at timestamptz, why text);             -- why is empty when a person used the script by hand
create table if not exists reel_feed (        -- the switch and its settings, always one row
  one boolean primary key default true check (one),
  on_air boolean not null default false,
  post_status text not null default 'hold' check (post_status in ('hold', 'queued')),
  per_day int not null default 2 check (per_day between 1 and 2),        -- all Reels of that day together, also those made by others
  every_days int not null default 2 check (every_days between 1 and 14), -- at least this many days between two automatic ones
  days_ahead int not null default 14 check (days_ahead between 3 and 30),
  slots time[] not null default '{16:40,07:10}', zone text not null default 'America/Chicago',
  stop_below numeric not null default 400);   -- a format with 3 or more posts under this average is dropped; 6 automatic Reels under it switch everything off
insert into reel_feed default values on conflict do nothing;
alter table reel_scripts enable row level security;   -- no policies: only the service role reads or writes
alter table reel_feed enable row level security;

-- One row per posted race Reel with views read at about 48 hours. script and format are empty for older Reels.
create or replace view reel_results with (security_invoker = true) as
  select p.experiment->>'script' as script, p.experiment->>'story_format' as format, p.experiment->>'race_slug' as course,
         s.views::numeric as views_48h, p.published_at as posted_at, p.experiment ? 'picked_because' as automatic
  from ig_post_scores s join social_posts p on p.id = s.id
  where s.at_48h and p.published_at < now() - interval '48 hours' and s.format in ('race_terrain', '3d-v1');

-- Everything on the Instagram calendar: posted, queued, on hold, or still being made.
create or replace view reel_calendar with (security_invoker = true) as
  select p.scheduled_for as at, p.source = '100mc-clip' as reel, p.source_video_id as name, p.experiment->>'race_slug' as race, p.experiment ? 'picked_because' as automatic
  from social_posts p
  where p.platform = 'instagram' and p.scheduled_for is not null and p.status not in ('skipped', 'failed', 'rejected')
  union all
  select (j.post->>'scheduled_for')::timestamptz, true, j.name, j.post#>>'{experiment,race_slug}', j.post->'experiment' ? 'picked_because'
  from reel_jobs j where j.status in ('ready', 'copying') and j.post->>'scheduled_for' is not null;

-- Is this race on the calendar on that day, the day before or the day after? "wasatch-100" and "wasatch-front-100" are one race; lists carry the name in the file name.
create or replace function reel_race_near(p_course text, p_day date, p_zone text) returns boolean language sql stable set search_path = public as $$
  select exists (select 1 from reel_calendar c
    where c.reel and (c.at at time zone p_zone)::date between p_day - 1 and p_day + 1
      and (split_part(c.race, '-', 1) = split_part(p_course, '-', 1) or c.name ~ ('(^|-)' || split_part(p_course, '-', 1) || '(-|\.|$)')))
$$;

-- Which unused script is next, and why, in one sentence a person can check. With a day: only races that are not on the calendar around it.
create or replace function reel_pick(p_day date default null) returns table (name text, why text) language sql stable set search_path = public as $$
  with overall as (select coalesce(avg(views_48h), 0) m from reel_results where views_48h is not null),
  f as (  -- a format's score: its average, pulled towards the overall average as if it had 3 more ordinary posts
    select s.format, count(r.views_48h) n, avg(r.views_48h) a, (coalesce(sum(r.views_48h), 0) + 3 * o.m) / (count(r.views_48h) + 3) score
    from (select distinct format from reel_scripts) s cross join overall o left join reel_results r on r.format = s.format group by s.format, o.m),
  used as (select count(*) c from reel_scripts where why is not null),
  recent as (select course from reel_scripts where used_at is not null order by used_at desc limit 1),
  ok as (
    select s.name, s.format, s.course, f.n, f.a, f.score, (select c from used) % 4 = 3 as try_new
    from reel_scripts s join f using (format), reel_feed g
    where s.used_at is null and s.use_by > coalesce(p_day, current_date) + 21 and not (f.n >= 3 and f.a < g.stop_below)
      and (p_day is null or not reel_race_near(s.course, p_day, g.zone)))
  select ok.name, case when try_new then format('Every 4th Reel tests the format with the fewest results: "%s" has %s.', ok.format, n)
                       when n = 0 then format('No results yet for "%s", so it counts as average (%s views).', ok.format, round(score))
                       else format('"%s" scores %s: %s posts with %s views on average at 48 hours.', ok.format, round(score), n, round(a)) end
  from ok
  order by (ok.course = (select course from recent)) is true,  -- never the same race twice in a row if there is another
           case when try_new then n end nulls last, score desc, ok.name
  limit 1
$$;

-- Adds one Reel when there is a free place. Returns what it did. Run once a day.
create or replace function reel_autofeed() returns text language plpgsql set search_path = public as $$
declare g reel_feed; p record; s reel_scripts; day date; slot time; at_ timestamptz; low numeric; today date; free int := 0;
begin
  select * into g from reel_feed for update;  -- two runs at once wait for each other
  if not g.on_air then return 'off'; end if;
  if (select count(*) from (select status from reel_jobs where config ? 'script' order by id desc limit 2) x where status = 'failed') = 2 then
    update reel_feed set on_air = false where one;
    return 'switched off: two Reels in a row failed their checks';
  end if;
  select avg(views_48h) into low from (select views_48h from reel_results where automatic order by posted_at desc limit 6) x having count(*) = 6;
  if low < g.stop_below then
    update reel_feed set on_air = false where one;
    return format('switched off: the last 6 automatic Reels have %s views on average', round(low));
  end if;
  if exists (select 1 from reel_jobs where status in ('ready', 'copying')) then return 'a Reel is still waiting to be rendered'; end if;
  today := (now() at time zone g.zone)::date;
  if not exists (select 1 from reel_scripts where used_at is null and use_by > today + 23) then return 'the bank is empty: add scripts'; end if;
  for day in select today + i from generate_series(2, g.days_ahead) i loop
    continue when (select count(*) from reel_calendar c where c.reel and (c.at at time zone g.zone)::date = day) >= g.per_day;
    continue when exists (select 1 from reel_calendar c where c.automatic and abs((c.at at time zone g.zone)::date - day) < g.every_days);
    foreach slot in array g.slots loop
      at_ := (day + slot) at time zone g.zone;
      continue when exists (select 1 from reel_calendar c where abs(extract(epoch from c.at - at_)) < 7260);  -- reel_tick() holds a post within 2 hours of another
      free := free + 1;
      select * into p from reel_pick(day);
      continue when p.name is null;
      select * into s from reel_scripts where name = p.name;
      insert into reel_jobs (name, config, post, created_by) values (
        day || '-' || s.name || '-s1', jsonb_build_object('style', '3d', 'script', s.name),
        jsonb_set(s.post, '{experiment}', s.post->'experiment' || jsonb_build_object('picked_because', p.why, 'post_slot', case when slot < '12:00' then 'early(5-9)' else 'afternoon(14-17)' end))
          || jsonb_build_object('status', g.post_status, 'scheduled_for', at_), 'reel autofeed');
      update reel_scripts set used_at = now(), why = p.why where name = s.name;
      return s.name || ' for ' || day || ' ' || to_char(slot, 'HH24:MI') || '. ' || p.why;
    end loop;
  end loop;
  return case when free = 0 then 'every place in the next ' || g.days_ahead || ' days is filled' else 'no script fits a free place: the same race is too close, or its format is dropped' end;
end $$;
revoke all on function reel_autofeed(), reel_pick(date), reel_race_near(text, date, text) from public;
do $$ begin  -- Supabase gives its web roles rights of their own
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on function reel_autofeed(), reel_pick(date), reel_race_near(text, date, text) from anon, authenticated;
    revoke all on reel_scripts, reel_feed, reel_results, reel_calendar from anon, authenticated;
  end if;
end $$;

-- Once a day, with the answer written down (ok = false when it switched itself off or has nothing left to use):
--   select cron.schedule('reel-autofeed', '17 13 * * *', $c$insert into aimax_runs (agent, ok, summary) select 'reel-autofeed', r !~ '^(switched off|the bank)', r from reel_autofeed() r$c$);
-- Off:
--   update reel_feed set on_air = false where one;
-- Remove all of it:
--   select cron.unschedule('reel-autofeed'); drop function reel_autofeed(), reel_pick(date), reel_race_near(text, date, text); drop view reel_results, reel_calendar; drop table reel_feed, reel_scripts;
