"""stems.py <stem> ...: the scene's layers, each laid out in space and kept as work/stems/<stem>.npy (stereo, seconds 6 to 56, 48 kHz, float32). mix.py puts them together."""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from voice import *
from voice import _rng

T0, DUR = 6.0, 50.0
WOMEN = ["m-woman1", "lavinia-1", "lavinia-2", "lavinia-3", "pth-1", "pth-2", "pth-3", "eliza-1", "eliza-2", "eliza-3"]
MEN = ["m-man1", "gilman-1", "ward-1", "ward-2", "ward-3", "mazu-1", "mazu-2", "mazu-3", "atal-1", "atal-2", "atal-3"]
OPEN = [(0, 2), (3, 2), (3, 4), (4, 2), (4, 4), (6, 0), (6, 4), (1, 4)]
OO = [(6, 2), (1, 6), (0, 6), (2, 2)]  # where open vowels are, and narrow ones
_c = {}


def take(n):
    if n not in _c:
        if len(_c) > 7:
            _c.pop(next(iter(_c)))
        _c[n] = Take(n)
    return _c[n]


def spread(i, n, r):
    return float(np.clip(((i * 0.6180339 + 0.31) % 1) * 2 - 1 + r.normal(0, 0.06), -1, 1))


def save(s, R):
    np.save(A + f"work/stems/{s}.npy", R.b.astype(np.float32))
    print(s, "rms", 10 * np.log10((R.b**2).mean() + 1e-20).round(1), flush=True)


def song(which):
    o, pool, count, thr, ce, seed, air, dull = {
        "hi": (2.0, WOMEN + ["ward-1", "ward-3", "atal-1", "atal-2"], 42, (1.0, 1.14), 7, 1, 0.55, 5200),
        "mid": (1.0, WOMEN + MEN, 64, (0.9, 1.12), 7, 2, 0.8, 7000),
        "low": (0.5, MEN + ["pth-1", "pth-2", "pth-3"], 38, (0.86, 1.0), 6, 3, 0.8, 6000),
    }[which]
    r = _rng(seed)
    order = sorted(range(count), key=lambda i: i % len(pool))
    Rs = {l: Room(DUR, T0) for l in range(5)}
    for i in order:
        T = take(pool[i % len(pool)])
        th = r.uniform(*thr)
        p = spread(i, count, r)
        q = _rng(seed * 1000 + i)
        for l, at, b in SUNG:
            if which == "low" and l < 2:
                continue
            src = l if l in T.lines else q.choice(list(T.lines))
            hurried = l == 4
            ns = notes(l, at, b)
            if hurried:
                ns = ns[:6]
            t, y = sing(
                T,
                ns,
                src,
                q,
                octave=o,
                throat=th,
                cents=ce,
                late=(0.045 if l < 2 else 0.05),
                glide=0.06 if hurried else 0.11,
                air=air,
                soft=0.22 if hurried else 0.6,
                ends=0.3 if hurried else 0.9,
                tail=0.5 if hurried else 0.3,
            )
            Rs[l].put(t, y, p, q.uniform(0.75, 1.2), dull=dull * q.uniform(0.7, 1.2))
    for l, R in Rs.items():
        if which == "low" and l < 2:
            continue
        save(f"{which}{l}", R)


def halo():
    """what every note leaves standing: single vowels, longer and more of them as it goes on"""
    r = _rng(11)
    names = WOMEN + MEN
    jobs = []
    for l, at, b in SUNG[:5]:
        for k, (t, h, n) in enumerate(notes(l, at, b)):
            if t >= 53.5:
                continue
            last = [2.6, 3.6, 6, 8.5, 7][l] * (1.25 if k in (0, 6) else 1)
            m = [4, 5, 8, 10, 8][l]
            for _ in range(m):
                jobs.append((names[r.integers(len(names))], t + r.uniform(0, 0.5), last * r.uniform(0.8, 1.25), n, r.choice([1, 1, 1, 2] if l < 2 else [1, 1, 2, 0.5, 0.5]), l))
    R = Room(DUR, T0)
    for i, (nm, t, d, n, o, l) in enumerate(sorted(jobs, key=lambda j: j[0])):
        T = take(nm)
        q = _rng(4000 + i)
        v = [x for x in (OO if q.random() < 0.65 else OPEN) if x[0] in T.lines] or [(list(T.lines)[0], 2)]
        c = v[q.integers(len(v))]
        N = int(d / HOP)
        t, y = hold(T, *c, t, np.full(N, n * TONE * o), swell(N, min(0.9, d * 0.3), d * 0.7), q, throat=q.uniform(0.92, 1.1), air=0.7, tilt=3, above=900)
        R.put(t, y, spread(i, 0, q), q.uniform(0.6, 1.0) * [0.55, 0.65, 0.85, 1, 1][l] * (0.8 if o == 2 else 1), dull=3800)
    save("halo", R)


