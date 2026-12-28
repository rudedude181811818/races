"""One-time: look at the last seconds of finished films and give them a new address bar (job 1374)."""
import json, subprocess, sys, urllib.request
from pathlib import Path
import cv2, numpy as np
from PIL import Image

BASE = "https://qgwbrwqyeyvrilwemtvy.supabase.co/storage/v1/object/public/social-100mc/clips/"
FILMS = ["2027-01-07-marathon-time-picks-100-fly15", "2027-01-08-she-quit-at-mile-60-fly13", "2027-01-10-spine-pump-milk-snow17",
         "2027-01-13-spine-55-too-slow-snow17", "2027-01-14-four-12-hour-shifts-fly15", "2027-01-10-badwater-crew-alone-fly16",
         "2026-12-27-barkley-99-seconds-fly11", "2027-01-01-potato-farmer-544-fly13"]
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


if __name__ == "__main__":
    {"look": look}[sys.argv[1]]()
