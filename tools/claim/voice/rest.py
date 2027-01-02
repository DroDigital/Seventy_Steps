"""rest.py <couplets|steps|flute|page>: the other pieces -> work/rest/*.npy (stereo, 48 kHz)"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from voice import *
from voice import _rng
from loud import *
from stems import WOMEN, MEN, take

os.makedirs(A + "work/rest", exist_ok=True)


def keep(n, x, want, win=3.0, ceil=0.8):
    _, l = lufs(x, win)
    x = x * db(want - l.max())
    p = np.abs(x).max()
    if p > ceil * 0.85:
        x = np.where(np.abs(x) > ceil * 0.8, np.sign(x) * (ceil * 0.8 + ceil * 0.2 * np.tanh((np.abs(x) - ceil * 0.8) / (ceil * 0.2))), x)
    np.save(A + f"work/rest/{n}.npy", x.astype(np.float32))
    print(n, round(x.shape[1] / SR, 2), "s, loudest", round(lufs(x, win)[1].max(), 1), "peak", peak(x).round(1), flush=True)


def ease(x, a, b):
    n = x.shape[1]
    t = np.arange(n) / SR
    return x * np.clip(t / a, 0, 1) * np.clip((n / SR - t) / b, 0, 1) ** 2


def couplets(beat=0.4):
    far = sky_tail(7.0, 0.10, 3200, 17)
    for c in range(4):
        R = Room(17)
        F = Room(17)
        r = _rng(100 + c)
        i = 0
        sung = ["m-woman1", "m-man1"] if c < 2 else ["m-boy1"]
        clear = ["gilman-1", "lavinia-1", "eliza-1", "atal-1", "ward-1"]  # (five of them lead, and are understood; the rest are the sky they sing out of)
        pool = [(n, k, 1.0) for k in (0, 1) for n in WOMEN + MEN if not n.startswith("m-")] + [(n, k, 1.3) for n in sung for k in (0, 1)] + [(n, 7, 2.6) for n in clear]
        for nm, k, lead in sorted(pool):
            T = take(nm)
            if 2 * c not in T.lines:
                continue
            q = _rng(20000 + c * 1000 + i)
            i += 1
            man = nm in MEN
            o = 0.5 if man and k in (0, 7) else 1.0
            th = q.uniform(0.94, 1.06) if k and k < 7 else 1.0
            p = ((i * 0.618) % 1) * 2 - 1
            lift = k == 1 and not man and not nm.startswith("m-") and q.random() < 0.5
            if lift:
                o = 2.0
            for l in (0, 1):
                t, y = sing(
                    T,
                    notes(l, 0.5 + 12 * beat * l, beat),
                    2 * c + l,
                    q,
                    octave=o,
                    throat=th,
                    cents=7 if k < 7 else 4,
                    late=0.02 if k < 7 else 0.006,
                    words=True,
                    glide=0.08,
                    air=0.9,
                    ends=0.5,
                    tail=0.3,
                    consonant=0.8 if k < 7 else 1.5,
                    rough=0.045,
                )
                R.put(t, y, p, lead * q.uniform(0.7, 1.1) * (0.35 if lift else 1), dull=7500 if k < 7 else 11000)
        x = R.b * 0.9 + through(R.b, far) * 0.3
        x = ss.sosfilt(ss.butter(2, 140, "hp", fs=SR, output="sos"), x)
        n = int((0.5 + 24 * beat + 3.6) * SR)
        keep(f"couplet{c+1}", ease(x[:, :n], 0.05, 3.4), -23)


def steps(beat=0.5):
    far = sky_tail(8.0, 0.16, 2600, 19)
    mid = sky_tail(3.0, 0.04, 3000, 23)
    ns = notes(0, 0.5, beat)
    n = int((0.5 + 12 * beat + 2.6) * SR)

    def choir(names, times, seed, width, late, o2=0.25, **kw):
        R = Room(12)
        i = 0
        for nm, k in sorted((nm, k) for nm in names for k in range(times)):
            T = take(nm)
            q = _rng(seed + i)
            i += 1
            o = 0.5 if nm in MEN and k % 2 == 0 else 1.0
            if nm not in MEN and k % 4 == 3:
                o = 2.0
            t, y = sing(T, ns, 0, q, octave=o, throat=1.0 if k == 0 else q.uniform(0.92, 1.09), late=late, words=True, ends=0.5, tail=0.3, **kw)
            R.put(t, y, (((i * 0.618) % 1) * 2 - 1) * width if len(names) * times > 1 else 0.12, q.uniform(0.7, 1.1) * (o2 if o == 2 else 1))
        return R.b

    a = choir([x for x in WOMEN + MEN if x != "m-boy1"], 5, 30000, 1.0, 0.03, cents=7, glide=0.1, air=0.8, consonant=0.8, rough=0.03)
    a = ss.sosfilt(ss.butter(2, 3600, fs=SR, output="sos"), a)
    keep("step1", ease((a * 0.5 + through(a, far) * 0.8)[:, : n + SR], 0.05, 3.2), -29)
    b = choir(
        ["m-woman1", "m-man1", "lavinia-1", "pth-2", "eliza-1", "eliza-3", "ward-1", "ward-2", "mazu-1", "atal-1", "atal-3", "gilman-1"],
        1,
        31000,
        0.9,
        0.03,
        cents=8,
        glide=0.1,
        air=1.0,
        consonant=0.8,
        rough=0.045,
    )
    keep("step2", ease((b * 0.9 + through(b, mid) * 0.22)[:, :n], 0.03, 2.2), -26)
    c = choir(["eliza-2", "m-man1", "atal-2"], 1, 32000, 0.7, 0.035, cents=9, glide=0.11, air=1.1, consonant=0.75, rough=0.05)
    keep("step3", ease((c + through(c, mid) * 0.08)[:, :n], 0.03, 1.8), -25)
    T = take("narr-sing")
    q = _rng(33000)
    flat = lambda t: -26 - 12 * np.clip((t - 3) / 3.5, 0, 1) + 5 * np.sin(t * 1.7)
    R = Room(12)
    t, y = sing(T, ns, 0, q, octave=0.5, cents=9, late=0.045, words=True, glide=0.14, air=1.1, ends=0.35, tail=0.15, consonant=0.8, warp=flat, rough=0.055)
    R.put(t, y, 0.1)
    d = R.b
    keep("step4", ease(d[:, : int((0.5 + 12 * beat + 1.1) * SR)], 0.03, 0.7), -24)


def flute():
    """a cracked flute of bone, played by somebody without hands for it: every note is a real one, read faster or slower"""
    src = []
    for i in (1, 2, 3, 4):
        x, _ = librosa.load(A + f"raw/flute-{i}.mp3", sr=SR)
        f0, _, _ = librosa.pyin(x, fmin=600, fmax=1000, sr=SR, hop_length=480)
        f = np.nanmedian(f0)
        src.append((x / np.sqrt((x[SR : 3 * SR] ** 2).mean()), f))
        print("flute", i, round(float(f), 1), "Hz, wanders", round(float(np.nanstd(1200 * np.log2(f0 / f))), 1), "cents")

    def play(line, at, beat, r, off=0.0, which=0, o=2.0):
        """one line: [(t, samples)]"""
        out = []
        base = src[which]
        for k, (t, h, n) in enumerate(notes(line, at, beat)):
            x, f = base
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
                c = c + np.where((u > 0.05) & (u < r.uniform(0.09, 0.15)), 1200, 0)  # it cracks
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
            out.append((t, y * r.uniform(0.85, 1.08) * (1.05 if h > 1 else 0.9)))
        return out

    def lay(R, lines, beat, seed, pan, gain, which, off, start=0.0, o=2.0, wrap=None):
        r = _rng(seed)
        at = start
        for l in lines:
            for t, y in play(l, at, beat * r.uniform(0.985, 1.015), r, off, which, o):
                i = t % wrap if wrap else t
                n = int((wrap - i) * SR) if wrap else len(y)
                R.put(i, y[:n], pan, gain)
                if wrap and n < len(y):
                    R.put(0, y[n:], pan, gain)
            at += 12 * beat

    room = sky_tail(4.0, 0.03, 2600, 29, like=0.3)

    def ring(x):  # the tail of a loop goes round
        L = x.shape[1]
        w = np.stack([ss.fftconvolve(np.tile(x[c], 2), room[c])[L : 2 * L] for c in (0, 1)])
        return x * 0.85 + w * 0.3

    b = 0.62
    D = 48 * b
    R = Room(D)
    lay(R, (0, 1, 0, 1), b, 40, 0.0, 1.0, 0, -14, wrap=D)
    keep("flute1", ring(ss.sosfilt(ss.butter(2, 300, "hp", fs=SR, output="sos"), R.b)), -27)
    R = Room(D)
    lay(R, (0, 1, 0, 1), b, 41, 0.05, 1.0, 0, -14, wrap=D)
    lay(R, (0, 1, 0, 1), b * 1.0, 42, -0.75, 0.7, 1, 27, start=b * 1.37, wrap=D)
    lay(R, (0, 1, 0), b * 4 / 3, 43, 0.8, 0.62, 3, -41, start=b * 3.2, o=2.0, wrap=D)
    keep("flute3", ring(ss.sosfilt(ss.butter(2, 300, "hp", fs=SR, output="sos"), R.b)), -25)
    R = Room(24 * 0.7 + 5)
    lay(R, (0, 9), 0.7, 44, 0.0, 1.0, 0, -6, start=0.3)
    x = R.b * 0.85 + through(R.b, room) * 0.34
    keep("flute_last", ease(x, 0.02, 2.5), -27)


def page():
    x, _ = librosa.load(A + "raw/page.mp3", sr=SR)
    ref = []
    for c in ("1pd1jg", "695j6n", "r0ikhq", "1z0ct4g", "1vsylv5"):
        y, _ = librosa.load(REPO + f"public/voice/narrator-intro-{c}.mp3", sr=SR)
        m = pyloudnorm.Meter(SR).integrated_loudness(y)
        f0, _, _ = librosa.pyin(y, fmin=60, fmax=260, sr=SR)
        C = librosa.feature.spectral_centroid(y=y, sr=SR)[0].mean()
        ref.append(m)
        print(c, "lufs", round(m, 1), "pitch", round(float(np.nanmedian(f0)), 1), "centroid", int(C))
    f0, _, _ = librosa.pyin(x, fmin=60, fmax=260, sr=SR)
    m = pyloudnorm.Meter(SR).integrated_loudness(x)
    print("page lufs", round(m, 1), "pitch", round(float(np.nanmedian(f0)), 1), "centroid", int(librosa.feature.spectral_centroid(y=x, sr=SR)[0].mean()))
    y = x * db(np.mean(ref) - m)
    np.save(A + "work/rest/page.npy", np.stack([y, y]).astype(np.float32))
    print("page set to", round(np.mean(ref), 1), "peak", peak(y[None]).round(1))


if __name__ == "__main__":
    for s in sys.argv[1:]:
        globals()[s]()
