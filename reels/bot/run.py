"""Race Reel renderer (100 Mile Supply). Runs on GitHub Actions.

Supabase table reel_jobs holds one JSON config per Reel (status 'ready'). This script renders the next one with the
race-reels kit, checks the result, and leaves <id>.mp4, <id>.jpg and <id>.json in out/. The workflow publishes them;
reel_tick() in Supabase then copies the video into storage and queues the post. See README.md for the config format.
"""
import difflib, http.client, json, os, random, re, shutil, subprocess, sys, tarfile, time, urllib.error, urllib.request
from pathlib import Path

SB = "https://qgwbrwqyeyvrilwemtvy.supabase.co"
KEY = "sb_publishable_LQ6IgwAKwQwHomzFB5HAnA_CsjuQBsZ"  # public read-only key; RLS only shows ready jobs
LIB = f"{SB}/storage/v1/object/public/social-100mc/library"
VOICE = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0"
KIT = os.environ.get("REEL_KIT", "race-reels-v10.json")
ROOT = Path("work").resolve()
RUN, OUT = ROOT / "run", Path("out").resolve()
KINDS = {"hook": 4, "fact": 4, "bar": 5, "end": 5}
BEDS = {"ad-1-glitter-pop", "ad-2-glitter-nights", "ad-3-throwback", "tip-4-tokyo-dreams"}


def get(url, headers=None, tries=6, wait=15):
    """Downloads a file. A busy server (429, 5xx, no answer) is asked again after 15, 30, 60... seconds (same rule as readdb.mjs)."""
    name = url.split("?")[0].rsplit("/", 1)[-1]
    for i in range(1, tries + 1):
        asked = 0  # seconds a busy server asked to be left alone (Retry-After)
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=headers or {}), timeout=120).read()
        except urllib.error.HTTPError as e:
            why, again = f"HTTP {e.code}", e.code >= 500 or e.code in (408, 425, 429)
            after = (e.headers or {}).get("Retry-After") or ""
            asked = min(int(after), 300) if after.isdigit() else 0
        except (OSError, http.client.HTTPException) as e:
            why, again = f"{type(e).__name__}: {e}"[:200], True
        if not again or i == tries:
            raise RuntimeError(f"{name} failed after {i} {'try' if i == 1 else 'tries'}: {why}")
        pause = max(min(wait * 2 ** (i - 1), 300) * random.uniform(0.8, 1), asked)
        print(f"{name}, try {i} of {tries}: {why}. Trying again in {pause:.0f} s", flush=True)
        time.sleep(pause)


def next_job():
    """The only read of the job list in a run: the workflow saves the answer in job.json and passes that on."""
    try:
        rows = json.loads(get(f"{SB}/rest/v1/reel_jobs?status=eq.ready&select=id,name,config&order=id.asc", {"apikey": KEY}))
    except (RuntimeError, ValueError) as e:
        sys.exit(f"::error::No Reel was looked for, the next run tries again. {e}")
    done = {p.stem for p in Path(os.environ.get("DONE_DIR", "done")).glob("*.json")}
    only = os.environ.get("REEL_JOB", "").strip()  # one urgent job may go before older ones
    return next((r for r in rows if str(r["id"]) not in done and only in ("", str(r["id"]))), None)


def problems_in(cfg):
    bad = []
    if cfg.get("bed") not in BEDS:
        bad.append(f"bed must be one of {sorted(BEDS)}")
    maps = cfg.get("maps") or {}
    for name, m in maps.items():
        if not re.fullmatch(r"[a-z0-9]{2,30}", name) or len(m.get("area", [])) != 5 or len(m.get("path", [])) != 7:
            bad.append(f"map {name}: needs a lowercase name, area [lat,lon,half_km,half_km,zoom] and path of 7 values")
    scenes = cfg.get("scenes") or []
    if not 3 <= len(scenes) <= 8:
        bad.append("3 to 8 scenes")
    for i, s in enumerate(scenes):
        if s.get("kind") not in KINDS or len(s.get("text", [])) != KINDS.get(s.get("kind"), -1):
            bad.append(f"scene {i}: bad kind or wrong number of text lines")
        if not re.fullmatch(r"[a-z0-9]{2,30}", s.get("map", "")) or not s.get("say") or len(s.get("part", [])) != 2:
            bad.append(f"scene {i}: needs map, say and part [from,to]")
    if scenes and (scenes[0].get("kind") != "hook" or scenes[-1].get("kind") != "end"):
        bad.append("first scene is the hook, last scene is the end card")
    return bad


