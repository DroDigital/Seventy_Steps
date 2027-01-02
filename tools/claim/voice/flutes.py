"""flutes.py: the Court's piping, anew (docs/OUTSIDENESS.md 4.6): three single rounds of the one flute, each with its own end, in place of the loop that could not be ended (flute1),
and the last couplet with the two notes that are tried before it -> work/rest/{flute_a,flute_b,flute_c,flute_last}.npy, public/audio/claim/*.mp3. It is the flute of rest.py `flute()`:
the same four recordings of a cracked bone flute, every note a real one, read faster or slower."""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from voice import *
from voice import _rng
from loud import *
from rest import keep, ease
import soundfile as sf, subprocess, json

src = []
for i in (1, 2, 3, 4):
    x, _ = librosa.load(A + f"raw/flute-{i}.mp3", sr=SR)
    f0, _, _ = librosa.pyin(x, fmin=600, fmax=1000, sr=SR, hop_length=480)
    src.append((x / np.sqrt((x[SR : 3 * SR] ** 2).mean()), np.nanmedian(f0)))


def one(k, t, h, n, r, off, which, o=2.0):
    """one note, as rest.py has it (the same order of chance, so that the same seed is the same playing)"""
    x, f = src[which]
    d = h * r.uniform(0.9, 0.985)
    m = int(d * SR)
    u = np.arange(m) / SR
    c = (
        off
        + r.normal(0, 7)
        + 8 * np.interp(u, np.arange(int(d / HOP) + 2) * HOP, wander(int(d / HOP) + 2, 0.35, r))
        - 38 * np.exp(-u / 0.045) * r.uniform(0.5, 1.3)
        - 26 * np.clip((u - d + 0.16) / 0.16, 0, 1) * r.uniform(0, 1.4)
    )
    if r.random() < 0.16:
        c = c + np.where((u > 0.05) & (u < r.uniform(0.09, 0.15)), 1200, 0)
    p = np.cumsum(n * o * TONE * 2 ** (c / 1200) / f)
    p = p - p[0] + (0.16 * SR if k == 0 or r.random() < 0.7 else r.uniform(0.5, 1.2) * SR)
    p = 0.3 * SR + np.abs((p - 0.3 * SR)) if p[0] > 0.3 * SR else p
    L = 3.35 * SR
    p = np.where(p > L, 2 * L - p, p)
    y = (
        np.interp(p, np.arange(len(x)), x)
        * (1 - 0.25 * np.exp(-u / 0.05))
        * np.clip(u / 0.018, 0, 1)
        * np.clip((d - u) / 0.05, 0, 1)
        * (1 + 0.12 * np.interp(u, np.arange(int(d / HOP) + 2) * HOP, wander(int(d / HOP) + 2, 0.2, r)))
    )
    return t, y * r.uniform(0.85, 1.08) * (1.05 if h > 1 else 0.9)


def lay(R, lines, beat, seed, off, start, which=0):
    r = _rng(seed)
    at = start
    for l in lines:
        b = beat * r.uniform(0.985, 1.015)
        for k, (t, h, n) in enumerate(notes(l, at, b)):
            i, y = one(k, t, h, n, r, off, which)
            R.put(i, y, 0.0, 1.0)
        at += 12 * beat


room = sky_tail(4.0, 0.03, 2600, 29, like=0.3)
hp = ss.butter(2, 300, "hp", fs=SR, output="sos")


def done(R, dry, wet):
    return ss.sosfilt(hp, R.b) * dry + through(ss.sosfilt(hp, R.b), room) * wet


B = 0.62
for name, lines, seed, off in (("flute_a", (0, 1), 51, -14), ("flute_b", (0, 1), 52, -9), ("flute_c", (0, 0), 53, -17)):  # (in the third it has lost its place, and pipes the first line twice)
    R = Room(0.3 + 24 * B + 4.4)
    lay(R, lines, B, seed, off, 0.3)
    keep(name, ease(done(R, 0.72, 0.52), 0.02, 2.6), -27)
LEAD = 2.9  # seconds from its beginning to the first note of the tune
R = Room(LEAD + 24 * 0.7 + 4.7)
lay(R, (0, 9), 0.7, 44, -6, LEAD)
q = _rng(61)  # it feels for the note: once too low, and short, and then it has it, hardly blown
for t, h, n, g in ((0.12, 0.3, 10, 0.42), (0.62, 0.95, 12, 0.55)):
    i, y = one(0, t, h, n, q, -20, 0)
    m = len(y)
    u = np.arange(m) / SR
    R.put(i, y * g * np.clip(u / 0.09, 0, 1) * np.clip((m / SR - u) / 0.22, 0, 1), 0.0, 1.0, dull=2600)
x = done(R, 0.85, 0.34)
keep("flute_last", ease(x, 0.02, 2.5), -27)
from game import into

for n in ("flute_a", "flute_b", "flute_c", "flute_last"):
    into(n, np.load(A + f"work/rest/{n}.npy").astype(float).mean(0)[None], "128k")
