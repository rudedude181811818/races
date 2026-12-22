# Render one shard of a two-host episode with Chatterbox (MIT). Voices are cloned from our own synthetic clips
# (podcast/voices/*.wav, made with Kokoro), never from a real person. Recipe = the sample Max picked on Dec 20.
# usage: python podcast/bot/render.py episode.json SHARD SHARDS outdir
import json, sys, os, torch, torchaudio as ta
import numpy as np
from chatterbox.tts import ChatterboxTTS
import audio

ep, shard, shards, out = json.load(open(sys.argv[1])), int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
os.makedirs(out, exist_ok=True)
VOICE = {"A": "podcast/voices/jess.wav", "B": "podcast/voices/mike.wav"}
m = ChatterboxTTS.from_pretrained(device="cpu")
for i, line in enumerate(ep["lines"]):
    if i % shards != shard:
        continue
    # Chatterbox sometimes gives a silent or endless line. The same seed always gives the same sound, so only such a line gets another seed.
    for seed in (7 + i, 1007 + i, 2007 + i):
        torch.manual_seed(seed)
        w = m.generate(line["t"], audio_prompt_path=VOICE.get(line["s"], VOICE["A"]), exaggeration=0.55, cfg_weight=0.4)
        bad = audio.line_problem(np.asarray(w, dtype="float32").reshape(-1), m.sr, line["t"])
        if not bad: break
        print(f"{i}: {bad}, seed {seed}", flush=True)
    else:
        audio.stop(f"Line {i + 1} failed three times: {bad}")
    ta.save(f"{out}.part.wav", w, m.sr)  # a line that is only half written never counts as done
    os.replace(f"{out}.part.wav", f"{out}/line_{i:04d}.wav")
    print(f"{i}: {line['t'][:60]}", flush=True)