def setup(cfg):
    for d in (ROOT / "kit", ROOT / "tts", RUN / "build/tts", RUN / "tiles"):
        d.mkdir(parents=True, exist_ok=True)
    for t in ("kit-long-v1.tgz", "kit-v3.tgz"):
        f = ROOT / t
        if not f.exists():
            f.write_bytes(get(f"{LIB}/{t}"))
        with tarfile.open(f) as z:
            z.extractall(ROOT / "kit", filter="data")
    for f in ("kokoro-v1.0.onnx", "voices-v1.0.bin"):
        if not (ROOT / "tts" / f).exists():
            (ROOT / "tts" / f).write_bytes(get(f"{VOICE}/{f}"))
    # The tarballs may or may not carry a top folder, so find the pieces and put them where the kit looks.
    music = next(p for p in (ROOT / "kit").rglob("music") if p.is_dir() and any(p.glob("tip-4*")))
    want = ROOT / "kit/kit-v3/music"
    if music != want:
        want.parent.mkdir(parents=True, exist_ok=True)
        want.symlink_to(music)
    longkit = next((ROOT / "kit").rglob("compose.py")).parent
    for p in longkit.iterdir():
        dest = RUN / p.name
        if p.name not in ("build", "tiles") and not dest.exists():
            shutil.copytree(p, dest) if p.is_dir() else shutil.copy(p, dest)
    shutil.copy(next(longkit.rglob("timeline.json")), RUN / "build/timeline.json")
    for name, src in json.loads(get(f"{LIB}/{KIT}"))["files"].items():
        (RUN / name).write_text(src)
    (RUN / "job.json").write_text(json.dumps(cfg))
    patch("reel2.py", "K=sys.argv[1];R=CFG[K]['R']", """J=json.load(open('job.json'))
for _n,_m in J.get('maps',{}).items(): _p=_m['path'];fly.PATH[_n]=(tuple(_p[0]),tuple(_p[1]),*_p[2:])
_col={'CREAM':CREAM,'ORANGE':ORANGE}
CFG['job']=dict(bed=J['bed'],R=[(s['map'],s['kind'],[(t[0],_col[t[1]]) for t in s['text'][:3]]+[s['text'][3]] if s['kind']=='hook' else tuple(s['text']),s['say'],tuple(s['part'])) for s in J['scenes']])
""")
    patch("tiles.py", "def xy(lat,lon,z):", "import json\nAREAS.update({k:tuple(v['area']) for k,v in json.load(open('job.json')).get('maps',{}).items()})\n")


def patch(name, before, extra):
    src = (RUN / name).read_text()
    if src.count(before) != 1:
        raise RuntimeError(f"{name}: kit changed, cannot find {before!r}")
    (RUN / name).write_text(src.replace(before, extra + before))


def kit(*args):
    r = subprocess.run([sys.executable, *args], cwd=RUN, stderr=subprocess.PIPE, text=True)
    if r.returncode:
        print(r.stderr, file=sys.stderr)
        raise RuntimeError(f"{' '.join(args)}: {r.stderr.strip().splitlines()[-1]}")


# Prints the text lines that would run off their card, using the kit's own fonts.
FIT = """
import sys,json
sys.argv=['reel2.py','job']
from reel2 import *
d=ImageDraw.Draw(Image.new('RGB',(W,H)));bad=[]
def w(t,name,size,limit):
    for line in str(t).split('\\n'):
        n=d.textlength(line,font=F(name,size))
        if n>limit: bad.append(f'{line!r} is {n:.0f}px wide, limit {limit}')
def big(t,s,limit):
    f=fit(d,t,s,limit)
    if f.size<64: bad.append(f'{t!r} shrinks to {f.size}px')
for m,kind,c,_,_ in R:
    if kind=='hook':
        [big(t,130,900) for t,_ in c[:3]]; w(c[3],'SemiBold',52,910)
    elif kind=='fact': big(c[0],112,860); w(c[1],'SemiBold',46,880); big(c[2],132,820); w(c[3],'SemiBold',48,880)
    elif kind=='bar': big(c[0],124,860); w(c[1],'SemiBold',46,880); big(c[3],118,860); w(c[4],'SemiBold',46,880)
    else: big(c[0],118,860); big(c[1],118,860); w(c[2],'Bold',60 if len(c[2])<24 else 54,850); w(c[3],'Medium',38,890); w(c[4],'Bold',60,880)
json.dump(bad,open('build/fit.json','w'))
"""


def words(s):
    return re.sub(r"[^a-z ]", " ", s.lower().replace("-", " ").replace("'", "")).split()


