"""One-time (job 1399): contact sheet of a whole film, every half second, and the words heard in it."""
import json, subprocess, urllib.request
import cv2, numpy as np
from PIL import Image
from faster_whisper import WhisperModel
U = "https://qgwbrwqyeyvrilwemtvy.supabase.co/storage/v1/object/public/social-100mc/clips/2027-never-too-old-70-six-seconds.mp4"
urllib.request.urlretrieve(U, "a.mp4")
c = cv2.VideoCapture("a.mp4"); fps, N = c.get(5), int(c.get(7)); cells = []; i = 0
while True:
    ok, f = c.read()
    if not ok: break
    if i % 15 == 7: cells.append(cv2.resize(f, (360, 640), interpolation=cv2.INTER_AREA))
    i += 1
while len(cells) % 10: cells.append(np.zeros_like(cells[0]))
import os; os.makedirs("look1399", exist_ok=True)
for k in range(0, len(cells), 20):
    Image.fromarray(np.vstack([np.hstack(cells[j:j + 10]) for j in range(k, min(k + 20, len(cells)), 10)])[:, :, ::-1]).save(f"look1399/sheet{k//20}.jpg", quality=85)
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", "a.mp4", "-vn", "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout
s, _ = WhisperModel("small.en", compute_type="int8").transcribe(np.frombuffer(raw, np.float32).copy(), word_timestamps=True)
json.dump({"fps": fps, "frames": i, "heard": [[round(w.start, 2), round(w.end, 2), w.word] for x in s for w in x.words]}, open("look1399/heard.json", "w"))