def hum():
    """the first note: 3, 4 and 6, hummed, from infinitely far; it stays and breathes until the end"""
    R = Room(DUR, T0)
    names = ["m-man1", "mazu-1", "mazu-2", "pth-1", "pth-3", "gilman-1", "ward-2", "m-woman1"]
    jobs = []
    for i in range(30):
        jobs.append((names[i % 8], [3, 4, 6, 3, 6][i % 5], i))
    for nm, n, i in sorted(jobs):
        T = take(nm)
        q = _rng(6000 + i)
        N = int((55 - 14) / HOP) - int(q.uniform(0, 1.6) / HOP)
        t = 14 + q.uniform(0, 1.5) * (i > 4)
        g = np.clip((np.arange(N) * HOP) / (2.6 + q.uniform(0, 2)), 0, 1) ** 1.3 * (0.62 + 0.38 * np.sin(2 * np.pi * np.arange(N) * HOP / q.uniform(7, 13) + q.uniform(0, 6)))
        c = (6, 2) if 6 in T.lines else (1, 6)
        t, y = hold(T, *c, t, np.full(N, n * TONE), g, q, throat=q.uniform(0.85, 1.0), air=0.35, tilt=11, above=260, cents=4)
        R.put(t, y, spread(i, 0, q), {3: 1, 4: 0.55, 6: 0.6}[n] * q.uniform(0.7, 1.1), dull=1400)
    save("hum", R)


def stars():
    """one voice to each star, where it stands: overtones 24 to 64, coming with the light that runs in; afterwards they answer each note of the song far above it"""
    r = _rng(21)
    R = Room(DUR, T0)
    A_ = Room(DUR, T0)

    def one(f, d, up, dn, q):
        n = int(d * SR)
        t = np.arange(n) / SR
        m = int(d / HOP) + 2
        c = np.interp(t, np.arange(m) * HOP, (q.normal(0, 3) + 3.5 * wander(m, 0.8, q)) / 1200)
        ph = 2 * np.pi * np.cumsum(f * 2**c) / SR
        br = ss.sosfilt(ss.butter(2, (f * 0.975, f * 1.025), "bp", fs=SR, output="sos"), q.standard_normal(n))
        e = np.interp(t, np.arange(m) * HOP, 10 ** (1.3 * wander(m, 0.5, q) / 20))
        s = np.sin(np.pi / 2 * np.clip(t / up, 0, 1)) ** 2 * np.sin(np.pi / 2 * np.clip((d - t) / dn, 0, 1)) ** 2
        return (np.sin(ph) + 0.07 * np.sin(2 * ph + 1) + 0.012 * np.sin(3 * ph) + 0.5 * br) * e * s

    for i in range(80):
        q = _rng(7000 + i)
        n = q.choice([24, 30, 32, 36, 40, 48, 54, 60, 64, 26, 44], p=np.array([12, 8, 14, 12, 13, 13, 6, 7, 9, 3, 3]) / 100)
        up, dn = q.uniform(1.6, 3.4), q.uniform(2, 5)
        d = up + dn + q.uniform(0, 2.5)
        t = 6.5 + 7.2 * (i / 80) ** 0.72 + q.uniform(-0.1, 0.5) * (i > 0)
        R.put(t, one(n * TONE, d, up, dn, q), spread(i, 0, q), (24 / n) ** 0.9 * q.uniform(0.5, 1))
    j = 0
    for l, at, b in SUNG:
        for t, h, n in notes(l, at, b):
            if t > 53.5:
                continue
            for k in range(7 if l < 4 else 5):
                q = _rng(7500 + j)
                j += 1
                o = q.choice([4, 4, 2])
                d = h + q.uniform(1.2, 3.5)
                A_.put(t + q.uniform(0, 0.35), one(n * o * TONE, d, min(0.5, h * 0.4), d - 0.55 * h, q), spread(j, 0, q), (24 / (n * o)) ** 0.8 * q.uniform(0.5, 1))
    save("stars", R)
    save("answer", A_)


