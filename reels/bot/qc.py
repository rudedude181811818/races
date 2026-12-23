"""Checks on the finished video that need only ffmpeg, Pillow and numpy, plus the comparison of voice and script.

  python3 reels/bot/qc.py video.mp4 ...     sound and picture of any finished file, also one that was not made by this robot. Exit 1 = do not queue it.
                                            It cannot hear words or see the safe area: look at those yourself.
"""
import difflib, io, json, re, subprocess, sys

from script import digits


def ff(*args):
    return subprocess.run(["ffmpeg", "-hide_banner", "-nostats", *args], capture_output=True, text=True).stderr


LOUD = (-17, -13)  # LUFS over the whole film; the kit aims at -15
PEAK = -0.5  # dBTP: above this, Instagram's own compression can crackle
TAIL = 0.25  # seconds of picture after the last spoken word


def sound_problems(video, last_word=None):
    """Loudness, clipping, a sound that is cut off at the end, and a voice that runs past the picture. last_word = second when the last word ends."""
    import numpy as np

    info = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,duration", "-of", "json", str(video)]))
    long = {s["codec_type"]: float(s.get("duration", 0)) for s in info["streams"]}
    if "audio" not in long or "video" not in long:
        return {}, ["the file has no sound or no picture"]
    log = ff("-i", str(video), "-af", "ebur128=peak=true", "-vn", "-f", "null", "-")
    last = lambda rule: float((re.findall(rule, log) or ["nan"])[-1])
    lufs, peak = last(r"I:\s+(-?[\d.]+|-?inf) LUFS"), last(r"Peak:\s+(-?[\d.]+|-?inf) dBFS")
    bad = []
    if not LOUD[0] <= lufs <= LOUD[1]:  # also refuses nan
        bad.append(f"loudness {lufs} LUFS, must be {LOUD[0]} to {LOUD[1]}")
    if not peak <= PEAK:
        bad.append(f"loudest peak {peak} dB, must be {PEAK} or lower: it can crackle")
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(video), "-vn", "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True).stdout
    pcm = np.frombuffer(raw, np.float32)
    level = lambda x: 20 * np.log10(np.sqrt((x.astype(float) ** 2).mean()) + 1e-9) if len(x) else -180.0
    end = level(pcm[int((long["video"] - 0.1) * 16000):])  # from the last tenth of the picture to the end of the sound
    if end > level(pcm) - 10:
        bad.append(f"the sound is cut off at the end ({end:.0f} dB in the last moment, {level(pcm):.0f} on average)")
    if last_word is not None and last_word > long["video"] - TAIL:
        bad.append(f"the voice ends at {last_word:.1f} s, the picture at {long['video']:.1f}: leave {TAIL} s")
    known = lambda x: x if np.isfinite(x) else None  # Infinity is not JSON, and reel_tick() in the database reads this
    return {"lufs": known(lufs), "peak_db": known(peak), "end_db": round(float(end)), "last_word_s": None if last_word is None else round(last_word, 2)}, bad


def frame(video, t, size=(270, 480)):
    from PIL import Image
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t:.2f}", "-i", str(video), "-frames:v", "1", "-vf", f"scale={size[0]}:{size[1]}", "-f", "image2pipe", "-c:v", "png", "-"], capture_output=True).stdout
    return Image.open(io.BytesIO(raw)).convert("L") if raw else None


