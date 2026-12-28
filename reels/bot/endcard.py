"""New bar and line on the last frame of a finished film: draw(last frame, film name) -> (new frame, box that changed)."""
import numpy as np
from PIL import Image, ImageDraw, ImageFont

FOLLOW = {"2027-01-08-she-quit-at-mile-60-fly13", "2027-01-10-spine-pump-milk-snow17", "2026-12-27-barkley-99-seconds-fly11"}  # a living athlete is named: no app line


def font(weight, size):
    import glob
    f = next(p for p in sorted(glob.glob("/usr/share/fonts/**/Inter*", recursive=True)) if p.endswith((f"Inter-{weight}.otf", f"Inter-{weight}.ttf")))
    return ImageFont.truetype(f, size)


def draw(f, name):
    f = f.astype(np.float32); r, g, b = f[..., 0], f[..., 1], f[..., 2]
    orange = ((r > 200) & (g > 60) & (g < 140) & (b < 70)); orange = orange[:, 106:112].all(1) & orange[:, 960:970].all(1)
    ys = np.where(orange)[0]; y0, y1 = ys.min(), ys.max() + 1
    assert 80 < y1 - y0 < 130, (y0, y1)
    new = f.copy()
    bar = np.median(f[y0 + 20:y1 - 20, 104:114], axis=(0, 1)); new[y0 + 8:y1 - 8, 118:964] = bar
    if name not in FOLLOW:  # the line under the bar: the first group of rows with bright letters
        lit = (f[y1 + 6:y1 + 130, 105:1000].min(2) > 170).sum(1) > 2; k = np.where(lit)[0]; a = k[0]; e = a
        while lit[e:e + 5].any(): e += 1
        a, e = y1 + 6 + a - 5, y1 + 6 + e + 5
        left, right = np.median(f[a:e, 78:92], axis=(0, 1)), np.median(f[a:e, 1003:1011], axis=(0, 1))
        w = np.linspace(0, 1, 905)[None, :, None]; new[a:e, 100:1005] = left * (1 - w) + right * w
    im = Image.fromarray(new.clip(0, 255).astype(np.uint8)); d = ImageDraw.Draw(im); ink = (28, 20, 14)
    if name in FOLLOW:
        d.text((540, (y0 + y1) / 2), "Follow for more race stories", font=font("Bold", 50), fill=ink, anchor="mm")
        e = y1
    else:
        d.text((540, (y0 + y1) / 2), "Search 100 Mile Coach", font=font("Bold", 58), fill=ink, anchor="mm")
        d.text((110, (a + e) / 2), "On the App Store. Plans from 5K to 100 miles.", font=font("SemiBold", 35), fill=(255, 255, 255), anchor="lm")
    return np.asarray(im), (int(y0), int(e))


SWAP = {"2027-01-08-she-quit-at-mile-60-fly13": (735, [((466, 516, 100, 1005), "California. Colorado. The Alps.", 49), ((952, 1006, 246, 920), "California", 51)])}  # a race that wants no use of its name


def swap(f, box, text, size):
    """New words in one box of a frame, in the colour of the old ones. Returns the change (new minus old)."""
    a, e, x0, x1 = box; old = f[a:e, x0:x1].astype(np.float32); lum = old.mean(2); ink = np.median(old[lum > np.percentile(lum, 99) - 12], axis=0)
    rows = np.median(old[:, -60:], axis=1, keepdims=True); new = np.repeat(rows, x1 - x0, 1)
    im = Image.fromarray(new.clip(0, 255).astype(np.uint8)); w = np.where((lum > lum.max() * .6).any(0))[0][0]
    ImageDraw.Draw(im).text((w - 1, (e - a) / 2), text, font=font("SemiBold" if size < 50 else "Bold", size), fill=tuple(int(v) for v in ink), anchor="lm")
    return np.asarray(im).astype(np.float32) - old


if __name__ == "__main__":
    import glob, os
    W = Image.new("RGB", (4 * 544, 2 * 560))
    for i, p in enumerate(sorted(glob.glob("endings-out/*-last.png"))):
        n = os.path.basename(p)[:-9]; im, box = draw(np.asarray(Image.open(p).convert("RGB")), n); print(n, box)
        W.paste(Image.fromarray(im[250:1130]).resize((540, 440)), ((i % 4) * 544, i // 4 * 560))
    W.save("/tmp/new.jpg", quality=90)
