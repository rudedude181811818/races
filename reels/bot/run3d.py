"""3D race Reels (reel_jobs.config with "style": "3d"): one race.json in, a finished video out. Format: reels/kit3d/README.md."""
import json, os, re, shutil, subprocess, sys, tarfile
from pathlib import Path

import run

KIT = Path(__file__).resolve().parent.parent / "kit3d"
NEEDS = {
    "climb": ("lines", "from", "to"),
    "reveal": ("lines",),
    "stat": ("lines", "number", "from", "to"),
    "peak": ("lines", "at", "label"),
    "clock": ("hours",),
    "field": ("start", "finish", "started", "finished"),
    "finish": ("lines", "label"),
    "end": ("lines", "fine_print"),
    "app": ("lines",),
}
MUSIC = run.BEDS


def problems_in(cfg):
    bad = []
    names = [w[0] for w in cfg.get("waypoints", []) if len(w) == 6] + ["Finish"] * bool(cfg.get("out_and_back"))
    if len(names) < 6 or len(cfg.get("bounds", [])) != 4 or "over" not in cfg:
        bad.append("needs bounds, over, and at least 6 waypoints of [name, lat, lon, elevation ft, kind, official mile]")
    if cfg.get("music", "tip-4-tokyo-dreams") not in MUSIC:
        bad.append(f"music must be one of {sorted(MUSIC)}")
    scenes = cfg.get("scenes") or []
    types = [s.get("type") for s in scenes]
    closing = ["finish", "end"] if cfg.get("length_s") and "app" not in types else ["finish", "end", "app"]  # only a small script may leave the app out
    if not 3 + len(closing) - 1 <= len(scenes) <= 9 or types[:1] != ["climb"] or types[-len(closing):] != closing:
        bad.append(f"{2 + len(closing)} to 9 scenes: starts with climb, ends with {', '.join(closing)}")
    for i, s in enumerate(scenes):
        missing = [k for k in (*NEEDS.get(s.get("type"), ("type",)), "say") if not s.get(k)]
        if missing:
            bad.append(f"scene {i} ({s.get('type')}): missing {', '.join(missing)}")
        for k in ("from", "to", "at"):
            if k in s and s[k] not in names:
                bad.append(f"scene {i}: {k} {s[k]!r} is not a waypoint")
        bad += [f"scene {i}: {ln[0]!r} is too long for one line" for ln in s.get("lines", []) if len(ln[0]) > 22]
        bad += [f"scene {i}: fine print line over 66 letters" for ln in s.get("fine_print", []) if len(ln) > 66]
    if not any("approximate" in ln for s in scenes for ln in s.get("fine_print", [])):
        bad.append("the fine print must say the course line is approximate")
    return bad


def route_problems(cfg, r):
    """A stop typed in the wrong place shows up as a wrong elevation or as a leg longer than the real trail."""
    bad, stops = [], r["stops"]
    for s in stops:
        if s["want_ft"] and abs(s["got_ft"] - s["want_ft"]) > 500:
            bad.append(f"{s['name']}: elevation there is {s['got_ft']:.0f} ft, expected {s['want_ft']}")
    known = [s for s in stops if s["official_mi"] is not None]
    for a, b in zip(known, known[1:]):
        real, drawn = b["official_mi"] - a["official_mi"], b["drawn_mi"] - a["drawn_mi"]
        if drawn > real * 1.5 + 0.7:
            bad.append(f"{a['name']} to {b['name']}: drawn {drawn:.1f} miles, really {real:.1f}. One of them is in the wrong place")
    if len(known) < 2:
        bad.append("give the official mile for at least the start and the finish (or turnaround)")
    else:
        share = (known[-1]["drawn_mi"] - known[0]["drawn_mi"]) / (known[-1]["official_mi"] - known[0]["official_mi"])
        if share < 0.6:
            bad.append(f"the drawn course is only {share:.0%} of the official distance. Add waypoints")
    top = cfg.get("high_point_ft")
    if top and abs(r["high_ft"] - top) > 300:
        bad.append(f"highest point drawn is {r['high_ft']:.0f} ft, the race says {top}")
    return bad


def music_note(kit, bed):
    """What the unpacked kit says about the right to use this music: file name and the lines that name the bed or a licence. "" = it says nothing."""
    out = []
    for f in sorted(kit.rglob("*")):
        if f.is_file() and f.suffix.lower() in (".md", ".txt", ".json", "") and f.stat().st_size < 60000:
            lines = [ln.strip() for ln in f.read_text(errors="ignore").splitlines()]
            hits = [ln[:200] for ln in lines if re.search(rf"licen[cs]e|royalty|pixabay|mixkit|creative commons|\bCC0\b|\bCC[ -]BY|{re.escape(bed)}", ln, re.I)]
            if hits:
                out.append(f"{f.name}: " + " / ".join(hits[:6]))
    return " | ".join(out)[:900]


def render(cfg, video):
    """Returns (scene times, problems). Leaves the route map next to the video for a human-style look."""
    job, tts, kit = run.ROOT / "race", run.ROOT / "tts", run.ROOT / "kit"
    for d in (job / "build", tts, kit):
        d.mkdir(parents=True, exist_ok=True)
    (job / "race.json").write_text(json.dumps(cfg))
    for f in ("kokoro-v1.0.onnx", "voices-v1.0.bin"):
        if not (tts / f).exists():
            (tts / f).write_bytes(run.get(f"{run.VOICE}/{f}"))
    if not any(kit.iterdir()):
        (run.ROOT / "kit-v3.tgz").write_bytes(run.get(f"{run.LIB}/kit-v3.tgz"))
        with tarfile.open(run.ROOT / "kit-v3.tgz") as z:
            z.extractall(kit, filter="data")
    music = next(p for p in kit.rglob("music") if p.is_dir() and any(p.glob("tip-4*")))
    cfg["music_note"] = music_note(kit, cfg.get("music", "tip-4-tokyo-dreams"))
    env = {**os.environ, "KOKORO": str(tts), "MUSIC": str(music), "PYTHONPATH": str(KIT)}

    def step(*args):
        r = subprocess.run(args, cwd=job, env=env, stderr=subprocess.PIPE, text=True)
        if r.returncode:
            print(r.stderr, file=sys.stderr)
            what = "ground and light" if args[1] == "-c" else Path(args[1]).name
            why = "stopped by the machine, most likely out of memory" if r.returncode < 0 else (r.stderr.strip().splitlines() or ["failed"])[-1]
            raise RuntimeError(f"{what}: {why}")

    step(sys.executable, str(KIT / "voice.py"))  # first, because a wrong length costs a minute here and ten at the end
    t = json.loads((job / "build/t.json").read_text())
    times = [t[str(i)] for i in range(len(t))]
    least, most = cfg.get("length_s", (0, 999))
    if not least <= times[-1][1] <= most:
        return [], [f"the voice takes {times[-1][1]:.1f} seconds, the Reel must be {least} to {most}"]
    for s in ("dem.py", "route.py"):
        step(sys.executable, str(KIT / s))
    shutil.copy(job / "route.jpg", video.with_name(f"{video.stem}-route.jpg"))
    bad = route_problems(cfg, json.loads((job / "route.json").read_text()))
    if bad:
        return [], bad
    step(sys.executable, str(KIT / "audio.py"))
    step(sys.executable, "-c", "import engine; engine.build()")
    if cfg.get("length_s"):
        step(sys.executable, str(KIT / "textcheck.py"))
        bad = json.loads((job / "build/text.json").read_text())
        if bad:
            return [], bad
    step("bash", str(KIT / "render.sh"), str(video))
    return times, []
