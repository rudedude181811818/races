# Box films: one box is one mile

A quick film (19 seconds, about 20 seconds to render, no voice) for posts about the RUNNER, not about a race: what 100 miles means for you.
Same look as the weekly "Zero to 100" film, so the account feels like one brand. Films: `zero` (who we are, for the top of every profile), `walk` and `gels` (what 60 energy gels cost), `mile80` (one box is one runner: how many felt sick), and two for the people around the runner: `crew` (30 hours of crewing, half an hour together) and `say80` (what not to say at mile 80, from guides/how-to-volunteer-at-an-aid-station.md).
`tally` is drawn by `tally.html` (`"page"` in films.json): the First 100 Tee, one mark a mile. Its marks come from the print file (tally.png), its shirt picture is the printer's preview (tee.jpg), so never call it a photo.

1. Add a film to `films.json`. `sc` = six scenes at fixed times: [start, white line, orange line, small line, boxes filled at the end of it]. Scene 5 needs an empty small line (it counts the miles), scene 6 is the end.
   `marks` = boxes that keep their number, `cream` = how many first boxes are cream, `q` = the question at the end, `sub` = the line under it, `hop` = a number that jumps around the boxes at the end.
   Optional: `n` = fewer boxes than 100, `unit` = the word that counts them, `pay` = up to two prices of one box, added up live under the grid (film `gels`; needs `n` of 60 or less),
   `last` = how many boxes at the end are green (1 if left out),
   `count` = the mile number, very big, under a short grid (film `record31`; needs `n` of 40 or less),
   `zoom` = how close the camera goes at the start (7.9 if left out; 0.5 for a film whose boxes fill fast in scene 2, like `say80`, or the picture stands still).
2. `python3 sound.py <film>`, then `node render.cjs still <film>` and LOOK at the eight pictures, then `node render.cjs video <film>`.
3. `python3 ../bot/qc.py <film>.mp4` must say ok.

Every number has to be plain arithmetic, or come from our own plans or a race's own page. At most one a week, so it stays special.
