"""Second listen for finished videos that are already in our storage: python reels/bot/listen.py <clip.mp4> ...
Two speech models write down what they hear, and ffmpeg measures length, loudness and silences. Changes and posts nothing.
Reads only the public folder social-100mc/clips. A model is not a person: it can mishear a name."""
import json, re, subprocess, sys
from pathlib import Path

import run

CLIPS = f"{run.SB}/storage/v1/object/public/social-100mc/clips"


def names(words):
    """Only plain file names, so nothing outside the clips folder can be asked for."""
    bad = [w for w in words if not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9._-]{0,120}\.mp4", w) or ".." in w]
    if bad or not words:
        raise ValueError(f"give file names like 2027-01-01-name.mp4, not {bad or 'nothing'}")
    return words


def measure(video):
    info = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,width,height,duration:format=duration", "-of", "json", str(video)]))
    log = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(video), "-af", "ebur128=peak=true,silencedetect=n=-50dB:d=0.7", "-vn", "-f", "null", "-"], capture_output=True, text=True).stderr
    last = lambda rule: float((re.findall(rule, log) or ["nan"])[-1])
    return {"length_s": round(float(info["format"]["duration"]), 1), "size": next(([s["width"], s["height"]] for s in info["streams"] if "width" in s), None),
            "sound": any(s["codec_type"] == "audio" for s in info["streams"]), "lufs": last(r"I:\s+(-?[\d.]+) LUFS"), "peak_db": last(r"Peak:\s+(-?[\d.]+) dBFS"),
            "silent_from": [float(s) for s in re.findall(r"silence_start: (-?[\d.]+)", log)]}


def sound(video):
    """The voice as 16,000 numbers a second. ffmpeg decodes it: the speech package's own decoder broke with a newer PyAV."""
    import numpy as np
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(video), "-vn", "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def main(clips):
    from faster_whisper import WhisperModel
    ears = {m: WhisperModel(m, compute_type="int8") for m in ("base.en", "small.en")}
    failed = False
    for name in names(clips):
        out, video = {"clip": name}, Path("listen.mp4")
        try:
            video.write_bytes(run.get(f"{CLIPS}/{name}"))
            out.update(measure(video))
            voice = sound(video)
            for m, ear in ears.items():
                out[m] = [[round(s.start, 1), round(s.end, 1), s.text.strip()] for s in ear.transcribe(voice)[0]]
        except Exception as e:  # one missing file must not hide the others
            out["problem"], failed = f"{type(e).__name__}: {e}"[:300], True
        print("HEARD " + json.dumps(out), flush=True)
    return failed


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
