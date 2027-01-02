"""under.py: what lies under the song from 42.5: the one tone, a body that turns, the muttering and a heart. -> work/stems/{tone,turn,mutter,heart}.npy"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from voice import *
from voice import _rng
from stems import save, T0, DUR

V = REPO + "public/voice/narrator-intro-"


def card(c):
    f = A + f"work/card-{c}.npz"
    if not os.path.exists(f):
        x, _ = librosa.load(V + c + ".mp3", sr=SR, mono=True)
        x = ss.sosfiltfilt(ss.butter(2, 60, "hp", fs=SR, output="sos"), x.astype(np.float64)).copy(order="C")
        f0, t = pw.harvest(x, SR, f0_floor=62, f0_ceil=260, frame_period=HOP * 1000)
        f0 = pw.stonemask(x, f0, t, SR)
        np.savez(f, f0=f0.astype(np.float32), sp=np.log(pw.cheaptrick(x, f0, t, SR, fft_size=NFFT) + 1e-16).astype(np.float32), ap=pw.d4c(x, f0, t, SR, fft_size=NFFT).astype(np.float32))
    d = np.load(f)
    return d["f0"], d["sp"], d["ap"]


def mutter(c, a, b, slow, t0, root, pull, seed):
    """card c from a to b seconds, `slow` times slower, its throat four times as long, its pitch `pull` of the way to `root` overtones of the tone"""
    r = _rng(seed)
    f0, L, P = card(c)
    n = int((b - a) * slow / HOP)
    q = np.clip((a + np.arange(n) * HOP / slow) / HOP, 0, len(f0) - 1.01)
    i = q.astype(int)
    w = (q - i)[:, None]
    lg = np.where(f0 > 0, np.log2(np.maximum(f0, 1)), np.nan)
    ok = np.where(f0 > 0)[0]
    lg = np.interp(np.arange(len(f0)), ok, lg[ok])
    med = np.median(lg[ok])
    ls = np.interp(q, np.arange(len(lg)), lg)
    f = TONE * root * 2 ** ((1 - pull) * (ls - med) + 4 * wander(n, 1.0, r) / 1200)
    f = 2 ** ss.filtfilt(*ss.butter(1, 2.2, fs=1 / HOP), np.log2(f))
    S = L[i] * (1 - w) + L[i + 1] * w
    Q = P[i] * (1 - w) + P[i + 1] * w
    z = np.clip(np.arange(BINS) * 4.0, 0, BINS - 1)
    S = np.where(z[None] < BINS - 1, S[:, np.minimum(z.astype(int), BINS - 1)], -30.0)
    Q = Q[:, np.minimum(z.astype(int), BINS - 1)]
    fr = np.arange(BINS) * SR / NFFT
    S = S - (np.maximum(fr - 900, 0) / 300)[None]
    S = S + (np.clip(np.log2(np.maximum(fr, 20) / 70), -1.5, 2.2) * 3.2 / 10 * np.log(10))[None]  # the low end gives way to what a small loudspeaker can carry
    vd = ss.filtfilt(*ss.butter(1, 6, fs=1 / HOP), ((f0[i] > 0) & (f0[i + 1] > 0)).astype(float))
    y = pw.synthesize(f.astype(np.float64), np.exp(S).astype(np.float64).copy(order="C"), np.clip(Q * 0.55, 1e-6, 1 - 1e-6).astype(np.float64).copy(order="C"), SR, HOP * 1000)
    y *= np.interp(np.arange(len(y)) / SR, np.arange(n) * HOP, 0.25 + 0.75 * np.clip(vd, 0, 1))
    e = np.sqrt(ss.sosfiltfilt(ss.butter(1, 1.2, fs=SR, output="sos"), y**2).clip(0) + 1e-12)
    e0 = np.percentile(e, 80)
    return t0, y * (e0 / (e + 0.35 * e0)) / e0 * 0.1


if __name__ == "__main__":
    M = Room(DUR, T0)
    for c, a, b, t, root, pull, p, g, s in (
        ("1vsylv5", 6.6, 10.2, 43.2, 1, 0.62, 0.0, 1.0, 1),
        ("695j6n", 0.1, 2.9, 44.6, 1.5, 0.7, -0.55, 0.42, 2),
        ("695j6n", 11.6, 14.0, 46.2, 2, 0.75, 0.5, 0.4, 3),
        ("1z0ct4g", 0.3, 2.8, 47.3, 1, 0.6, 0.7, 0.35, 4),
        ("r0ikhq", 0.2, 2.4, 45.6, 2, 0.8, -0.8, 0.3, 5),
    ):
        t, y = mutter(c, a, b, 4, t, root, pull, s)
        k = np.arange(len(y)) / SR + t
        M.put(t, y * np.clip((k - t) / 1.5, 0, 1) ** 2, p, g, dull=2600)
    save("mutter", M)
    n = int(DUR * SR)
    t = T0 + np.arange(n) / SR
    r = _rng(77)
    m = int(DUR / HOP) + 1
    tk = T0 + np.arange(m) * HOP
    up = lambda v: np.interp(t, tk, v)
    # the one tone: forty overtones of it, all of one phase with it, a throat of a very large kind over them that opens and closes
    ph = 2 * np.pi * np.cumsum(TONE * 2 ** (up(2.5 * wander(m, 2.0, r) * np.clip((tk - 42) / 3, 0, 1)) / 1200)) / SR
    R = Room(DUR, T0)
    y = np.zeros((2, n))
    f1 = 150 * 2 ** (0.75 * np.sin(2 * np.pi * (tk - 43) / 7.3) + 0.25 * wander(m, 0.8, r))
    f2 = 390 * 2 ** (0.5 * np.sin(2 * np.pi * (tk - 44.2) / 5.1 + 1) + 0.2 * wander(m, 0.8, r))
    for h in range(1, 41):
        f = h * TONE
        a = (1 / h**0.62) * (0.35 + np.exp(-((np.log2(f / f1) / 0.45) ** 2)) * 1.5 + np.exp(-((np.log2(f / f2) / 0.4) ** 2)) * 1.2) * np.exp(-f / 900)
        a = a * 10 ** (1.5 * wander(m, 0.6, r) / 20)
        o = np.sin(h * ph + r.uniform(0, 2 * np.pi))
        d = 0.28 * r.uniform(-1, 1) * (h > 2)
        y[0] += up(a) * (1 - d) * o
        y[1] += up(a) * (1 + d) * o
    lift = np.interp(t, [42.4, 44.2, 46.2, 47.6, 49.2, 50.6, 52.4, 54.2], [0, 0.12, 0.42, 0.34, 0.6, 0.5, 0.95, 1.15]) ** 1.25
    R.b = y * lift * 0.1
    save("tone", R)
    # a body turning over: weight shifted from one side to the other, twice
    R = Room(DUR, T0)
    w = r.standard_normal(n)
    k = r.standard_normal(n)
    b = (
        ss.sosfiltfilt(ss.butter(2, (28, 95), "bp", fs=SR, output="sos"), w) * 3
        + ss.sosfiltfilt(ss.butter(2, (95, 260), "bp", fs=SR, output="sos"), k) * 0.9
        + ss.sosfiltfilt(ss.butter(2, (260, 700), "bp", fs=SR, output="sos"), w) * 0.16
    )
    e = sum(g * np.exp(-np.where(t < c, (t - c) / u, (t - c) / d) ** 2) for c, u, d, g in ((45.6, 1.5, 1.0, 0.6), (49.9, 1.9, 1.1, 0.85), (54.3, 2.1, 1, 1.2)))
    e *= up(10 ** (2.2 * wander(m, 0.22, r) / 20))
    pan = np.interp(t, [43, 46.5, 48, 51, 52, 54], [-0.5, 0.45, 0.35, -0.4, -0.3, 0.2])
    R.b = np.stack([np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)]) * b * e
    save("turn", R)
