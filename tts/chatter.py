import sys, torch, torchaudio as ta
from chatterbox.tts import ChatterboxTTS
out, ref, n = sys.argv[1], (sys.argv[2] if sys.argv[2] != "-" else None), int(sys.argv[3])
torch.manual_seed(7)
m = ChatterboxTTS.from_pretrained(device="cpu")
lines = [l.strip() for l in open("tts/ep1.txt") if l.strip()][:n]
parts = []
for l in lines:
    kw = dict(exaggeration=0.55, cfg_weight=0.4)
    if ref: kw["audio_prompt_path"] = ref
    w = m.generate(l, **kw); parts += [w, torch.zeros(1, int(m.sr * 0.45))]
    print("done:", l[:50], flush=True)
ta.save(out, torch.cat(parts, dim=1), m.sr)
