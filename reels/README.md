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
 "post": {"hook": "...", "caption": "...", "first_comment": "...", "cta": "bio"}
}
```
- `scenes`: 3 to 7, the kinds in `kit3d/README.md`. The first is `climb`, the last two are `finish` and `end`. The app card is not a scene: `end_card` adds it or leaves it out.
- `format`: race story, weather, cutoff clock, who makes it or pace math. The automatic choice compares these.
- `use_by`: the day before the next race can change the facts. After it the script is refused until somebody reads the sources again.
- `cta`: `bio` or `follow`, for the numbers only.

`python3 reels/bot/script.py check` (needs Pillow) says yes or no in seconds, and runs on every pull request.

**It refuses:** a fact without a source page or reading date; a number, on screen or spoken, that is in none of the facts;
"comment PLAN"; a plan that changes after a missed run or by itself; anything unlimited; prices and guarantees; Western States;
words that would shrink too far to fit; a caption that does not say we are not affiliated; a length outside 20 to 28 seconds.
It cannot tell whether a source really says what the claim says. A person or Claude reads the page when writing the script.

## What is checked while rendering
A failure stops the job, the video is not published, and `problems` in `<id>.json` says why.
1. Before the long render: the script again, the real length of the voice, every stop's elevation and distance, and every word on screen
   drawn with the real code (inside the safe area, no two on top of each other).
2. On the finished file: size, 30 pictures a second, 20 to 28 seconds, loudness, silence, black or frozen pictures, an empty first
   picture, a blank scene, and the voice: a small speech model listens, and every scene must say its own line at its own time.

It does not judge taste, or a mountain that hides the course. The contact sheet `<id>.jpg` is for that.

## Switch it on (database worker)
Render one by hand first, without any switch:
`insert into reel_jobs (name, config, post) values ('2027-..-hardrock-over-50-s1', '{"style":"3d","script":"hardrock-over-50"}', '{"status":"hold", "scheduled_for":"...", "caption":"...", "hook":"..."}');`

Then the automatic feed:
1. Open `bot/autofeed.sql`. Fill in the view `reel_results`: one row per Reel posted at least 48 hours ago, with its script name
   (`experiment.script`), format, race and views at 48 hours. Compare it with last week's numbers by eye.
2. Check that the job status names match `reel_tick()`: the file expects `ready` while waiting and `failed` after a failed check.
3. Run the file. Then run the output of `python3 reels/bot/script.py rows` to load the scripts.
4. `select * from reel_pick();` shows the next Reel and the reason. Nothing is made yet.
5. `update reel_feed set on_air = true;` and `select cron.schedule('reel-autofeed', '17 13 * * *', 'select reel_autofeed()');`
6. New Reels are saved on `hold`. When two have come out well: `update reel_feed set post_status = 'queued';` and nobody needs to look.

**Off:** `update reel_feed set on_air = false;` It also switches itself off after two failed Reels in a row.
**Remove:** the last lines of `autofeed.sql`. Old jobs with a full race.json keep working either way.

## How it chooses the next one
1. Every format gets a score: its average views at 48 hours, counted as if it also had 3 ordinary posts. So one lucky video does not decide.
2. The best score goes next, but not the same race twice in a row.
3. Every 4th Reel is the format with the fewest results, so new ideas get a chance.
4. A format with 3 or more posts under 400 views on average is dropped (`stop_below`).
5. The reason is saved with the post, in `experiment.picked_because`.

It keeps a week filled, one Reel every 2 days (`every_days`). Twelve scripts last about 24 days, so add new ones before that.

## Cost
This repository is public, so GitHub Actions is free on standard machines, without a monthly limit. If it is ever made private the
free limit is 2,000 minutes a month. At one Reel every 2 days: about 15 Reels x 10 minutes = 150 minutes, plus about 360 for looking for work every 2 hours (each look counts as a full minute). About 510 in all.
