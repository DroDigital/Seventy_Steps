"""voice.py: one voice laid on the notes. A take is taken apart once by WORLD (pitch, spectrum, breath), kept in work/<take>.npz; `sing` lays its syllables on notes and puts it together again."""

import os, json, warnings

warnings.filterwarnings("ignore")
import numpy as np, librosa, pyworld as pw, scipy.signal as ss
from game import TAKES as A, REPO

SR = 48000
HOP = 0.005
TONE = 36.708
NFFT = 2048
BINS = NFFT // 2 + 1
FIRST = [12, 10, 12, 10, 9, 10, 8]
SECOND = [12, 13, 12, 11, 10, 11, 9]
LAST = [12, 13, 12, 11, 10, 9, 8]
HELD = [2, 1, 2, 1, 2, 1, 3]
SUNG = [(0, 18, 0.66), (1, 25.95, 0.66), (2, 34, 0.6), (3, 41.3, 0.6), (4, 48.85, 0.572)]
STOPS, BREATH, HUSH = 54.0, 59.0, 59.6


def notes(line, at, beat):
    """[(when, how long, overtone)] of one line"""
    o = []
    t = at
    for n, h in zip(LAST if line == 9 else SECOND if line % 2 else FIRST, HELD):
        o.append((t, h * beat, n))
        t += h * beat
    return o


def db(v):
    return 10 ** (v / 20)


