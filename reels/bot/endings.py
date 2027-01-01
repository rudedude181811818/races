"""One-time: look at the last seconds of finished films and give them a new address bar (job 1374)."""
import json, subprocess, sys, urllib.request
from pathlib import Path
import cv2, numpy as np
from PIL import Image

BASE = "https://qgwbrwqyeyvrilwemtvy.supabase.co/storage/v1/object/public/social-100mc/clips/"
FILMS = []
BORROW = {"2027-01-11-four-races-48-miles-site": 710, "2027-01-05-half-marathon-time-picks-first-ultra": 689}  # first frame of the last scene
OUT = Path("endings-out"); OUT.mkdir(exist_ok=True)


def fetch(n):
    p = Path(n + ".mp4")
    if not p.exists(): urllib.request.urlretrieve(BASE + n + ".mp4", p)
    return str(p)


def sound(p):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-vn", "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def look():
    from faster_whisper import WhisperModel
    ear, rep = WhisperModel("small.en", compute_type="int8"), {}
    for n in FILMS:
        p = fetch(n); c = cv2.VideoCapture(p); fps, N = c.get(5), int(c.get(7)); fr = []
        want = [max(0, N - 1 - int(fps * s)) for s in np.arange(8.5, -0.01, -0.5)]
        i, cells, last, prev, move = 0, [], None, None, []
        while True:
            ok, f = c.read()
            if not ok: break
            if i in want: cells.append(cv2.resize(f, (270, 480), interpolation=cv2.INTER_AREA))
            if i >= N - int(fps * 9):
                g = cv2.resize(f, (108, 192), interpolation=cv2.INTER_AREA).astype(np.int16)
                if prev is not None: move.append(round(float(np.abs(g - prev).mean()), 1))
                prev = g
            last = f; i += 1
        rows = [np.hstack(cells[k:k + 6]) for k in range(0, 18, 6)]
        Image.fromarray(np.vstack(rows)[:, :, ::-1]).save(OUT / f"{n}-sheet.jpg", quality=82)
        Image.fromarray(last[:, :, ::-1]).save(OUT / f"{n}-last.png")
        probe = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", p]))
        rep[n] = {"fps": fps, "frames": i, "fmt": probe["format"]["bit_rate"], "streams": [[s.get("codec_name"), s.get("width"), s.get("height"), s.get("pix_fmt"), s.get("profile"), s.get("color_space"), s.get("sample_rate")] for s in probe["streams"]],
                  "move": move[::3], "heard": [[round(s.start, 1), round(s.end, 1), s.text] for s in ear.transcribe(sound(p))[0]]}
    (OUT / "look.json").write_text(json.dumps(rep, indent=0))


SAY = {"2026-12-31-january-on-superior-line1": "Walking counts. So, who's in?",
    "2027-01-02-1000-miles-pct-fly14": "Only one thousand, six hundred and fifty miles left to Canada. Would you keep going?",
    "2027-01-02-1000-miles-sounds-crazy": "Only one thousand, six hundred and fifty miles left to Canada. Would you keep going?",
    "2027-01-03-couch-to-hidden-treasure-fly12": "Only forty-nine miles left in this race. Would you stop here?",
    "2027-01-08-marathon-time-picks-100-short24": "So which one is yours? Tell us your marathon time.",
    "2027-01-11-running-app-stops-here-short24": "So before you pay for a year, check how far it goes. Ours goes all the way to one hundred.",
    "2026-12-29-blackhills-open3": "So which one would you run? Rocky, or smooth?",
    "2026-12-31-dnf-leadville-superior-fly5-num": "So, would you start one?",
    "2026-12-29-four-thirty-marathon-line1": "So, what's your marathon time? And which of the four would you pick?",  # new last line: the old one sold a web page, or a date that has passed when the film goes out
    "2027-01-07-marathon-time-picks-100-fly15": "So which one is yours? Tell us your marathon time.",
    "2027-01-13-spine-55-too-slow-snow17": "So, is that fair? Or is it too harsh?",
    "2027-01-14-four-12-hour-shifts-fly15": "Work shifts yourself? Then you already know tired. So, what shifts do you work?",
    "2027-01-10-badwater-crew-alone-fly16": "So who's in your crew? And who gets to drive?",
    "2027-01-01-potato-farmer-544-fly13": "And you? You could start with one minute of running. Just one. Would you try it?"}


