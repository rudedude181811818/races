# Join rendered lines in order with short natural gaps into WORK/episode.mp3, and refuse sound that is not fit to publish.
# Touches nothing in podcast/: publish.py does that. usage: python podcast/bot/stitch.py episode.json linesdir workdir
import json, os, subprocess, sys
import numpy as np, soundfile as sf
import audio

ep, d, work = json.load(open(sys.argv[1])), sys.argv[2], sys.argv[3]
lines = ep["lines"]
missing = [i for i in range(len(lines)) if not os.path.exists(f"{d}/line_{i:04d}.wav")]
if missing or not lines:
    audio.stop(f"{len(missing)} of {len(lines)} spoken lines are missing, the first is line {(missing or [0])[0] + 1}")
parts, sr, prev = [], None, None
for i, l in enumerate(lines):
    try:
        a, rate = sf.read(f"{d}/line_{i:04d}.wav", dtype="float32")
    except Exception as e:
        audio.stop(f"Line {i + 1} cannot be read: {e}")
    if a.ndim > 1: a = a.mean(axis=1)
    if sr not in (None, rate): audio.stop(f"Line {i + 1} has {rate} samples a second, the others have {sr}")
    sr = rate
    bad = audio.line_problem(a, sr, l["t"])
    if bad: audio.stop(f"Line {i + 1}: {bad}")
    if prev is not None:
        parts.append(np.zeros(int(sr * (0.32 if l["s"] != prev else 0.42)), dtype="float32"))
    parts.append(a); prev = l["s"]
parts.append(np.zeros(int(sr * 0.8), dtype="float32"))
os.makedirs(work, exist_ok=True)
sf.write(f"{work}/episode.wav", np.concatenate(parts), sr)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", f"{work}/episode.wav", "-af", "loudnorm=I=-16:TP=-1.5:LRA=11,aresample=44100",
                "-ac", "1", "-b:a", "64k", f"{work}/episode.mp3"], check=True)
try:
    m = audio.measure(f"{work}/episode.mp3")
except audio.Refused as e:
    audio.stop(e)
bad = audio.problem(m, sum(audio.count(l["t"]) for l in lines))
if bad: audio.stop(f"The finished audio is wrong: {bad}")
print(f"audio is fine: {m['seconds']:.0f} s, {m['lufs']} LUFS, {m['bytes']} bytes")
