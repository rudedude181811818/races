"""New ending on the app for a finished film: draw(last frame, film name) -> (new frame, box that changed). Jan 1 2027: one spec per film in SPEC."""
import glob
import numpy as np
from PIL import Image, ImageDraw, ImageFont

APP, LONG, FOLLOW = "Search 100 Mile Coach", "100 Mile Coach, on the App Store", "Follow for more race stories"
SUB = "On the App Store. Plans from 5K to 100 miles."
G = dict(bar=LONG)            # race film: only the bar changes, the source lines stay
S = dict(bar=APP, sub=SUB)    # the line under the bar sold a web tool: new line too
SPEC = {
    "2026-12-31-january-on-superior-line1": dict(bar=LONG, head=("All of January.", "3.3 miles a day")),
    "2027-01-02-1000-miles-pct-fly14": S, "2027-01-02-1000-miles-sounds-crazy": S, "2027-01-03-couch-to-hidden-treasure-fly12": S,
    "2027-01-08-marathon-time-picks-100-short24": S, "2027-01-11-running-app-stops-here-short24": S, "2027-01-10-badwater-crew-alone-short27": S,
    "2026-12-29-blackhills-open3": dict(bar=LONG, head=("Rocky or smooth?", "Pick your race")),
    "2026-12-31-dnf-leadville-superior-fly5-num": dict(bar=LONG, head=("Two hard races.", "Train for one")),
    "2027-01-07-qualifiers-still-open-line1": dict(bar=LONG, head=("Pick your race.", "Start training")),
    "2026-12-17-flat-to-brutal-fly2": dict(bar=LONG, head=("All five,", "flat to brutal")),
    "2027-01-09-full-race-swaps-b-fly5-num": G, "2027-01-16-eastern-states-finish-fly5-num": G, "2027-01-24-massanutten-finish-fly5": G,
    "2027-01-31-burning-river-finish-fly6": G, "2027-01-10-grindstone-finish-fly5": G, "2027-02-07-hardrock-finish-fly5-num": G,
    "2027-01-05-plain-100-password-fly9": G, "2027-01-03-georgia-death-race-spike-fly9": G, "2026-12-29-badwater-coffin-fly10": G,
    "2027-01-16-hurt-100-17-of-88-fly10": G, "2027-01-15-hurt-100-17-of-88-short27": G, "2027-01-12-spine-55-too-slow-short24": G,
    # a living athlete is named: no app line
    "2027-01-13-she-quit-at-mile-60-short27": dict(bar=FOLLOW), "2027-01-09-spine-pump-milk-short27": dict(bar=FOLLOW),
    "2027-01-01-olympic-gold-first-100": dict(boxes=[((864, 914, 104, 1000), [(889, FOLLOW, "SemiBold", 39, 110)])]),
    # no orange address bar: a strip of text changes
    "2026-12-30-100-miles-in-january": dict(boxes=[((1558, 1622, 62, 1000), [(1590, "Keep going after January: 100 Mile Coach, App Store", "SemiBold", 35, 70)])]),
    "2027-01-13-week-1-to-week-24": dict(boxes=[((1482, 1540, 70, 1000), [(1511, "Your own dates: 100 Mile Coach, App Store", "SemiBold", 38, 508)])]),
    "2027-01-05-miles-a-week-52-races": dict(boxes=[((490, 614, 66, 720), [(520, "Train for one:", "SemiBold", 42, 74), (580, "100 Mile Coach, App Store", "Bold", 46, 74)])]),
}
SWAP = {}
ANTON = "/usr/share/fonts/truetype/google-fonts/ofl/anton/Anton-Regular.ttf"


def font(weight, size):
    f = next(p for p in sorted(glob.glob("/usr/share/fonts/**/Inter*", recursive=True)) if p.endswith((f"Inter-{weight}.otf", f"Inter-{weight}.ttf")))
    return ImageFont.truetype(f, size)


def fit(make, text, size, wide):
    while make(size).getlength(text) > wide: size -= 1
    return make(size)


