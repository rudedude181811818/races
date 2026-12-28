"""One-time (job 1399): the race name in the first scene of one film becomes a plain description. Sound stays as it is."""
import glob, json, os, subprocess, sys, urllib.request
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
U = "https://qgwbrwqyeyvrilwemtvy.supabase.co/storage/v1/object/public/social-100mc/clips/2027-never-too-old-70-six-seconds.mp4"
OLD, NEW = "Western States 100, California, 2015", "A 100-mile race in California, 2015"
O = "look1399/2027-never-too-old-70-six-seconds-v2.mp4"
urllib.request.urlretrieve(U, "a.mp4"); os.makedirs("look1399", exist_ok=True)
font = next(p for p in sorted(glob.glob("/usr/share/fonts/**/Inter*", recursive=True)) if p.endswith(("Inter-SemiBold.otf", "Inter-SemiBold.ttf")))
c = cv2.VideoCapture("a.mp4"); N = int(c.get(7)); fr = []
for i in range(170): fr.append(c.read()[1][:, :, ::-1])
ref = fr[60].astype(np.float32)
# the text line: bright rows between y 820 and 915
lum = ref[820:915, 70:1010].min(2); on = lum > 150
ys, xs = np.where(on.sum(1) > 3)[0], np.where(on.any(0))[0]
y0, y1, x0, x1 = 820 + ys.min(), 820 + ys.max() + 1, 70 + xs.min(), 70 + xs.max() + 1
a, e, l, r = y0 - 5, y1 + 5, x0 - 6, max(x1, x0) + 8
size = min(range(24, 60), key=lambda s: abs(ImageFont.truetype(font, s).getbbox(OLD)[2] - ImageFont.truetype(font, s).getbbox(OLD)[0] - (x1 - x0)))
F = ImageFont.truetype(font, size); ink = np.median(ref[y0:y1, x0:x1][lum[y0 - 820:y1 - 820, x0 - 70:x1 - 70] > np.percentile(lum[on], 60)], axis=0)
# baseline: put the old words over the old picture and find the row where they fit best
def mask(t, dy):
    m = Image.new("L", (r - l, e - a), 0); ImageDraw.Draw(m).text((x0 - l - F.getbbox(t)[0], dy), t, font=F, fill=255); return np.asarray(m, np.float32) / 255
got = ((ref[a:e, l:r].min(2) - 40) / 200).clip(0, 1)
dy = min(range(-25, 25), key=lambda d: float(((mask(OLD, d) - got) ** 2).sum())); M = mask(NEW, dy)[..., None]
r2 = r
def clean(f):
    b = f[a:e, l:r].astype(np.float32); top, bot = f[a - 3:a, l:r].astype(np.float32).mean(0), f[e:e + 3, l:r].astype(np.float32).mean(0)
    w = np.linspace(0, 1, e - a)[:, None, None]; g = top * (1 - w) + bot * w; return b, g * (1 - M) + ink * M
hp = lambda im: im - cv2.blur(im, (25, 25))
k = hp(ref[a:e, l:r]); kk = float((k * k).sum()); A = [float((hp(f[a:e, l:r].astype(np.float32)) * k).sum()) / kk for f in fr]
S = next(i for i in range(40, 170) if A[i] < .97)            # first frame of the fade
b, g = clean(fr[S - 1]); D = g - b
end = next(i for i in range(S, 170) if A[i] < .04 or A[i] > A[i - 1] + .02)
rep = {"box": [int(v) for v in (a, e, l, r)], "size": size, "dy": dy, "ink": ink.tolist(), "fit": round(float(((mask(OLD, dy) - got) ** 2).mean()), 4), "start": [round(x, 2) for x in A[:6]], "steady_min": round(min(A[:S]), 3), "S": S, "end": end, "fade": [round(x, 2) for x in A[S - 2:end + 6]]}
p = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "1080x1920", "-r", "30", "-i", "-", "-i", "a.mp4", "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", O], stdin=subprocess.PIPE)
c = cv2.VideoCapture("a.mp4"); cells = []; n = 0
while True:
    ok, f = c.read()
    if not ok: break
    f = np.ascontiguousarray(f[:, :, ::-1])
    if n < end:
        f = f.copy(); f[a:e, l:r] = (clean(f)[1] if n < S else f[a:e, l:r] + D * A[n]).clip(0, 255).astype(np.uint8)
    if n in (0, 60, S - 1) or S <= n <= end + 1: cells.append(f[240:1240])
    p.stdin.write(f.tobytes()); n += 1
p.stdin.close(); assert p.wait() == 0
cells = cells[:12]; Image.fromarray(np.hstack([cv2.resize(x, (540, 500), interpolation=cv2.INTER_AREA) for x in cells[:4]])).save("look1399/fixed.jpg", quality=88)
if len(cells) > 4: Image.fromarray(np.hstack([cv2.resize(x, (540, 500), interpolation=cv2.INTER_AREA) for x in cells[4:]])).save("look1399/fixed-fade.jpg", quality=88)
rep["frames"] = n; q = subprocess.run([sys.executable, "reels/bot/qc.py", O], capture_output=True, text=True); rep["qc"] = q.stdout[-1200:] + q.stderr[-300:]
json.dump(rep, open("look1399/fix.json", "w"), indent=0)
