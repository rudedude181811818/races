# python3 sound.py -> a.wav. Our own soundtrack, made from nothing (no licence to care about), timed to film.json.
import json, subprocess, wave
import numpy as np
F = json.load(open('film.json')); W = F['words']; SR, D = 44100, F['length']
N = int(D * SR); L = np.zeros(N + SR * 4); R = L.copy(); rng = np.random.default_rng(3)
def add(t, x, g=1, pan=0):
    o = int(t * SR); n = min(len(x), len(L) - o)
    if n > 0: L[o:o + n] += x[:n] * g * (1 - max(0, pan)); R[o:o + n] += x[:n] * g * (1 + min(0, pan))
def ax(d): return np.arange(int(d * SR)) / SR
def hz(n): return 440 * 2 ** ((n - 69) / 12)
def kick(): x = ax(.32); return np.sin(2 * np.pi * (48 * x + 3 * (1 - np.exp(-x * 28)))) * np.exp(-x * 11)
def step(): x = ax(.09); return np.convolve(rng.standard_normal(len(x)), np.ones(6) / 6, 'same') * np.exp(-x * 55)
def pluck(f, d=.9): x = ax(d); return sum(np.sin(2 * np.pi * f * k * x) * np.exp(-x * (4 + 3 * k)) / k ** 1.6 for k in range(1, 6))
def pad(fs, d):
    x = ax(d); e = np.minimum(1, x / .5) * np.minimum(1, (d - x) / .6)
    return sum(np.sin(2 * np.pi * f * x + .6 * np.sin(2 * np.pi * .18 * x)) + .4 * np.sin(2 * np.pi * f * 1.004 * x) for f in fs) * e
def rise(d): x = ax(d); n = np.convolve(rng.standard_normal(len(x)), np.ones(12) / 12, 'same'); return n * (x / d) ** 2.5
beat = 60 / 150
def abc():
    T = {k: next(w['t'] for w in W if w['b'].startswith(k)) for k in ('A IS FLYING', "A's LEGS", 'B GOES', 'B IS FIRST', 'A MAKES', 'C IS TOO')}
    Am, Fm, Cm, Gm = [45, 57, 60, 64], [41, 53, 57, 60], [48, 55, 60, 64], [43, 55, 59, 62]
    ch = [(0, Am), (T['A IS FLYING'], Cm), (5.6, Gm), (T["A's LEGS"], Am), (9.9, Fm), (13, Am), (16, Gm), (T['B GOES'], Cm), (T['B IS FIRST'], Fm), (T['A MAKES'], Gm), (T['C IS TOO'], Am), (F['endcard'], [48, 60, 64, 67])]
    for i, (t, c) in enumerate(ch): add(t, pad([hz(n) for n in c], (ch[i + 1][0] if i < len(ch) - 1 else D + 1) - t + .5), .05)
    t, i = 0, 0
    while t < F['endcard'] - .2:
        low = T["A's LEGS"] <= t < 12; g = .5 if t < T['A IS FLYING'] else .55 if low else .7 + .3 * min(1, max(0, t - 12) / 6)
        if i % 2 == 0 or t > 14: add(t, kick(), .55 * g)
        add(t, step(), .35 * g, .25 if i % 2 else -.25)
        if not low and t > T['A IS FLYING']: add(t + beat / 2, step(), .14 * g)
        c = [c for a, c in ch if a <= t][-1]
        add(t, pluck(hz(c[1 + [0, 2, 1, 3, 2, 1, 3, 2][i % 8] % 3] + 12)), (.05 if low else .12) * g, .3 * np.sin(i)); t += beat; i += 1
    add(T["A's LEGS"], pluck(hz(33), 2.5), .3); add(T["A's LEGS"] + .25, pluck(hz(32), 2.5), .25)        # A breaks
    add(T['B GOES'] - 2, rise(2), .12)
    for k, n in enumerate([72, 76, 79, 84]): add(T['B GOES'] + k * .09, pluck(hz(n), 1.6), .16)
    for k, n in enumerate([72, 77, 81, 84, 89]): add(T['B IS FIRST'] + k * .07, pluck(hz(n), 2), .15)
    for k, n in enumerate([71, 74, 79]): add(T['A MAKES'] + k * .08, pluck(hz(n), 1.5), .13)
    x = ax(1.0); add(T['C IS TOO'], np.sign(np.sin(2 * np.pi * 92 * x)) * np.exp(-x * 4), .12); add(T['C IS TOO'], kick(), .9)   # time is up
    add(F['endcard'], kick())
    for n in [48, 60, 64, 67, 72, 76]: add(F['endcard'], pluck(hz(n), 3), .14)
    for a, n in [(1.2, 79), (1.6, 84)]: add(F['endcard'] + a, pluck(hz(n), 2), .08)

def solo():   # one runner: steady steps, a small bell at every mark, calm in the night, a big chord at the finish
    marks = [w['t'] for w in W[1:-1]]; end = F['endcard']
    Am, Fm, Cm, Gm = [45, 57, 60, 64], [41, 53, 57, 60], [48, 55, 60, 64], [43, 55, 59, 62]
    ch = list(zip([0] + marks + [end], [Am, Cm, Gm, Fm, Am, Cm, [48, 60, 64, 67]]))
    for i, (t, c) in enumerate(ch): add(t, pad([hz(n) for n in c], (ch[i + 1][0] if i < len(ch) - 1 else D + 1) - t + .5), .05)
    t, i = 0, 0
    while t < end - .2:
        night = marks[2] <= t < marks[3]; g = .5 if t < marks[0] else .55 if night else .8
        if i % 2 == 0: add(t, kick(), .6 * g)
        add(t, step(), .35 * g, .25 if i % 2 else -.25)
        if not night and t > marks[0]: add(t + beat / 2, step(), .14 * g)
        c = [c for a, c in ch if a <= t][-1]
        add(t, pluck(hz(c[1 + [0, 2, 1, 3, 2, 1, 3, 2][i % 8] % 3] + 12)), (.07 if night else .12) * g, .3 * np.sin(i)); t += beat; i += 1
    for k, m in enumerate(marks[:-1]):
        for q, n in enumerate([72 + 2 * k, 79 + 2 * k]): add(m + q * .1, pluck(hz(n), 1.5), .13)
    add(marks[-1] - 1.2, rise(1.8), .1)
    for k, n in enumerate([72, 76, 79, 84, 88]): add(marks[-1] + .6 + k * .07, pluck(hz(n), 2), .16)
    add(end, kick())
    for n in [48, 60, 64, 67, 72, 76]: add(end, pluck(hz(n), 3), .14)
    for a, n in [(1.2, 79), (1.6, 84)]: add(end + a, pluck(hz(n), 2), .08)
(solo if F.get('solo') else abc)()
a = np.stack([L[:N], R[:N]], 1); f = np.ones(N); f[-int(1.5 * SR):] = np.linspace(1, 0, int(1.5 * SR))
a = np.tanh(a * f[:, None] * 1.5); a /= abs(a).max() / .89
with wave.open('a0.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((a * 32767).astype('<i2').tobytes())
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', 'a0.wav', '-af', 'loudnorm=I=-15:TP=-1.5:LRA=9', '-ar', str(SR), 'a.wav'], check=True)
