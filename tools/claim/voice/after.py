"""after.py: what comes after the silence, led and laid out: work/after.npy (stereo, 0 to 75 s)"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from voice import *
from loud import *

N = 75 * SR
t = np.arange(N) / SR
P = A + "work/stems/h-"


def dbs(*k):
    return 10 ** (np.interp(t, [a for a, _ in k], [b for _, b in k]) / 20)


def stem(n, a, b):
    o = np.zeros((2, N))
    x = np.load(P + n + ".npy")
    i = 58 * SR
    m = min(x.shape[1], N - i)
    o[:, i : i + m] = x[:, :m]
    k = slice(int(a * SR), int(b * SR))
    return o / np.sqrt((o[:, k] ** 2).mean() + 1e-20) * 0.1


br = stem("breath", 59.2, 59.55) * db(-1)
sh = stem("shush", 59.7, 60.3) * dbs((59.5, 0), (60.3, -3), (61, -8))
v = stem("near", 60.2, 64) * db(-1.5)
w = stem("whisper", 60.2, 64) * dbs((60, -7), (62.5, -9), (64, -14))
x = ss.sosfilt(ss.butter(3, 95, "hp", fs=SR, output="sos"), br + sh + v + w)


# he sinks: the top closes from 62 on, and everything goes a long way off
def closing(x):
    """a low-pass that closes, block by block, without a step"""
    knots = [(61.6, 15000), (63, 5200), (64.5, 1900), (66, 800), (68, 260)]
    f = np.exp(np.interp(t[::256], [a for a, _ in knots], np.log([b for _, b in knots])))
    o = x.copy()
    i0 = int(61.4 * SR) // 256
    z = [np.zeros((2, 2)) for _ in range(4)]
    for s in range(i0, N // 256):
        k = slice(s * 256, (s + 1) * 256)
        b, a = ss.butter(1, f[s], fs=SR)
        y = x[:, k]
        for c in (0, 1):
            y1, z[c * 2][0:1, 0:1] = ss.lfilter(b, a, y[c], zi=z[c * 2][0, 0:1])
            y2, zz = ss.lfilter(b, a, y1, zi=z[c * 2 + 1][0, 0:1])
            z[c * 2 + 1][0, 0] = zz[0]
            o[c, k] = y2
    return o


d = closing(x)
tail = through(d, sky_tail(5.0, 0.12, 1500, 13))
k = np.interp(t, [61.5, 67], [0, 1])
out = d * (1 - 0.75 * k) + tail * k * 0.9
W = [(59.3, -24), (59.62, -22), (60.3, -20), (62.2, -20.5), (63.5, -24), (65, -31), (66.5, -41), (67.6, -54), (68, -66)]
g = np.ones(N)
for _ in range(3):
    tk, now = lufs(out * g, 0.8, 0.02)
    ok = (tk > 59.25) & (tk < 67.8)
    dd = np.interp(tk, tk[ok], np.clip(np.interp(tk[ok], [a for a, _ in W], [b for _, b in W]) - now[ok], -40, 30))
    dd = ss.filtfilt(*ss.butter(1, 0.9, fs=50), dd)
    g *= 10 ** (np.interp(t, tk, dd) / 20)
out *= g * np.clip((68.2 - t) / 0.6, 0, 1) ** 2
i0 = int(59.0 * SR)
out[:, :i0] = 0
out[:, i0 : i0 + 960] *= np.sin(np.pi / 2 * np.linspace(0, 1, 960)) ** 2
st = stem("last", 68, 71)
st *= db(-50.5 - lufs(st, 3.0)[1][int(69.5 / 0.05)])
out += st * np.clip((72.05 - t) / 0.05, 0, 1)
p = np.abs(out).max()
print("peak", 20 * np.log10(p).round(1))
out = np.where(np.abs(out) > 0.62, np.sign(out) * (0.62 + 0.2 * np.tanh((np.abs(out) - 0.62) / 0.2)), out)
np.save(A + "work/after.npy", out)