def pcm(p, *cut):
    raw = subprocess.run(["ffmpeg", "-v", "error", *cut, "-i", str(p), "-vn", "-ac", "2", "-ar", "48000", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()


def tools():
    """Same voice and music as reels/kit3d."""
    import tarfile, run
    for f in ("kokoro-v1.0.onnx", "voices-v1.0.bin"):
        Path(f).write_bytes(run.get(f"{run.VOICE}/{f}"))
    Path("kit-v3.tgz").write_bytes(run.get(f"{run.LIB}/kit-v3.tgz"))
    with tarfile.open("kit-v3.tgz") as z: z.extractall("kit", filter="data")
    from kokoro_onnx import Kokoro
    return Kokoro("kokoro-v1.0.onnx", "voices-v1.0.bin"), next(Path("kit").rglob("tip-4-tokyo-dreams.m4a"))


def resay(p, n, start, voice, bed):
    """Old sound up to the pause before the last line, then a new line over the same music. start = second when the end card comes."""
    import soundfile as sf
    old = pcm(p); D = len(old) / 48000; sr = 48000
    lvl = lambda t: float((old[int(t * sr):int((t + .06) * sr)] ** 2).mean())
    cut = min(np.arange(start - .45, start + .3, .01), key=lvl) + .03; c = int(cut * sr)
    a, _ = voice.create(SAY[n], voice="am_michael", speed=1.13, lang="en-us"); nz = np.where(np.abs(a) > .01)[0]; a = a[max(0, nz[0] - 500):nz[-1] + 1500]
    v = np.zeros(int(D * 24000) + 1, np.float32); i = int((cut + .1) * 24000); assert i + len(a) < len(v) - 12000, "line too long"; v[i:i + len(a)] = a
    sf.write(n + "-v.wav", v, 24000)
    # Shortened films start the music somewhere else: find the place in the track by its own sound.
    from scipy.signal import fftconvolve
    W = int(.45 * sr); best_bed = (0, 0, bed)
    for bed in sorted(p for p in Path('kit').rglob('*') if p.suffix in ('.m4a', '.mp3', '.wav') and 'music' in str(p)) or [bed]:
        B = pcm(bed)[:, 0]; B2 = np.concatenate([B, B[:W]]); e2 = np.r_[0, np.cumsum(B2.astype(np.float64) ** 2)]; e2 = (e2[W:W + len(B)] - e2[:len(B)]).clip(1e-6)
        at = sorted(range(int(.2 * sr), len(old) - W - int(.2 * sr), sr // 20), key=lambda i: float((old[i:i + W, 0] ** 2).sum()) + (1e9 if (old[i:i + W, 0] ** 2).mean() < 1e-6 else 0)); found, off = 0, 0
        for lo in at[:14]:
            x = old[lo:lo + W, 0]; r = fftconvolve(B2, x[::-1], "valid")[:len(B)] / np.sqrt(e2 * float((x * x).sum())); k = int(r.argmax())
            if r[k] > found: found, off = float(r[k]), ((k - lo) % len(B)) / sr
        if off > len(B) / sr - .06: off = 0
        if found > best_bed[0]: best_bed = (found, off, bed)
    found, off, bed = best_bed
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", n + "-v.wav", "-stream_loop", "-1", "-i", str(bed), "-filter_complex",
        f"[0]highpass=f=70,acompressor=threshold=-20dB:ratio=2.5:makeup=3,aresample=48000,aformat=channel_layouts=stereo,asplit[v][k];[1]atrim={off if found > .5 else 0}:{(off if found > .5 else 0) + D},asetpts=PTS-STARTPTS,volume=-15dB,afade=t=out:st={D-1.3}:d=1.3[m0];[m0][k]sidechaincompress=threshold=0.03:ratio=4:attack=30:release=350[m];[v][m]amix=inputs=2:duration=first:normalize=0",
        "-ar", "48000", "-c:a", "pcm_f32le", n + "-t.wav"], check=True)
    t = pcm(n + "-t.wav"); t = np.vstack([t, np.zeros((max(0, len(old) - len(t)), 2), np.float32)])[:len(old)]
    # The last 1.6 to 0.7 seconds are music only in both: that gives the level and the shift in time.
    lo, hi = len(old) - int(1.6 * sr), len(old) - int(.7 * sr); x = old[lo:hi, 0]; best = (0, 0, 0)
    for s in range(-2400, 2401):
        y = t[lo + s:hi + s, 0]; q = float((x * y).sum()) / (float((x * x).sum() * (y * y).sum()) ** .5 + 1e-9)
        if q > best[0]: best = (q, s, float((x * y).sum() / (y * y).sum()))
    q, s, g = best
    if q < .6: s, g = 0, .8  # the old last line ran to the end: usual level of these films
    t = np.roll(t, -s, 0) * g
    f = int(.05 * sr); w = np.linspace(0, 1, f)[:, None]; out = old.copy(); out[c:] = t[c:]; out[c - f:c] = old[c - f:c] * (1 - w) + t[c - f:c] * w
    sf.write(n + "-new.wav", out, sr, subtype="FLOAT")
    return n + "-new.wav", {"track": Path(bed).name, "music_from": round(off, 2), "found": round(found, 3), "cut": round(float(cut), 2), "same_music": round(q, 3), "shift": s, "gain": round(g, 2), "peak": round(float(np.abs(out).max()), 3), "line_ends": round(float(cut + .1 + len(a) / 24000), 2), "D": round(D, 2)}


def film(n):
    import endcard
    p = fetch(n); c = cv2.VideoCapture(p); N = int(c.get(7)); keep = []
    for i in range(N): ok, z = c.read()
    Image.fromarray(z[:, :, ::-1]).save(OUT / f"{n}-last.png")
    # First pass: how strongly the end card shows in every frame, measured on its letters.
    old = np.asarray(Image.open(OUT / f"{n}-last.png").convert("RGB")); new, (y0, y1) = endcard.draw(old, n)
    F, G = old[y0:y1, 60:1010].astype(np.float32), new[y0:y1, 60:1010].astype(np.float32); D = G - F
    hp = lambda im: im - cv2.blur(im, (25, 25)); h = hp(F); hh = float((h * h).sum())
    c = cv2.VideoCapture(p); A = np.zeros(N)
    for i in range(N):
        ok, f = c.read(); assert ok
        if i > N - 290: A[i] = float((hp(f[y0:y1, 60:1010, ::-1].astype(np.float32)) * h).sum()) / hh
    on = N - 1
    while A[on - 1] > .97: on -= 1
    S = on
    while S > on - 25 and A[S - 1] > .08 and A[S - 1] <= A[S] + .02: S -= 1
    rep = {"card_from": S, "full_from": on, "ramp": [round(float(x), 2) for x in A[S - 3:on + 3]], "steady": round(float(A[on:].min()), 3)}
    fix = []
    if n in endcard.SWAP:
        ref, jobs = endcard.SWAP[n]; c = cv2.VideoCapture(p); fr = {}
        for i in range(S):
            ok, f = c.read()
            if i >= ref - 160: fr[i] = f[:, :, ::-1]
        for box, text, size in jobs:
            a, e, x0, x1 = box; k = hp(fr[ref][a:e, x0:x1].astype(np.float32)); kk = float((k * k).sum())
            B = {i: float((hp(f[a:e, x0:x1].astype(np.float32)) * k).sum()) / kk for i, f in fr.items()}
            b = ref
            while b - 1 in B and B[b - 1] > .05 and B[b - 1] < 1.1: b -= 1
            fix.append((box, endcard.swap(fr[ref], box, text, size), {i: (1 if B[i] > .97 else B[i]) for i in range(b, S)}))
            rep.setdefault("swap", []).append([b, [round(B[i], 2) for i in range(b - 2, b + 14)], round(min(B[i] for i in range(b + 14, S)), 2)])
            want_more = [b, b + 4, ref]
    snd = p
    if n in SAY: snd, rep["sound"] = resay(p, n, on / 30, *TOOLS)
    o = f"{n}-app.mp4"
    e = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "1080x1920", "-r", "30", "-i", "-", "-i", snd, "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
        *(["-c:a", "copy"] if snd == p else ["-c:a", "aac", "-b:a", "192k"]), "-movflags", "+faststart", str(OUT / o)], stdin=subprocess.PIPE)
    c = cv2.VideoCapture(p); cells = []; want = [S - 1, (S + on) // 2, on, on + 3, N - 60, N - 1] + (want_more if fix else [])
    for i in range(N):
        ok, f = c.read(); f = f[:, :, ::-1]
        if i >= S:
            f = f.copy(); f[y0:y1, 60:1010] = (f[y0:y1, 60:1010] + D * (1 if i >= on else min(1, A[i]))).clip(0, 255).astype(np.uint8)
        else: f = np.ascontiguousarray(f)
        for (a, e2, x0, x1), d, B in fix:
            if i in B: f = f.copy(); f[a:e2, x0:x1] = (f[a:e2, x0:x1] + d * B[i]).clip(0, 255).astype(np.uint8)
        if i in want: cells.append(cv2.resize(f, (540, 960), interpolation=cv2.INTER_AREA))
        e.stdin.write(f.tobytes())
    e.stdin.close(); assert e.wait() == 0
    Image.fromarray(np.hstack(cells)).save(OUT / f"{n}-app.jpg", quality=85)
    return rep


def borrow(n):
    """The finished app ending of the Wasatch film in place of the last scene (borrow.sh of the course film kit)."""
    p, e = fetch(n), fetch("2026-12-27-wasatch-pace-open2"); c = cv2.VideoCapture(p); N = int(c.get(7)); prev, d = None, []
    for i in range(N):
        ok, f = c.read(); g = cv2.resize(f, (108, 192), interpolation=cv2.INTER_AREA).astype(np.int16); d.append(0 if prev is None else float(np.abs(g - prev).mean())); prev = g
    k = BORROW[n] or max((i for i in range(N * 6 // 10, N - 60)), key=lambda i: d[i]); C = k / 30; S = C + .1; T = round(S + 7.17, 3); X = round(C - .25, 3); ms = int(S * 1000)
    fc = (f"[0:v]trim=0:{C:.3f},setpts=PTS-STARTPTS,fps=30,settb=1/30[a];[1:v]trim=20.2:27.1,setpts=PTS-STARTPTS,fps=30,settb=1/30,tpad=stop_mode=clone:stop_duration=1[b];[a][b]xfade=transition=fade:duration=0.25:offset={X}[v];"
          f"[0:a]atrim=0:{S:.3f},afade=t=out:st={S-.12:.3f}:d=0.12,apad=whole_dur={T}[p];[1:a]atrim=19.93:27.1,asetpts=PTS-STARTPTS,afade=t=in:d=0.04,adelay={ms}|{ms}[q];[p][q]amix=inputs=2:duration=longest:normalize=0[m]")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", p, "-i", e, "-filter_complex", fc, "-map", "[v]", "-map", "[m]", "-t", str(T), "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-maxrate", "9M", "-bufsize", "18M", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-movflags", "+faststart", str(OUT / f"{n}-app.mp4")], check=True)
    c = cv2.VideoCapture(str(OUT / f"{n}-app.mp4")); M = int(c.get(7)); cells = []
    for i in range(M):
        ok, f = c.read()
        if i in (k - 30, k - 9, k - 3, k + 6, k + 60, M - 2): cells.append(cv2.resize(f[:, :, ::-1], (540, 960), interpolation=cv2.INTER_AREA))
    Image.fromarray(np.hstack(cells)).save(OUT / f"{n}-app.jpg", quality=85)
    return {"cut": [k, round(d[k], 1)], "next": sorted([(round(x, 1), i) for i, x in enumerate(d)], reverse=True)[:8], "D": T}


def make():
    global TOOLS
    from faster_whisper import WhisperModel
    TOOLS = tools() if any(n in SAY for n in ONLY or FILMS) else (); ear, rep = WhisperModel("small.en", compute_type="int8"), {}
    for n in ONLY or FILMS:
        try:
            r = borrow(n) if n in BORROW else film(n); f = str(OUT / f"{n}-app.mp4")
            r["heard"] = [[round(s.start, 1), round(s.end, 1), s.text] for s in ear.transcribe(sound(f))[0]][-5:]
            q = subprocess.run([sys.executable, "reels/bot/qc.py", f], capture_output=True, text=True); r["qc"] = q.stdout[-900:] + q.stderr[-300:]
        except Exception as x: r = {"problem": f"{type(x).__name__}: {x}"[:300]}
        rep[n] = r; print(n, json.dumps(r), flush=True); (OUT / f"{n}-make.json").write_text(json.dumps(r, indent=0))


ONLY = sys.argv[2:]
if __name__ == "__main__":
    {"look": look, "make": make}[sys.argv[1]]()