class Take:
    def __init__(s, name):
        s.name = name
        f = A + f"work/{name}.npz"
        if not os.path.exists(f):
            x, _ = librosa.load(A + f"raw/{name}.mp3", sr=SR, mono=True)
            x = x.astype(np.float64)
            x = ss.sosfiltfilt(ss.butter(2, 45, "hp", fs=SR, output="sos"), x).copy(order="C")
            f0, t = pw.harvest(x, SR, f0_floor=62, f0_ceil=650, frame_period=HOP * 1000)
            f0 = pw.stonemask(x, f0, t, SR)
            sp = pw.cheaptrick(x, f0, t, SR, fft_size=NFFT)
            ap = pw.d4c(x, f0, t, SR, fft_size=NFFT)
            np.savez(f, f0=f0.astype(np.float32), sp=np.log(sp + 1e-16).astype(np.float32), ap=ap.astype(np.float32), x=x.astype(np.float32))
        d = np.load(f)
        s.f0, s.lsp, s.ap, s.x = d["f0"], d["sp"], d["ap"], d["x"]
        s.e = 10 * np.log10(np.exp(s.lsp).mean(1) + 1e-16)
        s.lines = {l["line"]: s._vowels(l["syl"]) for l in json.load(open(A + f"work/{name}.json"))}

    def _vowels(s, syl):
        """of every syllable, the frames in which its vowel stands: voiced, and within 9 dB of its loudest"""
        o = []
        for y in syl:
            a, b = int(y["before"] / HOP), max(int(y["after"] / HOP), int(y["to"] / HOP) + 2)
            a = min(a, int(y["at"] / HOP))
            b = min(b + 1, len(s.e))
            m = min(max((int(y["at"] / HOP) + int(y["to"] / HOP)) // 2, a), b - 1)
            ok = (s.f0[a:b] > 0) & (s.e[a:b] > s.e[a:b].max() - 10)
            if not ok[m - a]:
                w = np.where(ok)[0]
                if len(w):
                    m = a + w[np.abs(w - (m - a)).argmin()]
                else:
                    o.append((a * HOP, b * HOP))
                    continue
            i = j = m
            while i > a and ok[i - 1 - a]:
                i -= 1
            while j < b - 1 and ok[j + 1 - a]:
                j += 1
            o.append((i * HOP, (j + 1) * HOP))
        for k in range(len(o) - 1):  # two vowels with nothing between them: parted where the sound changes most
            if o[k][1] > o[k + 1][0]:
                a, b = int(syl[k]["to"] / HOP), max(int(syl[k + 1]["at"] / HOP), int(syl[k]["to"] / HOP) + 2)
                a = max(a - 2, int(o[k][0] / HOP) + 4)
                b = min(max(b + 2, a + 2), int(o[k + 1][1] / HOP) - 4)
                w = s.lsp[:, 4:340:4]
                d = [np.abs(w[min(f + 4, len(w) - 1)] - w[max(f - 4, 0)]).mean() for f in range(a, max(b, a + 1))]
                c = (a + int(np.argmax(d))) * HOP
                o[k] = (o[k][0], max(c - 0.01, o[k][0] + 0.02))
                o[k + 1] = (min(c + 0.01, o[k + 1][1] - 0.02), o[k + 1][1])
        return [(float(a), float(b)) for a, b in o]


_rng = np.random.default_rng


def wander(n, tau, r):
    """a slow unevenness, about 1 in size"""
    k = np.exp(-HOP / tau)
    w = r.standard_normal(n + int(4 * tau / HOP))
    y = ss.lfilter([np.sqrt(1 - k * k)], [1, -k], w)
    return ss.lfilter([0.15], [1, -0.85], y)[-n:]


def sing(take, ns, line, r, octave=1.0, throat=1.0, cents=6.0, late=0.03, words=False, glide=0.09, air=1.0, ends=0.35, tail=0.25, soft=0.5, consonant=1.0, warp=None, rough=1e-6):
    """The line's syllables on the notes `ns`. Gives (when it begins, its samples). words: with its consonants, else vowels only, one going over into the next.
    octave: times the written note; throat: longer (<1) or shorter; air: how much of its breath is left in; soft: how slowly a note comes in; ends: how the last is let go (s)."""
    v = take.lines[line]
    k = len(ns)
    own = r.normal(0, late * 0.6)
    on = np.array([n[0] for n in ns]) + own + r.normal(0, late, k)
    end = ns[-1][0] + ns[-1][1] + own
    t0 = on[0] - (0.3 if words else 0.12)
    n = int((end + tail + ends - t0) / HOP)
    t = t0 + np.arange(n) * HOP
    ti = np.zeros(n)
    vo = np.zeros(n)
    amp = np.zeros(n)
    cons = np.zeros(n, bool)
    K = [(t0, v[0][0] - (on[0] - t0), False)]
    for i in range(k):
        a, b = v[i]
        a2 = a + min(0.02, (b - a) * 0.15)
        b2 = b - min(0.025, (b - a) * 0.15)
        nxt = on[i + 1] if i < k - 1 else end
        gap = (min(max(v[i + 1][0] - b, 0.02), 0.24) if i < k - 1 else 0) if words else 0.0
        o1 = max(nxt - gap, on[i] + 0.1)
        m = (t >= on[i]) & (t < o1)
        u = (t[m] - on[i]) / max(o1 - on[i], 1e-3)
        g = 0.42 * u + 0.58 * u**3 if words else 0.16 + 0.5 * u + 0.06 * np.sin(2 * np.pi * (u * 1.3 + r.random()))
        ti[m] = a2 + (b2 - a2) * np.clip(g, 0, 1)
        vo[m] = 1
        if words and i < k - 1:
            c = (t >= o1) & (t < nxt)
            ti[c] = b2 + (v[i + 1][0] + 0.02 - b2) * ((t[c] - o1) / max(nxt - o1, 1e-3))
            cons[c] = True
    pre = t < on[0]
    ti[pre] = np.maximum(v[0][0] - (on[0] - t[pre]), 0) if words else v[0][0] + 0.3 * (v[0][1] - v[0][0])
    cons[pre] = words
    post = t >= end
    if words:
        ti[post] = np.minimum(v[-1][1] - 0.02 + (t[post] - end), len(take.f0) * HOP - 0.01)
        cons[post] = True
    else:
        ti[post] = v[-1][0] + 0.7 * (v[-1][1] - v[-1][0])
    if not words:
        ti = ti + 0.012 * wander(n, 0.25, r)
    q = np.clip(ti / HOP, 0, len(take.f0) - 1.01)
    i0 = q.astype(int)
    w = (q - i0)[:, None]
    L = take.lsp[i0] * (1 - w) + take.lsp[i0 + 1] * w
    P = take.ap[i0] * (1 - w) + take.ap[i0 + 1] * w
    if not words:  # one vowel goes over into the next, and no syllable is louder than another
        L = ss.filtfilt(*ss.butter(1, 3.2, fs=1 / HOP), L, axis=0)
        P = ss.filtfilt(*ss.butter(1, 3.2, fs=1 / HOP), P, axis=0)
    fr = np.arange(BINS) * SR / NFFT
    if abs(throat - 1) > 1e-3:
        z = np.clip(np.arange(BINS) / throat, 0, BINS - 1.001)
        z0 = z.astype(int)
        zw = (z - z0)[None]
        L = L[:, z0] * (1 - zw) + L[:, z0 + 1] * zw
        P = P[:, z0] * (1 - zw) + P[:, z0 + 1] * zw
    hz = np.log2(np.array([x[2] for x in ns]) * TONE * octave)
    f = np.full(n, hz[0])
    for i in range(1, k):
        g = glide * np.exp(r.normal(0, 0.3))
        f += (hz[i] - hz[i - 1]) * (1 / (1 + np.exp(-(t - on[i] + 0.4 * g) / (g / 4.4))))
    f = f + (r.normal(0, cents * 0.6) + cents * wander(n, 0.5, r) + cents * 0.35 * wander(n, 0.07, r)) / 1200
    if warp is not None:
        f = f + warp(t) / 1200
    f0 = 2**f
    hk = np.clip(f0[:, None] * np.arange(1, 25)[None] / (SR / NFFT), 0, BINS - 1).astype(int)
    e = 0.5 * np.log(np.take_along_axis(np.exp(L), hk, 1).sum(1) * 1.0 + 1e-12)
    if words:
        src = (take.f0[i0] > 0) | (take.f0[i0 + 1] > 0)
        voiced = src & (np.exp(L[:, : int(1000 / (SR / NFFT))]).sum(1) > 0)
        ref = np.zeros(n)
        at = np.array([(min(on[i], t[-1])) for i in range(k)])
        cen = []
        for i in range(k):
            m = (t >= on[i] + 0.02) & (t < (on[i + 1] if i < k - 1 else end) - 0.05) & ~cons
            cen.append(np.median(e[m]) if m.any() else np.median(e))
        mid = np.array([on[i] + ns[i][1] * 0.4 for i in range(k)])
        ref = np.interp(t, mid, cen)
        flat = np.where(cons, ref, 0.75 * e + 0.25 * ref)
        flat = ss.filtfilt(*ss.butter(1, 8, fs=1 / HOP), flat)
        a = np.exp(-flat)
        a = np.where(cons, a * consonant, a)
        a = ss.filtfilt(*ss.butter(1, 18, fs=1 / HOP), a)
        f0 = np.where(voiced | (~cons), f0, 0.0)
    else:
        a = np.exp(-e)
    s = np.ones(n)
    for i in range(k):  # each note leans a little, and comes back
        m = (t >= on[i]) & (t < (on[i + 1] if i < k - 1 else end + tail))
        u = (t[m] - on[i]) / ns[i][1]
        s[m] = 10 ** ((-1.6 * (1 - np.exp(-u * 3 / soft / 2)) + 1.6 * np.sin(np.pi * np.clip(u, 0, 1)) ** 0.8 - 1.5 * np.clip(u - 0.75, 0, 1) * 2) / 20)
    s = ss.filtfilt(*ss.butter(1, 4, fs=1 / HOP), s) * 10 ** (0.8 * wander(n, 0.4, r) / 20)
    s *= np.clip((t - t0) / (0.06 if words else 0.12), 0, 1) ** 1.5 * np.clip((end + tail + ends - t) / (tail + ends), 0, 1) ** 1.5
    y = pw.synthesize(
        f0.astype(np.float64),
        np.exp(L).astype(np.float64).copy(order="C"),
        np.clip(np.maximum(P * air, rough * np.clip((np.arange(P.shape[1]) * SR / NFFT - 250) / 250, 0, 1)[None]), 1e-6, 1 - 1e-6).astype(np.float64).copy(order="C"),
        SR,
        HOP * 1000,
    )
    env = np.interp(np.arange(len(y)) / SR, np.arange(n) * HOP, a * s)
    return t0, y * env


def hold(take, line, syl, t0, f0, amp, r, throat=1.0, air=1.0, tilt=0.0, above=500.0, cents=5.0, calm=None):
    """One vowel of a take held for as long as `f0` and `amp` are (one value a frame): the throat wanders within the vowel. tilt: dB an octave taken off over `above` Hz (a hum)."""
    a, b = take.lines[line][syl]
    n = len(f0)
    m = (a + b) / 2
    w = (b - a) * 0.3
    ti = m + w * np.tanh(0.7 * wander(n, 1.2, r))
    q = np.clip(ti / HOP, 0, len(take.f0) - 1.01)
    i0 = q.astype(int)
    w = (q - i0)[:, None]
    L = take.lsp[i0] * (1 - w) + take.lsp[i0 + 1] * w
    P = take.ap[i0] * (1 - w) + take.ap[i0 + 1] * w
    bb = ss.butter(1, 1.5, fs=1 / HOP)
    L = ss.filtfilt(*bb, L, axis=0)
    P = ss.filtfilt(*bb, P, axis=0)
    if abs(throat - 1) > 1e-3:
        z = np.clip(np.arange(BINS) / throat, 0, BINS - 1.001)
        z0 = z.astype(int)
        zw = (z - z0)[None]
        L = L[:, z0] * (1 - zw) + L[:, z0 + 1] * zw
        P = P[:, z0] * (1 - zw) + P[:, z0 + 1] * zw
    if tilt:
        L = L - (tilt * np.maximum(np.log2(np.maximum(np.arange(BINS) * SR / NFFT, 1) / above), 0) / 10 * np.log(10))[None]
    un = (r.normal(0, cents * 0.6) + cents * wander(n, 0.6, r) + cents * 0.35 * wander(n, 0.08, r)) / 1200
    if calm is not None:
        un = un * calm
    f = f0 * 2**un
    hk = np.clip(f[:, None] * np.arange(1, 25)[None] / (SR / NFFT), 0, BINS - 1).astype(int)
    e = 0.5 * np.log(np.take_along_axis(np.exp(L), hk, 1).sum(1) + 1e-12)
    y = pw.synthesize(f.astype(np.float64), np.exp(L).astype(np.float64).copy(order="C"), np.clip(P * air, 1e-6, 1 - 1e-6).astype(np.float64).copy(order="C"), SR, HOP * 1000)
    return t0, y * np.interp(np.arange(len(y)) / SR, np.arange(n) * HOP, np.exp(-e) * amp * 10 ** (0.9 * wander(n, 0.7, r) / 20))


def swell(n, up, down):
    """in over `up` seconds, out over `down`, by sine"""
    t = np.arange(n) * HOP
    d = n * HOP
    return np.sin(np.pi / 2 * np.clip(t / up, 0, 1)) ** 2 * np.sin(np.pi / 2 * np.clip((d - t) / down, 0, 1)) ** 2


class Room:
    """A stereo stretch of time into which voices are laid, each in its place."""

    def __init__(s, seconds, t0=0.0):
        s.t0 = t0
        s.b = np.zeros((2, int(seconds * SR)))

    def put(s, t, y, pan=0.0, gain=1.0, dull=None, behind=0.0):
        """pan -1 (left) to 1: a little later, a little duller and softer on the far side. behind: how much duller."""
        if dull:
            y = ss.sosfilt(ss.butter(2, dull, fs=SR, output="sos"), y)
        if behind:
            y = y * (1 - behind) + behind * ss.sosfilt(ss.butter(1, 1800, fs=SR, output="sos"), y)
        a = (pan * 0.9 + 1) * np.pi / 4
        far = 1 if pan < 0 else 0
        lag = int(abs(pan) * 0.00042 * SR)
        sh = 0.55 * abs(pan)
        yf = y * (1 - sh) + sh * ss.sosfilt(ss.butter(1, 2600, fs=SR, output="sos"), y)
        for c in (0, 1):
            g = gain * (np.cos(a) if c == 0 else np.sin(a)) * 1.19
            z = yf if c == far else y
            i = int((t - s.t0) * SR) + (lag if c == far else 0)
            j = 0
            if i < 0:
                j = -i
                i = 0
            m = min(len(z) - j, s.b.shape[1] - i)
            if m > 0:
                s.b[c, i : i + m] += g * z[j : j + m]


def sky_tail(rt=12.0, attack=0.3, bright=2600.0, seed=5, like=0.35):
    """The answer of a sky: no first echo, only a long dark dense tail that comes slowly. Each ear its own, with something in common."""
    r = np.random.default_rng(seed)
    n = int((rt + 1.5) * SR)
    t = np.arange(n) / SR
    o = []
    c = r.standard_normal(n)
    for _ in (0, 1):
        w = like * c + np.sqrt(1 - like**2) * r.standard_normal(n)
        y = np.zeros(n)
        for lo, hi, k, g in ((45, 160, 0.8, 0.9), (160, 420, 1.0, 1.0), (420, 1000, 0.85, 0.9), (1000, 2200, 0.62, 0.6), (2200, 5200, 0.36, 0.32)):
            b = ss.sosfiltfilt(ss.butter(2, (lo, hi), "bp", fs=SR, output="sos"), w)
            y += g * b * np.exp(-6.9 * t / (rt * k))
        y *= 1 - np.exp(-((t / attack) ** 1.5))
        y = ss.sosfilt(ss.butter(1, bright, fs=SR, output="sos"), y)
        o.append(y / np.sqrt((y**2).sum()))
    return np.stack(o)


def through(b, ir):
    return np.stack([ss.fftconvolve(b[c], ir[c])[: b.shape[1]] for c in (0, 1)])
