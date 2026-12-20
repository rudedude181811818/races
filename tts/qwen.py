import sys, torch, numpy as np, soundfile as sf
from qwen_tts import Qwen3TTSModel
out, spk, n, model_id = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]
m = Qwen3TTSModel.from_pretrained(model_id, device_map="cpu", dtype=torch.float32)
lines = [l.strip() for l in open("tts/ep1.txt") if l.strip()][:n]
parts = []; sr = 24000
for l in lines:
    w, sr = m.generate_custom_voice(text=l, language="English", speaker=spk, instruct="Warm, relaxed podcast host talking to a friend, natural pace.")
    parts += [np.asarray(w[0], dtype=np.float32), np.zeros(int(sr * 0.45), dtype=np.float32)]
    print("done:", l[:50], flush=True)
sf.write(out, np.concatenate(parts), sr)
