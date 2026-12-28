# Race Reel renderer

Turns one row of the Supabase table `reel_jobs` into a finished 1080x1920 Reel. No Claude time, no storage key needed.

1. Insert a row in `reel_jobs` (`name`, `config`, `post`, optional `idea_id`).
2. The `race-reel` workflow (every 2 hours, or run it by hand) renders the oldest unanswered job with the race-reels kit,
   checks it, and publishes `<id>.mp4` to the `reels` release and `<id>.json` + `<id>.jpg` (contact sheet) to the `reel-out` branch.
3. `reel_tick()` in Supabase (every 10 minutes) copies the video to `social-100mc/clips/<name>.mp4` and adds the
   Instagram post from `post`. A failed check sets the job to `failed` with the reason. Fix the config in a new row.

Start a render now: `gh api -X POST repos/rudedude181811818/races/actions/workflows/race-reel.yml/dispatches -f ref=main`
One job before the older ones: add `-f 'inputs[job]=20'`. Runs with a job number render side by side; the queue without one stays one at a time.

Listen to finished videos in storage: `gh api -X POST repos/rudedude181811818/races/actions/workflows/reel-listen.yml/dispatches -f ref=main -f 'inputs[clips]=a.mp4 b.mp4'`.
The run's log has one HEARD line per video: what two speech models hear, length, loudness, silences. It changes nothing.

## Three ways to ask for a Reel
- Small script (use this one): `config` = `{"style": "3d", "script": "<file name in reels/scripts>"}`. Stricter checks, 20 to 28 seconds. See ../README.md.
  Add `"ending": "open"` to keep the race and the last question on screen while the app is named, instead of the
  full-screen phone (test on YouTube since Dec 28, 2026: about 7 in 10 of the remaining viewers left during the phone).
- 3D race film, for one race: `config` = a race.json with `"style": "3d"`. This is the default look. Format: ../kit3d/README.md
  (about 20 minutes to render). Save it with post `status` `hold`, look at the contact sheet and map, then set the post to `queued`.
- Flyover, for lists of several races: the config below.

## config (flyover)
- `bed`: ad-1-glitter-pop, ad-2-glitter-nights, ad-3-throwback or tip-4-tokyo-dreams.
- `scenes`: 3 to 8. The first is a `hook`, the last is an `end`. Each has `map`, `kind`, `text`, `say` (the voice-over,
  which also sets the length) and `part` (which stretch of the flight to show, 0 to 1).
  - `hook`: three `[text, "CREAM" | "ORANGE"]` lines, then one small line.
  - `fact`: name, place and date, the big orange fact, one small line.
  - `bar`: name, place and date, climbing in feet as a number, the same as text, one small line.
  - `end`: line, orange line, site address, fine print (two lines split by a newline), question.
- `maps`: only for places the kit does not have yet.
  `area` = [lat, lon, half width km, half height km, 14]. `path` = [[x, y] start, [x, y] end, height above ground at the
  start and end in metres, compass direction at the start and end, how much taller to draw the hills]. x and y are 0 to 1
  from the top left of the map. The card covers the horizon, so fly over the mountains, not towards them: the ground
  under the card is what people see.

## post
`status` (`queued` or `hold`), `scheduled_for`, `caption`, `hook`, `experiment`. A post that would land within 2 hours of
another one, or whose time has passed, is saved as `hold` with the reason in `error`.

## What gets checked
For 3D: every stop's elevation and the length of each leg against the official miles. For both: text fits its card, size, length 15 to 45 s, loudness, the voice read back by speech recognition, and that no map is blank.
The check cannot judge taste: look at the contact sheet for a new map.
