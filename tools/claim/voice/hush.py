"""hush.py: 59.0 one breath drawn in by all; 59.6 they hush him. -> work/stems/h-*.npy (stereo, seconds 58 to 72)"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from voice import *
from voice import _rng

T1, D1 = 58.0, 15.0
AT, BEAT = 60.02, 0.44  # when the first syllable comes, out of the hush, and how long a beat is
SH = ["pth-1", "pth-2", "pth-3", "eliza-1", "eliza-2", "eliza-3", "ward-1", "ward-2", "ward-3", "mazu-1", "mazu-2", "mazu-3", "atal-1", "atal-2", "atal-3"]


def sv(s, R):
    np.save(A + f"work/stems/h-{s}.npy", R.b.astype(np.float32))
    print(s, "rms", 10 * np.log10((R.b**2).mean() + 1e-20).round(1), flush=True)


def speed(y, k):
    return librosa.resample(y, orig_sr=int(SR * k), target_sr=SR)  # higher and shorter by k


def find_sh(T):
    """the shhh after the eighth line, and the whispered "slumber, watcher" after it"""
    x = T.x.astype(np.float64)
    b = int((T.lines[7][6][1] + 0.35) * SR)
    e = np.sqrt(ss.sosfiltfilt(ss.butter(1, 12, fs=SR, output="sos"), x[b:] ** 2).clip(0))
    on = e > max(0.02 * e.max(), 2e-4)
    g = []
    i = 0
    while i < len(on):
        if on[i]:
            j = i
            while j < len(on) and on[j : j + int(0.12 * SR)].any():
                j += int(0.06 * SR)
            g.append((b + i, min(b + j, len(x))))
            i = j
        else:
            i += 480
    return [(a / SR, c / SR) for a, c in g if c - a > 0.15 * SR]


def breath():
    """seventy throats draw in air at once: noise through each one's own open throat, which narrows as it fills; the last of it is the loudest, and then it is shut"""
    R = Room(D1, T1)
    i = 0
    for nm in SH:
        T = take(nm)
        v = [x for x in ((0, 2), (3, 2), (4, 2), (6, 0), (0, 0)) if x[0] in T.lines]
        for k in range(5):
            q = _rng(9000 + i)
            i += 1
            a, b = T.lines[v[k][0]][v[k][1]]
            m = int((a + b) / 2 / HOP)
            d = q.uniform(0.44, 0.58)
            t0 = 59.0 + q.uniform(0, 0.05) + (0.56 - d) * 0.3
            n = int(d / HOP)
            u = np.linspace(0, 1, n)
            L = ss.filtfilt(*ss.butter(1, 0.06), T.lsp[m - 3 : m + 4].mean(0))
            th = q.uniform(0.95, 1.12) * (1 + 0.10 * u)
            z = np.clip(np.arange(BINS)[None] / th[:, None], 0, BINS - 1).astype(int)
            S = L[z]
            fr = np.arange(BINS) * SR / NFFT
            S = (
                S + (np.clip(np.log2(np.maximum(fr, 60) / 900), -4, 2.2) * 6.5 / 10 * np.log(10) - np.maximum(fr - 7500, 0) / 2600 - np.clip(350 - fr, 0, None) / 90)[None]
            )  # air, not a voice: its weight lies between one and five thousand
            e = np.exp(S)[:, 8:700].sum(1)
            amp = (0.06 + 0.94 * u**1.5) * np.clip((1 - u) / 0.09, 0, 1) ** 0.8 * np.clip(u / 0.06, 0, 1) / np.sqrt(e)
            x = q.standard_normal(n * 240 + 4096)
            H = np.fft.rfft(np.hanning(1024))
            o = np.zeros(n * 240 + 2048)
            for j in range(n):
                w = x[j * 240 : j * 240 + NFFT] * np.hanning(NFFT)
                o[j * 240 : j * 240 + NFFT] += np.fft.irfft(np.fft.rfft(w) * np.exp(0.5 * S[j]), NFFT) * amp[j]
            R.put(t0 - NFFT / 2 / SR, o, q.uniform(-1, 1), q.uniform(0.5, 1.1), behind=q.choice([0, 0, 0.5]))
    sv("breath", R)


