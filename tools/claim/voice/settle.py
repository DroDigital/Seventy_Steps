"""settle.py: what is heard at the Court as he sinks back: a soft enormous thud, and one long breath let out that sinks as it goes. Three takes laid over one another, the breaths run slower than they came (a larger chest), all of it darker
and darker to its end. Cut and levelled by the halls' own tool (tools/place_sounds.py, tools/creature_sounds.py)."""

import sys, numpy as np
import os

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from game import INTO, REPO, TAKES

sys.path.insert(0, REPO + "tools")
import creature_sounds as c, place_sounds as p
from scipy.signal import butter, sosfiltfilt, resample_poly, stft, istft

RATE = c.RATE
thud = c.load(TAKES + "raw/thud.mp3")
A = c.load(TAKES + "raw/sigh-1.mp3")
B = c.load(TAKES + "raw/sigh-2.mp3")
hp = lambda x, f: sosfiltfilt(butter(2, f, "highpass", fs=RATE, output="sos"), x)
slow = lambda x, r: resample_poly(x, 100, round(100 * r))
n = int(9.4 * RATE)


def put(x, at, k):
    y = np.zeros(n)
    a = int(at * RATE)
    m = min(len(x), n - a)
    y[a : a + m] = x[:m] * k
    return y


def rms(x):
    return np.sqrt(np.sort(x**2)[-int(2 * RATE) :].mean())


def sink(x, f0, f1, t0, t1, order=2.2):
    """a low-pass whose edge goes from f0 to f1 between t0 and t1"""
    f, t, z = stft(x, RATE, nperseg=2048, noverlap=1536)
    u = np.clip((t - t0) / (t1 - t0), 0, 1)
    edge = f0 * (f1 / f0) ** u
    z *= 1 / np.sqrt(1 + (f[:, None] / edge[None, :]) ** (2 * order))
    y = istft(z, RATE, nperseg=2048, noverlap=1536)[1]
    y = np.pad(y, (0, max(0, n - len(y))))[:n]
    return y


ra, rb, kb, kt = 0.66, 0.44, 1.0, 1.1  # how slowly the two breaths go, how loud the second is, and the thud
t = put(hp(thud, 30), 0, kt / rms(hp(thud, 30)) * 0.1)
a = put(slow(A, ra), 0.45, 1 / rms(A) * 0.1)
b = put(slow(B, rb), 0.25, kb / rms(B) * 0.1)
x = t + sink(a + b, 2600, 520, 1.5, 7.5)
fall = np.ones(n)
i = int(5.6 * RATE)
fall[i:] = np.cos(np.linspace(0, np.pi / 2, n - i)) ** 1.5
x *= fall
y = p.cut(x, "end", 8.0)
y = c.level(y, p.LOUD["heard"], p.SQUASH["end"])
to = INTO + "public/audio/places/azathoth/end1.mp3"
os.makedirs(os.path.dirname(to), exist_ok=True)
c.write_mp3(y, to)
print(to, round(len(y) / RATE, 2), "s", round(c.loudness(y), 1), "LUFS")
