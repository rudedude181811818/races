# Join rendered lines in order with short natural gaps, write the transcript, append podcast/episodes.json.
# usage: python podcast/bot/stitch.py episode.json linesdir
import json, sys, glob, subprocess, os, datetime
import numpy as np, soundfile as sf

ep, d = json.load(open(sys.argv[1])), sys.argv[2]
lines = ep["lines"]
missing = [i for i in range(len(lines)) if not os.path.exists(f"{d}/line_{i:04d}.wav")]
if missing:
    sys.exit(f"missing rendered lines: {missing[:10]}")
parts, sr, prev = [], None, None
for i, l in enumerate(lines):
    a, sr = sf.read(f"{d}/line_{i:04d}.wav", dtype="float32")
    if a.ndim > 1: a = a.mean(axis=1)
    if prev is not None:
        parts.append(np.zeros(int(sr * (0.32 if l["s"] != prev else 0.42)), dtype="float32"))
    parts.append(a); prev = l["s"]
parts.append(np.zeros(int(sr * 0.8), dtype="float32"))
sf.write("ep.wav", np.concatenate(parts), sr)

eps = json.load(open("podcast/episodes.json"))
if any(e.get("db_id") == ep["id"] for e in eps):
    sys.exit("already published")
old = next((e for e in eps if ep.get("replaces_n") and e["n"] == ep["replaces_n"]), None)
n = old["n"] if old else max([e["n"] for e in eps] or [0]) + 1
mp3 = f"{n:03d}-r{ep['id']}.mp3" if old else f"{n:03d}.mp3"  # new file name on a remake so apps fetch the new audio
if old and os.path.exists(f"podcast/episodes/{old['file']}"):
    os.remove(f"podcast/episodes/{old['file']}")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", "ep.wav", "-af", "loudnorm=I=-16:TP=-1.5:LRA=11,aresample=44100",
                "-ac", "1", "-b:a", "64k", f"podcast/episodes/{mp3}"], check=True)
dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0",
                            f"podcast/episodes/{mp3}"], capture_output=True, text=True, check=True).stdout)
name = {"A": "Jess", "B": "Mike"}
with open(f"podcast/episodes/{n:03d}.txt", "w") as f:
    f.write("\n".join(f"{name.get(l['s'], 'Jess')}: {l['t']}" for l in lines) + "\n")
entry = {
    "n": n, "title": ep["title"], "summary": ep["summary"], "file": mp3, "transcript": f"{n:03d}.txt",
    "pub": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    "duration_s": round(dur), "bytes": os.path.getsize(f"podcast/episodes/{mp3}"),
    "race_slug": ep.get("race_slug"), "kind": ep.get("kind"), "db_id": ep["id"], "hosts": "Jess and Mike (AI voices)",
}
if old:  # remake of an existing episode: same number, file and publish date, new audio + script
    entry["pub"] = old["pub"]
    for k in ("newsletter_issue",):
        if k in old: entry[k] = old[k]
    eps[eps.index(old)] = entry
else:
    eps.append(entry)
json.dump(eps, open("podcast/episodes.json", "w"), indent=2)
open("podcast/episodes.json", "a").write("\n")
print(f"episode {n}: {ep['title']} ({round(dur)} s)")
