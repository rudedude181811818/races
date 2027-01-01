# Pick films: three made-up runners, one cutoff, the viewer picks one

30 seconds, no voice, own music. A race clock runs over real mountains (San Juans, Colorado) from sunrise through the night to the next morning; the sun and the shadows follow the clock.
Three pins run one line at their own paces. The answer comes at the end, so there is a reason to stay. First film: `pick-abc-v1`, Instagram Jan 6, 2027 (idea 189).

1. `film.json` holds everything: `runners` ([until mile, minutes a mile] steps), `cutoff_h`, `clock` ([second of the film, minute of the race]), `words` (second, line, small line), `path` (the course on the picture). The runners must be called A, B and C; the words "made-up" stay on the first screen.
2. `python3 dem.py` once (height data, about 20 s), then at the same time `python3 terr.py all` (61 backgrounds, about 90 s) and `python3 sound.py`.
3. `python3 prep.py` prints every finish time and where the lead changes. Check each sentence in `words` against it.
4. `node render.cjs still`, `python3 sheet.py`, LOOK at the three sheets. Then `node render.cjs video <name>` (about 1 minute) and `python3 ../bot/qc.py <name>.mp4`.

Needs numpy, scipy, opencv-python-headless, pillow, playwright, ffmpeg. Say in the caption that the runners are invented, the paces include stops, and the course is drawn.
