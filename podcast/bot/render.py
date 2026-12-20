# Render one shard of a two-host episode with Chatterbox (MIT). Voices are cloned from our own synthetic clips
# (podcast/voices/*.wav, made with Kokoro), never from a real person. Recipe = the sample Max picked on Dec 20.
# usage: python podcast/bot/render.py episode.json SHARD SHARDS outdir
import json, sys, os, torch, torchaudio as ta
from chatterbox.tts import ChatterboxTTS

ep, shard, shards, out = json.load(open(sys.argv[1])), int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
os.makedirs(out, exist_ok=True)
VOICE = {"A": "podcast/voices/jess.wav", "B": "podcast/voices/mike.wav"}
m = ChatterboxTTS.from_pretrained(device="cpu")
for i, line in enumerate(ep["lines"]):
    if i % shards != shard:
        continue
    torch.manual_seed(7 + i)
    w = m.generate(line["t"], audio_prompt_path=VOICE.get(line["s"], VOICE["A"]), exaggeration=0.55, cfg_weight=0.4)
    ta.save(f"{out}/line_{i:04d}.wav", w, m.sr)
    print(f"{i}: {line['t'][:60]}", flush=True)
