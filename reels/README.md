# Race Reels: from a small script to a checked video

| Folder | What it is |
|---|---|
| `scripts/` | One small file per Reel: facts, scenes, voice, caption. This is all a new Reel needs. |
| `courses/` | One file per race: map area, stops, camera distance, light. Shared by all scripts of that race. |
| `bot/` | The robot that GitHub runs: checker (`script.py`), render (`run.py`, `run3d.py`), video checks (`qc.py`), automatic choice (`autofeed.sql`). |
| `kit3d/` | The 3D film itself. |

## A script
```json
{
 "version": 1,
 "course": "hardrock-100",
 "format": "who makes it",
 "use_by": "2027-07-01",
 "facts": [{"claim": "2026: 147 started, 116 finished", "source": "https://...", "read": "2026-12-22"}],
 "scenes": [{"type": "climb", "say": "...", "from": "Governor", "to": "Kroger", "lines": [["1 in 3 finishers", 118], ["was 50", 150, 1]]}],
 "end_card": true,
 "fine_print": "Not affiliated with the race. 2026 numbers: UltraSignup.",
 "post": {"hook": "...", "caption": "...", "first_comment": "...", "cta": "app"}
}
```
- `scenes`: 3 to 7, the kinds in `kit3d/README.md`. The first is `climb`, the last two are `finish` and `end`. The app card is not a scene: `end_card` adds it or leaves it out.
- `format`: race story, weather, cutoff clock, who makes it or pace math. The automatic choice compares these.
- `use_by`: the day before the next race can change the facts. After it the script is refused until somebody reads the sources again.
- `cta`: `app` or `follow`, for the numbers only.
- `badge`: optional, `true` shows the app's icon and name low on the left from the second scene to the question. Left out, the film is the same as before. A job can also say it: `{"style":"3d","script":"...","badge":true}`.

`python3 reels/bot/script.py check` (needs Pillow) says yes or no in seconds, and runs on every pull request.

**It refuses:** a fact without a source page or reading date; a number, on screen or spoken, that is in none of the facts;
"comment PLAN"; "link in bio"; a plan that changes after a missed run or by itself; anything unlimited; prices and guarantees; Western States;
words that would shrink too far to fit; a caption that does not say we are not affiliated; a length outside 20 to 28 seconds.
A temperature needs a `second` page from another site: a race story once said 105 degrees, the weather station 107.
It cannot tell whether a source really says what the claim says. A person or Claude reads the page when writing the script.

## What is checked while rendering
A failure stops the job, the video is not published, and `problems` in `<id>.json` says why.
1. Before the long render: the script again, the real length of the voice, every stop's elevation and distance, and every word on screen
   drawn with the real code (inside the safe area, no two on top of each other).
   No word may sit under Instagram's like and share buttons (right of 960, below 1000 pixels).
2. On the finished file: loudness (-17 to -13 LUFS), clipping, a sound or voice that runs past the picture, size, 30 pictures a second, 20 to 28 seconds, silence, black or frozen pictures, an empty first
   picture, a blank scene, and the voice: a small speech model listens, and every scene must say its own line at its own time.

`<id>.json` also gets `numbers`: every number people see or hear, where, and the page behind it. And `music_note`: what the kit says about the licence.
A film made elsewhere: `python3 reels/bot/qc.py film.mp4` checks its sound and picture. Exit 1 means do not queue it.

It does not judge taste, or a mountain that hides the course. The contact sheet `<id>.jpg` is for that.

## Switch it on (database worker)
Render one by hand first, without any switch:
`insert into reel_jobs (name, config, post) values ('2027-..-hardrock-over-50-s1', '{"style":"3d","script":"hardrock-over-50"}', '{"status":"hold", "scheduled_for":"...", "caption":"...", "hook":"..."}');`

Then the automatic feed:
1. Run `bot/autofeed.sql`. `select * from reel_results;` and `select * from reel_calendar where at > now() order by at;` must look like the real numbers and the real queue.
2. Run the output of `python3 reels/bot/script.py rows` to load the scripts. Mark the ones already made by hand:
   `update reel_scripts set used_at = now() where name in (...);`
3. `select * from reel_pick();` shows the next Reel and the reason. Nothing is made yet.
4. `update reel_feed set on_air = true where one;` and the `cron.schedule` line at the end of the file. Every run writes its answer in `aimax_runs`.
5. New Reels are saved on `hold`, and the daily look check of the Instagram bot releases them. After some good ones:
   `update reel_feed set post_status = 'queued' where one;` and nobody needs to look.

**Off:** `update reel_feed set on_air = false where one;` It also switches itself off after two failed Reels in a row, or when its last 6 Reels average under 400 views.
**Remove:** the last lines of `autofeed.sql`. Old jobs with a full race.json keep working either way.

## How it chooses the next one
1. The day: the first of the next 14 days with a free place (4:40 PM, then 7:10 AM Central). Never more than 2 Reels a day, counting everybody's and the ones on hold.
   At least 2 days between two automatic ones (`every_days`).
2. Never a race that is also on the calendar that day, the day before or the day after.
3. Every format gets a score: its average views at 48 hours, counted as if it also had 3 ordinary posts. So one lucky video does not decide. The best score goes next.
4. Every 4th Reel is the format with the fewest results, so new ideas get a chance.
5. A format with 3 or more posts under 400 views on average is dropped (`stop_below`).
6. The reason is saved with the post, in `experiment.picked_because`.

When every script is used it says "the bank is empty". New scripts are new files here, then step 2 again.

## Cost
This repository is public, so GitHub Actions is free on standard machines, without a monthly limit. If it is ever made private the
free limit is 2,000 minutes a month. At one Reel every 2 days: about 15 Reels x 10 minutes = 150 minutes, plus about 360 for looking for work every 2 hours (each look counts as a full minute). About 510 in all.
