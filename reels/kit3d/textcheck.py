"""Draws every word of the film with the real drawing code, without the slow landscape, and lists words that run off the
safe area or over each other. Run inside a race folder after engine.build(): python3 textcheck.py  -> build/text.json"""
import json, sys
import numpy as np
import film

SAFE = (84, 215, 996, 1600)  # Instagram covers the top and bottom with its own buttons; tall phones cut about 53 pixels off each side
BUTTONS = (960, 1000)  # right of 960 and below 1000 are its like, comment and share buttons
drawn = []
real_t, real_num = film.Text.t, film.Text.num


def t(s, x, y, txt, f, col=film.CREAM, a=1., anchor="ls", track=0):
    if a >= .9 and str(txt).strip():
        drawn.append((str(txt), s.d.textbbox((x, y), txt, font=f, anchor=anchor)))
    real_t(s, x, y, txt, f, col, a, anchor, track)


def num(s, x, y, txt, f, col=film.CREAM, a=1.):
    end = real_num(s, x, y, txt, f, col, a)
    if a >= .9:
        b = s.d.textbbox((x, y), txt, font=f, anchor="ls")
        drawn.append((str(txt), (x, b[1], end, b[3])))
    return end


def scene(cam, hr, prog=0, **k):
    F = film.F
    F.cam, F.li, F.Zb, F.b = cam, film.light(hr), np.full((1, 1), 1e12, np.float32), (-4., 4., 100.)
    return np.zeros((film.H, film.W, 3), np.float32)


def look(now):
    """[what is wrong] for the words on screen at one moment"""
    bad = []
    for w, (x0, y0, x1, y1) in now:
        if x0 < SAFE[0] or y0 < SAFE[1] or x1 > SAFE[2] or y1 > SAFE[3]:
            bad.append(f"{w!r} runs out of the safe area")
        elif x1 > BUTTONS[0] and y1 > BUTTONS[1]:
            bad.append(f"{w!r} is under Instagram's buttons on the right")
    for i, (w, a) in enumerate(now):
        for v, b in now[i + 1:]:
            wide, high = min(a[2], b[2]) - max(a[0], b[0]), min(a[3], b[3]) - max(a[1], b[1])
            if wide > 6 and high > 6:
                bad.append(f"{w!r} and {v!r} overlap")
    return bad


def main():
    film.Text.t, film.Text.num = t, num
    film.finish = lambda img, *a: np.zeros((film.H, film.W, 3), np.uint8)
    film.shadow_comp = lambda img, *a, **k: img
    film.init()
    film.F.scene = scene
    found = {}
    for i, (a, z) in enumerate(film.T):
        for q in np.arange(a + .02, z, .2):
            drawn.clear()
            film.frame(float(q))
            for b in look(list(drawn)):
                found.setdefault((i, b), []).append(float(q))
    # a label may brush past another word for a moment while the camera turns; a third of a second is an error
    out = [f"scene {i}: {b} ({q[0]:.1f} to {q[-1]:.1f} s)" for (i, b), q in found.items() if len(q) >= 2]
    json.dump(out, open("build/text.json", "w"))
    print("words:", out or "all inside")


if __name__ == "__main__":
    main()
