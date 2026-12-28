# python3 sound.py [film]  -> a.wav. Our own soundtrack (footsteps, kick, plucks), made from nothing, so there is no licence to care about.
# Timed to the fixed scene times in films.json: 0, 2.7, 5.7, 8.6, 11.2, 14.9, end 19.2.
import json, subprocess, sys, wave
import numpy as np
SR, D = 44100, 19.2
N = int(D * SR)
L = np.zeros(N + SR * 3); R = L.copy(); rng = np.random.default_rng(3)
def add(t, x, g=1, pan=0):
    o = int(t * SR); n = min(len(x), len(L) - o)
    if n > 0:
        L[o:o + n] += x[:n] * g * (1 - max(0, pan)); R[o:o + n] += x[:n] * g * (1 + min(0, pan))
def ax(d): return np.arange(int(d * SR)) / SR
def kick(): x = ax(.32); return np.sin(2 * np.pi * (48 * x + 3 * (1 - np.exp(-x * 28)))) * np.exp(-x * 11)
def step(): x = ax(.09); n = np.convolve(rng.standard_normal(len(x)), np.ones(6) / 6, 'same'); return n * np.exp(-x * 55)
def pluck(f, d=.9): x = ax(d); return sum(np.sin(2 * np.pi * f * k * x) * np.exp(-x * (4 + 3 * k)) / k ** 1.6 for k in range(1, 6))
def pad(fs, d):
    x = ax(d); e = np.minimum(1, x / .5) * np.minimum(1, (d - x) / .6)
    return sum(np.sin(2 * np.pi * f * x + .6 * np.sin(2 * np.pi * .18 * x)) + .4 * np.sin(2 * np.pi * f * 1.004 * x) for f in fs) * e
def hz(n): return 440 * 2 ** ((n - 69) / 12)
beat = 60 / 150
chords = [(0, [45, 57, 60, 64]), (3.2, [41, 53, 57, 60]), (6.4, [48, 55, 60, 64]), (9.6, [43, 55, 59, 62]), (12.8, [45, 57, 60, 64]), (14.9, [48, 60, 64, 67])]
for i, (t, c) in enumerate(chords):
    add(t, pad([hz(n) for n in c], (chords[i + 1][0] if i < 5 else D) - t + .5), .05)
t, i = 0, 0
while t < 14.7:                                     # footsteps that grow
    g = .25 + .75 * min(1, t / 11)
    add(t, kick(), .55 * g if i % 2 == 0 or t > 8.6 else 0); add(t, step(), .35 * g, .25 if i % 2 else -.25)
    if t > 5.7: add(t + beat / 2, step(), .12 * g)
    c = [c for a, c in chords if a <= t][-1]
    if t > 2.7: add(t, pluck(hz(c[1 + [0, 2, 1, 3, 2, 1, 3, 2][i % 8] % 3] + 12)), .12 * g, .3 * np.sin(i))
    t += beat; i += 1
sc = json.load(open('films.json'))[sys.argv[1] if len(sys.argv) > 1 else 'zero']['sc']; lo, hi = int(sc[3][4]), int(sc[4][4])
for n in range(lo, hi):                            # one tick per box in the last stretch
    add(((n - lo) / (hi - lo)) ** (1 / 1.7) * 2.7 + 11.45, pluck(hz([72, 74, 76, 79, 81][n % 5] + (12 if n - lo > (hi - lo) / 2 else 0)), .25), .05, .4 * np.sin(n))
add(14.9, kick())
for n in [48, 60, 64, 67, 72, 76]: add(14.9, pluck(hz(n), 3), .14)
for a, n in [(16.1, 79), (16.5, 84)]: add(a, pluck(hz(n), 2), .08)
a = np.stack([L[:N], R[:N]], 1); f = np.ones(N); f[-int(1.3 * SR):] = np.linspace(1, 0, int(1.3 * SR))
a = np.tanh(a * f[:, None] * 1.5); a /= abs(a).max() / .89
with wave.open('a0.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((a * 32767).astype('<i2').tobytes())
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', 'a0.wav', '-af', 'loudnorm=I=-15:TP=-1.5:LRA=9', '-ar', str(SR), 'a.wav'], check=True)