def wipe(new, f, a, e, x0, x1):
    left, right = np.median(f[a:e, x0 - 14:x0 - 2], axis=(0, 1)), np.median(f[a:e, x1 + 2:x1 + 9], axis=(0, 1))
    w = np.linspace(0, 1, x1 - x0)[None, :, None]; new[a:e, x0:x1] = left * (1 - w) + right * w


def draw(f, name):
    s = SPEC[name]; f = f.astype(np.float32); new = f.copy(); words = []
    if "boxes" in s:
        for (a, e, x0, x1), lines in s["boxes"]:
            lum = f[a:e, x0:x1].mean(2); rows = np.median(np.where((lum < np.median(lum) + 12)[..., None], f[a:e, x0:x1], np.nan), axis=1) if False else None
            bg = np.stack([np.array([np.percentile(f[y, x0:x1, c], 35) for c in range(3)]) for y in range(a, e)]); new[a:e, x0:x1] = bg[:, None]
            for y, t, wt, size, x in lines: words.append((y, t, fit(lambda z: font(wt, z), t, size, 860 if x > 300 else x1 - x), x, "mm" if x > 300 else "lm", (255, 255, 255)))
        y0, y1 = min(b[0][0] for b in s["boxes"]), max(b[0][1] for b in s["boxes"])
    else:
        r, g, b = f[..., 0], f[..., 1], f[..., 2]
        o = ((r > 200) & (g > 60) & (g < 140) & (b < 70)); o = o[:, 106:112].all(1) & o[:, 960:970].all(1); ys = np.where(o)[0]; y0, y1 = ys.min(), ys.max() + 1
        assert 80 < y1 - y0 < 130, (y0, y1)
        new[y0 + 8:y1 - 8, 118:958] = np.median(f[y0 + 20:y1 - 20, 104:114], axis=(0, 1)); mid = (y0 + y1) / 2
        words.append((mid, s["bar"], fit(lambda z: font("Bold", z), s["bar"], 58, 800), 540, "mm", (28, 20, 14)))
        if "sub" in s:
            lit = (f[y1 + 6:y1 + 130, 105:1000].min(2) > 170).sum(1) > 2; k = np.where(lit)[0]; a = k[0]; e = a
            while lit[e:e + 5].any(): e += 1
            a, e = y1 + 6 + a - 5, y1 + 6 + e + 5; wipe(new, f, a, e, 100, 1003)
            words.append(((a + e) / 2, s["sub"], font("SemiBold", 35), 110, "lm", (255, 255, 255))); y1 = e
        if "head" in s:
            top = y0 - 318; wipe(new, f, top, y0 - 6, 100, 1003); big = lambda z: ImageFont.truetype(ANTON, z)
            words += [(y0 - 236, s["head"][0], fit(big, s["head"][0], 124, 850), 110, "lm", (250, 244, 232)), (y0 - 96, s["head"][1], fit(big, s["head"][1], 124, 850), 110, "lm", (255, 114, 16))]; y0 = top
    im = Image.fromarray(new.clip(0, 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    for y, t, ft, x, anchor, col in words: d.text((x, y), t, font=ft, fill=col, anchor=anchor)
    return np.asarray(im), (int(y0), int(y1))


if __name__ == "__main__":
    import os, sys
    P = [p for p in sorted(glob.glob("tail-out/*-last.png")) if os.path.basename(p)[:-9] in SPEC]; W = Image.new("RGB", (9 * 400, 3 * 500))
    for i, p in enumerate(P):
        n = os.path.basename(p)[:-9]; im, box = draw(np.asarray(Image.open(p).convert("RGB")), n); print(n, box); im = Image.fromarray(im)
        im = im.crop((0, 1000, 1080, 1700)) if box[0] > 1400 else im.crop((0, 280, 1080, 1280)); im.thumbnail((396, 480)); W.paste(im, ((i % 9) * 400, i // 9 * 500))
    W.save("/tmp/new.jpg", quality=90)
