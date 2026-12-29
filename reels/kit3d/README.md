# 3D race Reels (kit3d)

Turns one `race.json` into a finished 1080x1920 Reel: real elevation data, moving sun and night,
the course drawn as a glowing line, voice, music and sound effects. About 10 minutes per race on 4 cores.
Finished examples to copy, in `races/`: hardrock-100 (loop), wasatch-100 (point to point), leadville-100 (out and back).

## The easiest way
Write a small script (../README.md). The rest of this page is for a full race.json, for new courses, and for the scene kinds.

## The easy way: let GitHub render it
Insert a `reel_jobs` row whose `config` is the race.json below with `"style": "3d"` added. See ../bot/README.md. The job checks the route,
the text, the voice and the loudness, and leaves a contact sheet `<id>.jpg` and a course map `<id>-route.jpg` on the reel-out branch.
A stop in the wrong place fails the job with a message that names it. The steps below are for rendering on your own machine.

## Setup (once per machine)
- `pip install kokoro-onnx soundfile scipy scikit-image numba opencv-python-headless pillow`; ffmpeg.
- Voice files kokoro-v1.0.onnx and voices-v1.0.bin from
  github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/ ; `export KOKORO=<folder>`
- Music: unpack library/kit-v3.tgz (bucket social-100mc); `export MUSIC=<folder>/kit-v3/music`
- Needs s3.amazonaws.com (elevation tiles). Copy this folder to local disk first; do not render on the shared drive.

## Make a race (run every command inside the race's own folder, with race.json in it)
1. `python3 ../kit3d/dem.py`      elevation map
2. `python3 ../kit3d/route.py`    draws the course through the waypoints. LOOK at route.jpg and the printout:
   each stop should land within about 150 ft of its real elevation and in the right valley.
   The printed miles come out 5 to 30 percent short because real trails wiggle; the shape is what matters.
3. `python3 ../kit3d/voice.py`    then `python3 ../kit3d/audio.py`
4. `python3 -c "import sys;sys.path.insert(0,'../kit3d');import engine;engine.build()"`   ground and light (1-2 min, once)
5. `python3 ../kit3d/film.py still build/s.jpg 1 5 9 14 20 25 30`   LOOK at the stills, fix race.json, repeat
6. `bash ../kit3d/render.sh out.mp4`   then look at a contact sheet of the finished file
If you change `look`, rebuild the ground with `engine.build(remat=True)`.
If you change `bounds` or `waypoints`, delete build/map.npz and start again at step 1.

## race.json
- `bounds` [north, south, west, east]: the course plus about 5 miles; add more on the side the wide shot looks from.
- `waypoints` [name, lat, lon, elevation ft or null, kind, official mile or null]. Kinds: x exact, a stop (snaps to that
  elevation nearby), p pass (snaps to a saddle), t summit. Names and miles from races.facts.aid_stations.
- `out_and_back`: true draws the same trail home. List the waypoints only as far as the turnaround, with the official miles to there.
  Film scenes can then also use the waypoint name "Finish". `high_point_ft`: optional, checked against the drawn course.
  Laps on one loop: list one lap and leave out any scene that needs the full distance.
- Coordinates: look each stop up (race course page, trailhead, town, pass or peak). Never guess: the route check catches big mistakes, not small ones.
- `look`: treeline_ft, snow 0-1, fall 0-1 (keep under .5 or it fights the line), dry 0-1, sand 0-1 (desert: orange ground, no trees), smooth (about 2 for sand dunes: rounds off noise in the elevation data),
  sun_declination (22 June/July, 10 late August, 5 mid September, -10 October), far_m (110000 for long courses).
- `over`: the wide shot. yaw = compass direction the camera looks. Portrait video wants the LONG side of the course
  running away from the camera. dist/up in metres, about 1.0x and .75x the course length; shift_m [east, south] to centre it.
- scenes, in order: `climb` (hook), `reveal`, `stat`, `peak`, `clock`, `field`, `finish`, then `end` right after `finish`, then `app` last.
  Leave out any scene whose fact is missing or uncertain. `hour` = time of day; best light is 5-7.5 and 16-19.
  At the finish, point the camera (`yaw`) at the mountains, not at flat ground. `lines` = [text, size, 1 for orange]. `say` = the narration for that scene and sets its length.

- `app` (always the last scene): real app screen in a phone plus the App Store search typing "100 Mile Coach". Copy it as is from an
  example race. Files are in kit3d/app/ (real recording, never edit or fake what the app shows).
  `end` before it asks the question and carries `fine_print`; keep its hold at .35 or more.

## Rules
- Facts only from races.facts, re-read the same day. `field` needs real starter and finisher counts for a named year.
- The course line is traced through checkpoints, not GPS. Keep the fine print that says so, and the note under `field`.
- Hook first: the first line must work with the sound off. Keep the race part under 36 seconds; the app card adds about 5.5.
- Flat courses look dull from above: raise `exaggeration` (and change the "1.2x" fine print), or use the older flyover kit.
- When the line is not a real race course, say so in the fine print and give the `stat` scene its own `profile_label`, for example "Dune profile, approximate".