def shush():
    """shhh: each of them, twice, near, dry, from its own side"""
    R = Room(D1, T1)
    i = 0
    for nm in SH:
        g = find_sh(Ts[nm])
        a, b = g[0]
        if b - a > 1.5:
            b = a + 1.25
        x = Ts[nm].x[int(a * SR) : int(b * SR)].astype(np.float64)
        x = ss.sosfiltfilt(ss.butter(2, 350, "hp", fs=SR, output="sos"), x)
        x /= np.sqrt((x**2).mean())
        for k in (1.0, _rng(i).uniform(0.84, 0.95), _rng(i + 99).uniform(1.04, 1.14)):
            q = _rng(9500 + i)
            i += 1
            y = speed(x, k) if k != 1 else x.copy()
            n = len(y)
            d = min(n, int(q.uniform(0.75, 1.15) * SR))
            y = y[:d]
            u = np.arange(d) / SR
            y *= np.clip(u / 0.07, 0, 1) ** 1.2 * np.clip((d / SR - u) / 0.38, 0, 1) ** 1.3
            R.put(59.6 + abs(q.normal(0, 0.045)), y, ((i * 0.618) % 1) * 2 - 1, q.uniform(0.5, 1.1) * (1.0 if k == 1 else 0.7), behind=q.choice([0, 0, 0.4, 0.8]))
    sv("shush", R)


def near():
    """sung under the breath, close by, by everybody: the real takes, as little changed as can be"""
    V = Room(D1, T1)
    W = Room(D1, T1)
    i = 0
    l0 = notes(0, AT, BEAT)
    l1 = notes(1, AT + 12 * BEAT, BEAT)
    for nm in SH + ["lavinia-1", "lavinia-2", "lavinia-3", "gilman-1", "narr-sing", "m-woman1", "m-man1"]:
        T = take(nm)
        man = nm.split("-")[0] in ("gilman", "narr", "mazu", "ward", "atal") or nm == "m-man1"
        for k in range(2):
            q = _rng(9700 + i)
            i += 1
            o = 0.5 if man else 1.0
            th = 1.0 if k == 0 else q.uniform(0.92, 1.1)
            p = ((i * 0.618 + 0.2) % 1) * 2 - 1
            bh = q.choice([0, 0, 0.3, 0.7])
            g = q.uniform(0.6, 1.1) * (1 if k == 0 else 0.7)
            for l, ns in ((0, l0), (1, l1)):
                t, y = sing(T, ns, l, q, octave=o, throat=th, cents=9, late=0.028, words=True, glide=0.10, air=1.25, ends=0.3, tail=0.12, consonant=0.55, rough=0.05)
                V.put(t, y, p, g, behind=bh)
    for nm in SH:  # and the breath of it: the same words whispered
        T = take(nm)
        q = _rng(9900 + i)
        i += 1
        P0 = T.ap
        f = T.f0
        T.ap = np.ones_like(P0) * 0.999
        t, y = sing(T, l0, 0, q, throat=q.uniform(0.95, 1.05), late=0.03, words=True, air=1.0, ends=0.25, tail=0.1, consonant=0.5)
        T.ap = P0
        y = ss.sosfilt(ss.butter(1, 500, "hp", fs=SR, output="sos"), y)
        W.put(t, y, q.uniform(-1, 1), q.uniform(0.5, 1.0))
    sv("near", V)
    sv("whisper", W)


def last():
    """one star that is left over, and goes out at 72"""
    R = Room(D1, T1)
    q = _rng(5)
    d = 7.0
    n = int(d * SR)
    t = np.arange(n) / SR
    m = int(d / HOP) + 2
    c = np.interp(t, np.arange(m) * HOP, 3 * wander(m, 0.9, q) / 1200)
    ph = 2 * np.pi * np.cumsum(40 * TONE * 2**c) / SR
    e = np.interp(t, np.arange(m) * HOP, 10 ** (1.2 * wander(m, 0.5, q) / 20))
    R.put(65.3, (np.sin(ph) + 0.06 * np.sin(2 * ph)) * e * np.sin(np.pi / 2 * np.clip(t / 2.6, 0, 1)) ** 2 * np.clip((6.7 - t) / 1.1, 0, 1) ** 2, 0.35)
    sv("last", R)


if __name__ == "__main__":
    Ts = {n: Take(n) for n in SH}

    def take(n):
        if n not in Ts:
            Ts[n] = Take(n)
        return Ts[n]

    for f in (breath, shush, near, last):
        f()