def slide():
    """from 42 the voices let go of the tune, each its own way, and come to stand as overtones of the one tone; the eleventh stays against the twelfth"""
    r = _rng(31)
    R = Room(DUR, T0)
    names = WOMEN + MEN
    E = Room(DUR, T0)
    goal = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 20, 22, 24]
    jobs = []
    for i in range(64):
        jobs.append((names[i % len(names)], i, goal[i % len(goal)]))
    for nm, i, g in sorted(jobs):
        q = _rng(8000 + i)
        T = take(nm)
        t0 = q.uniform(42, 45.5)
        N = int((54.6 - t0) / HOP)
        t = t0 + np.arange(N) * HOP
        start = q.choice([12, 13, 11, 10, 9, 8]) * q.choice([0.5, 1, 1, 2])
        start = min([start, start / 2, start * 2], key=lambda s: abs(np.log2(s / g)))
        go = q.uniform(46.2, 48.5)
        w = q.uniform(1.2, 2.6)
        k = 1 / (1 + np.exp(-(t - go) / w * 3))
        bend = q.normal(0, 0.05) * np.sin(np.pi * k)
        f = TONE * 2 ** (np.log2(start) * (1 - k) + np.log2(g) * k + bend)
        calm = np.clip((53 - t) / 5, 0.12, 1)
        a = np.clip((t - t0) / q.uniform(2, 4), 0, 1) ** 1.4 * (0.7 + 0.3 * np.sin(2 * np.pi * t / q.uniform(3, 6) + q.uniform(0, 6))) * (1 + 0.9 * np.clip((t - 49) / 5, 0, 1))
        v = [x for x in OPEN if x[0] in T.lines] or [(list(T.lines)[0], 2)]
        c = v[q.integers(len(v))]
        _, y = hold(T, *c, t0, f, a, q, throat=q.uniform(0.8, 1.05), air=0.8, tilt=2, above=1200, cents=7, calm=calm)
        R.put(t0, y, spread(i, 0, q) * 0.9, g**-0.35 * 2 * q.uniform(0.7, 1), dull=4500)
    for i in range(16):  # eleven against twelve, from a little before 42
        q = _rng(8500 + i)
        nm = names[(i * 5) % len(names)]
        T = take(nm)
        t0 = q.uniform(41.6, 43.6)
        N = int((54.6 - t0) / HOP)
        t = t0 + np.arange(N) * HOP
        n = [11, 12, 11, 22, 11, 5.5, 12, 11][i % 8]
        a = np.clip((t - t0) / 2.5, 0, 1) ** 1.3 * (0.75 + 0.25 * np.sin(2 * np.pi * t / q.uniform(2.5, 5) + i))
        v = [x for x in OPEN if x[0] in T.lines] or [(list(T.lines)[0], 2)]
        c = v[q.integers(len(v))]
        _, y = hold(T, *c, t0, np.full(N, n * TONE), a, q, throat=q.uniform(0.9, 1.1), air=0.8, cents=3, calm=np.clip((53 - t) / 8, 0.2, 1))
        E.put(t0, y, spread(i, 0, q) * 0.8, q.uniform(0.6, 1), dull=5000)
    save("slide", R)
    save("eleven", E)


JOBS = {"hi": lambda: song("hi"), "mid": lambda: song("mid"), "low": lambda: song("low"), "halo": halo, "hum": hum, "stars": stars, "slide": slide}
if __name__ == "__main__":
    for s in sys.argv[1:]:
        JOBS[s]()
