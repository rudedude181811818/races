# The limits an episode's sound must meet, measured from the files themselves. Limits come from the two episodes Max approved:
# 462 and 540 s, -16.9 LUFS, 64 kbit/s, 146 to 156 words a minute, no pause over 1.2 s.
import json, os, re, subprocess
import numpy as np

SECONDS = (180, 1800)      # 3 to 30 minutes
LUFS = (-19.0, -14.0)      # the target is -16
WORDS_A_MINUTE = (100, 230)
PAUSE = 3.0                # longest silence inside the episode
KBPS = 64
MAX_BYTES = 20_000_000


class Refused(Exception):
    """This episode must not go out."""


def stop(problem):
    raise SystemExit(f"::error::Episode not published, the feed stays as it is. {problem}")


def count(text):
    return len(text.split())


def line_problem(sound, rate, text):
    """What is wrong with one spoken line, or None. sound = mono samples from -1 to 1."""
    words = count(text)
    if not len(sound) or not np.isfinite(sound).all():
        return "there is no usable sound"
    step = max(int(rate * 0.05), 1)
    parts = sound[: len(sound) // step * step].reshape(-1, step)
    heard = float((np.sqrt((parts ** 2).mean(axis=1)) > 10 ** (-45 / 20)).sum()) * 0.05
    if heard < words * 0.12:
        return f"only {heard:.1f} s of voice for {words} words"
    if len(sound) / rate > 8 + words * 1.2:
        return f"{len(sound) / rate:.0f} s for {words} words"
    return None


def run(*cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        raise Refused(f"{cmd[0]} cannot read the audio: {' '.join(r.stderr.split())[-200:]}")
    return r


def measure(mp3):
    """Decodes the whole file: a cut-off or damaged one shows here and not in its header."""
    if not os.path.isfile(mp3) or not os.path.getsize(mp3):
        raise Refused("the audio file is missing or empty")
    info = json.loads(run("ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", mp3).stdout)
    log = run("ffmpeg", "-hide_banner", "-nostats", "-xerror", "-i", mp3, "-af", f"silencedetect=n=-45dB:d={PAUSE},ebur128", "-f", "null", "-").stderr
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", mp3, "-f", "s16le", "-ac", "1", "-ar", "8000", "-"], capture_output=True)
    loud = re.findall(r"^\s+I:\s+(\S+) LUFS", log, re.M)
    return {
        "codec": info["streams"][0].get("codec_name"), "seconds": len(pcm.stdout) / 16000, "bytes": os.path.getsize(mp3),
        "header_seconds": float(info["format"].get("duration") or 0), "lufs": float(loud[-1]) if loud else float("nan"),
        "pauses": [float(s) for s in re.findall(r"silence_duration: ([\d.]+)", log)],
    }


def problem(m, words=None):
    """What is wrong with the measured episode, or None. Written so that "not a number" is a problem too."""
    s = m["seconds"]
    if m["codec"] != "mp3":
        return f"the audio is {m['codec']}, not mp3"
    if not SECONDS[0] <= s <= SECONDS[1]:
        return f"it is {s:.0f} s long, {SECONDS[0]} to {SECONDS[1]} is allowed"
    if abs(m["header_seconds"] - s) > 2:
        return f"the file says {m['header_seconds']:.0f} s and holds {s:.0f} s"
    if not LUFS[0] <= m["lufs"] <= LUFS[1]:
        return f"it measures {m['lufs']} LUFS, {LUFS[0]} to {LUFS[1]} is allowed"
    if m["pauses"]:
        return f"there is a silence of {max(m['pauses']):.1f} s"
    want = s * KBPS * 125
    if not want * 0.95 <= m["bytes"] <= min(want * 1.05, MAX_BYTES):
        return f"the file is {m['bytes']} bytes, about {want:.0f} was expected"
    if words and not WORDS_A_MINUTE[0] <= words * 60 / s <= WORDS_A_MINUTE[1]:
        return f"{words} words in {s:.0f} s is {words * 60 / s:.0f} words a minute, {WORDS_A_MINUTE[0]} to {WORDS_A_MINUTE[1]} is normal"
    return None
