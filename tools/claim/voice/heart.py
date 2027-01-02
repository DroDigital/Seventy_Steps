"""heart.py: the game's own heartbeat (public/audio/made/him), 72 a minute, the last beat as the hand comes down. -> work/stems/heart.npy"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from voice import *
from voice import _rng
from stems import save, T0, DUR

R = Room(DUR, T0)
q = _rng(3)
H = []
for i in range(1, 7):
    x, _ = librosa.load(REPO + f"public/audio/made/him/heartbeat{i}.mp3", sr=SR)
    x = x / np.abs(x).max()
    H.append(x)
    e = np.abs(x)
    print(i, round(len(x) / SR, 2), "first", round(np.argmax(e > 0.5) / SR, 3))
for k in range(14):
    t = 53.86 - k * 60 / 72
    x = H[(k * 5) % 6]
    R.put(t - np.argmax(np.abs(x) > 0.5) / SR, x, 0, np.clip(1.05 - k * 0.06, 0.15, 1) * q.uniform(0.9, 1.1))
save("heart", R)
