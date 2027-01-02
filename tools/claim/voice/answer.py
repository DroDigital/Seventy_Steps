"""answer.py: the one low note with which it answers whoever looks up at it in a later night -> work/rest/answer.npy, public/audio/claim/answer.mp3.
It is the first note of its own scene again (stems.py `hum`: 3, 4 and 6, hummed, from infinitely far), once, and let go."""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from voice import *
from voice import _rng
from loud import *
from stems import take, spread
from rest import keep, ease
import soundfile as sf, subprocess, re

DUR = 7.6
R = Room(DUR)
names = ["m-man1", "mazu-1", "mazu-2", "pth-1", "pth-3", "gilman-1", "ward-2", "m-woman1"]
jobs = [(names[i % 8], [3, 4, 6, 3, 6][i % 5], i) for i in range(30)]
for nm, n, i in sorted(jobs):
    T = take(nm)
    q = _rng(9000 + i)
    late = q.uniform(0, 0.5) * (i > 4)
    d = q.uniform(3.6, 4.6)
    N = int(d / HOP)
    g = swell(N, q.uniform(1.3, 1.8), q.uniform(1.9, 2.5))
    c = (6, 2) if 6 in T.lines else (1, 6)
    t, y = hold(T, *c, late, np.full(N, n * TONE), g, q, throat=q.uniform(0.85, 1.0), air=0.35, tilt=11, above=260, cents=4)
    R.put(t, y, spread(i, 0, q), {3: 1, 4: 0.55, 6: 0.6}[n] * q.uniform(0.7, 1.1), dull=1400)
x = R.b * 0.7 + through(R.b, sky_tail(7.0, 0.12, 2200, 31)) * 0.42
x = ss.sosfilt(ss.butter(2, 60, "hp", fs=SR, output="sos"), x)
keep("answer", ease(x, 0.03, 2.6), -24.5)
from game import into

into("answer", np.load(A + "work/rest/answer.npy").astype(float), "160k")