def picture_problems(video, times, length):
    """length = [least, most] seconds. times = [start, end] of every scene."""
    import numpy as np

    bad = []
    info = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,codec_name,width,height,r_frame_rate,duration:format=duration,size", "-of", "json", str(video)]))
    v = next((s for s in info["streams"] if s["codec_type"] == "video"), None)
    a = next((s for s in info["streams"] if s["codec_type"] == "audio"), None)
    if not v or not a:
        return ["the file has no " + ("picture" if not v else "sound")]
    secs, mb = float(info["format"]["duration"]), int(info["format"]["size"]) / 1e6
    if (v["width"], v["height"]) != (1080, 1920) or v["codec_name"] != "h264" or v["r_frame_rate"] != "30/1":
        bad.append(f"picture is {v['width']}x{v['height']} {v['codec_name']} at {v['r_frame_rate']}, must be 1080x1920 h264 at 30")
    if not length[0] <= secs <= length[1]:
        bad.append(f"{secs:.1f} seconds long, must be {length[0]} to {length[1]}")
    if times and abs(secs - times[-1][1]) > 0.35:
        bad.append(f"{secs:.1f} seconds long, the script needs {times[-1][1]:.1f}")
    if abs(float(v.get("duration", secs)) - float(a.get("duration", secs))) > 0.35:
        bad.append("sound and picture are not equally long")
    if not 3 <= mb <= 90:
        bad.append(f"file is {mb:.1f} MB, must be 3 to 90")

    log = ff("-i", str(video), "-vf", "blackdetect=d=0.15:pix_th=0.06:pic_th=0.97,scale=270:480,freezedetect=n=-62dB:d=0.7", "-af", "silencedetect=n=-50dB:d=2", "-f", "null", "-")
    bad += [f"black picture from {float(s):.1f} s for {float(d):.1f} s" for s, d in re.findall(r"black_start:([\d.]+).*?black_duration:([\d.]+)", log)]
    starts = re.findall(r"freeze_start: ([\d.]+)", log)
    ends = re.findall(r"freeze_end: ([\d.]+)", log) + [str(secs)]
    bad += [f"picture stands still from {float(s):.1f} to {float(e):.1f} s" for s, e in zip(starts, ends)]
    bad += [f"no sound from {float(s):.1f} s" for s in re.findall(r"silence_start: (-?[\d.]+)", log)]

    # First frame: the headline is there (bright letters in the top part) over a real landscape (below it).
    for name, t in [("first frame", 0.0)] + [(f"scene {i}", (x + y) / 2) for i, (x, y) in enumerate(times)]:
        im = frame(video, t)
        if im is None:
            bad.append(f"{name}: no picture")
            continue
        px = np.asarray(im).astype(float)
        if px[230:440].std() < 5:
            bad.append(f"{name}: the lower half is almost one flat color")
        if (px[50:210] > 215).mean() < 0.012:
            bad.append(f"{name}: no words on screen")
    return bad


def voice_problems(scenes, times, heard, again=None):
    """heard = [(start, end, word)] from the speech model. Every scene must say its own line, at its own time.
    Over the whole video the model sometimes stops listening early (job 13: nothing after 18 s, under the music).
    again(start, end) = the words it hears in that piece alone; a scene that seems wrong gets that second listen."""
    bad, said = [], []
    for s, (a, b) in zip(scenes, times):
        want = digits(s["say"])
        got = digits(" ".join(w for x, y, w in heard if a - 0.15 <= (x + y) / 2 < b + 0.15))
        clean = lambda q: re.sub(r"[^a-z0-9]", "", q)  # "100 miler" and "hundred-miler" differ only in spaces
        score = lambda q: difflib.SequenceMatcher(None, clean(want), clean(q), autojunk=False).ratio()
        match = score(got)
        if match < 0.65 and again:
            got = digits(again(max(0, a - 0.15), b + 0.15))
            match = score(got)
        said.append(round(match, 2))
        if match < 0.65:  # right lines score 0.77 to 1, wrong ones at most 0.47
            bad.append(f"voice does not match the script at {a:.1f} s ({match:.0%}): wrote {s['say']!r}, heard {got!r}")
    return said, bad


def main(files):
    failed = not files
    for f in files:
        facts, bad = sound_problems(f)
        if facts:
            secs = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(f)]))
            still = lambda b: re.match(r"picture stands still from ([\d.]+)", b)  # an end card may rest for its last 4 seconds
            bad += [b for b in picture_problems(f, [], [15, 45]) if not (still(b) and float(still(b)[1]) > secs - 4) and b != "first frame: no words on screen"]
        failed |= bool(bad)
        print(("NO  " if bad else "ok  ") + str(f), json.dumps(facts), *("\n     " + b for b in bad))
    return failed


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
