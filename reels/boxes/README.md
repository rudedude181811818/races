# Box films: one box is one mile

A quick film (19 seconds, about 20 seconds to render, no voice) for posts about the RUNNER, not about a race: what 100 miles means for you.
Same look as the weekly "Zero to 100" film, so the account feels like one brand. First films: `zero` (who we are, for the top of every profile) and `walk`.

1. Add a film to `films.json`. `sc` = six scenes at fixed times: [start, white line, orange line, small line, boxes filled at the end of it]. Scene 5 needs an empty small line (it counts the miles), scene 6 is the end.
   `marks` = boxes that keep their number, `cream` = how many first boxes are cream, `q` = the question at the end, `sub` = the line under it, `hop` = a number that jumps around the boxes at the end.
2. `python3 sound.py`, then `node render.cjs still <film>` and LOOK at the eight pictures, then `node render.cjs video <film>`.
3. `python3 ../bot/qc.py <film>.mp4` must say ok.

Every number has to be plain arithmetic, or come from our own plans or a race's own page. At most one a week, so it stays special.