def check(cfg, video, times, flat_check=True, script=False):  # script = made from a small script: the stricter checks
    """Returns (facts about the video, list of problems, contact sheet)."""
    import numpy as np
    import soundfile as sf
    from faster_whisper import WhisperModel
    from PIL import Image

    bad = []
    info = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "stream=width,height:format=duration", "-of", "json", str(video)]))
    size = next([s["width"], s["height"]] for s in info["streams"] if "width" in s)
    secs = float(info["format"]["duration"])
    if size != [1080, 1920]:
        bad.append(f"size {size}")
    if not script and not 15 <= secs <= 45:
        bad.append(f"length {secs:.1f}s")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(video), "-ar", "16000", "-ac", "1", str(ROOT / "say.wav")], check=True)
    audio, _ = sf.read(ROOT / "say.wav", dtype="float32")
    ears = WhisperModel("base.en", compute_type="int8")
    spoken = list(ears.transcribe(audio, word_timestamps=True)[0])
    heard = " ".join(s.text for s in spoken).strip()
    import qc
    loud, wrong = qc.sound_problems(video, max((w.end for s in spoken for w in s.words or []), default=None))
    bad += wrong
    lines = " ".join(s["say"] for s in cfg["scenes"])
    match = difflib.SequenceMatcher(None, words(lines), words(heard)).ratio()
    if script:
        said, wrong = qc.voice_problems(cfg["scenes"], times, [(w.start, w.end, w.word) for s in spoken for w in s.words or []],
                                       again=lambda a, b: " ".join(s.text for s in ears.transcribe(audio[int(a * 16000):int(b * 16000)])[0]))
        match = min(said)
        bad += wrong + [p for p in qc.picture_problems(video, times, cfg["length_s"]) if p not in bad]
    elif match < 0.75:
        bad.append(f"speech read-back only {match:.0%} like the script")
    # Contact sheet: the middle of every scene, with a white-out / black-out check on the picture itself.
    shots = []
    for i, (a, b) in enumerate(times):
        f = ROOT / f"shot{i}.png"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{(a + b) / 2:.2f}", "-i", str(video), "-frames:v", "1", "-vf", "scale=432:768", str(f)], check=True)
        im = Image.open(f).convert("RGB")
        shots.append(im)
        land = np.asarray(im.convert("L"))[470:600]
        if flat_check and land.std() < 7:
            bad.append(f"scene {i}: the map is almost blank")
    sheet = Image.new("RGB", (432 * 4, 768 * ((len(shots) + 3) // 4)))
    for i, im in enumerate(shots):
        sheet.paste(im, (i % 4 * 432, i // 4 * 768))
    return {"length_s": round(secs, 1), **loud, "speech_match": round(match, 3), "heard": heard}, bad, sheet


def main():
    OUT.mkdir(exist_ok=True)
    job = json.loads(Path(sys.argv[1]).read_text()) if len(sys.argv) > 1 else next_job()
    if not job:
        print("nothing to render")
        return
    cfg, result = job["config"], {"id": job["id"], "name": job["name"], "ok": False}
    try:
        video = OUT / f"{job['id']}.mp4"
        import script
        small, cfg, bad = script.from_job(cfg)  # a small script (reels/scripts) becomes a full config here
        if bad:
            result.update(problems=bad)
            return
        if cfg.get("style") == "3d":
            import run3d
            times, bad = [], run3d.problems_in(cfg)
            if not bad:
                times, bad = run3d.render(cfg, video)
            if not bad:
                facts, bad, sheet = check(cfg, video, times, flat_check=False, script=bool(small))
                sheet.save(OUT / f"{job['id']}.jpg", quality=85)
                result.update(facts, bytes=video.stat().st_size, music=cfg.get("music"), music_note=cfg.get("music_note"))
                if small:
                    result["numbers"] = script.number_sources(small)  # every number in the film and the page behind it
                if bad:
                    video.unlink()  # a video that failed its checks is never published; the contact sheet stays
            result.update(ok=not bad, problems=bad)
            return
        bad = problems_in(cfg)
        if not bad:
            setup(cfg)
            (RUN / "fit.py").write_text(FIT)
            kit("fit.py")
            bad = json.loads((RUN / "build/fit.json").read_text())
        if not bad:
            kit("tiles.py", *sorted({s["map"] for s in cfg["scenes"]}))
            kit("reel2.py", "job", "tts", "audio", "video")
            shutil.copy(RUN / "build/r2_job.mp4", video)
            facts, bad, sheet = check(cfg, video, json.loads((RUN / "build/r2_job_t.json").read_text()))
            sheet.save(OUT / f"{job['id']}.jpg", quality=85)
            result.update(facts, bytes=video.stat().st_size)
            if bad:
                video.unlink()
        result.update(ok=not bad, problems=bad)
    except Exception as e:  # the job must always get an answer, or reel_tick() would wait for it forever
        result["problems"] = [f"{type(e).__name__}: {e}"[:400]]
    finally:
        (OUT / f"{job['id']}.json").write_text(json.dumps(result, indent=1))
        print(json.dumps(result, indent=1))


if __name__ == "__main__":
    main()
