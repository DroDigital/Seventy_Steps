"""breaths.py: his breath, held as the first star sings and let go when the last has gone out; and the one cricket that begins again.
The breaths are noise shaped by the narrator's own mouth (the spectral envelope of breaths he was recorded taking), so that they can last as long as the scene asks; the cricket is one animal
cut out of the night recording the game plays (public/audio/amb/crickets.mp3, CC0)."""

import subprocess, sys, os, numpy as np
from scipy.signal import butter, sosfiltfilt

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import game
from game import REPO, TAKES

RAW = TAKES + "raw/his-"
SR = 44100
rng = np.random.default_rng(7)


def load(p, ch=1):
    o = subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", p, "-ac", str(ch), "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
    x = np.frombuffer(o, dtype=np.float32).astype(np.float64)
    return x if ch == 1 else x.reshape(-1, ch)


db = lambda d: 10 ** (d / 20)
W, H = 1024, 128
WIN = np.hanning(W + 1)[:W]
F = np.fft.rfftfreq(W, 1 / SR)
ERB = lambda f: 21.4 * np.log10(1 + 0.00437 * f)


def mouth(path, a, b, n=46):
    """what a mouth makes of its breath: power over pitch (ERB bands) and time, smoothed, each moment brought to the same level"""
    x = load(path)[int(a * SR) : int(b * SR)]
    fr = np.lib.stride_tricks.sliding_window_view(x, W)[::H] * WIN
    P = np.abs(np.fft.rfft(fr, axis=1)) ** 2
    c = np.linspace(ERB(70), ERB(13500), n)
    K = np.exp(-0.5 * ((ERB(F)[:, None] - c[None]) / 0.62) ** 2)
    K /= K.sum(0)
    B = P @ K
    lv = B.sum(1)
    k = np.hanning(15)
    k /= k.sum()
    B = np.stack([np.convolve(np.pad(B[:, i], 7, "edge"), k, "valid") for i in range(n)], 1)
    return c, np.log(B / B.sum(1, keepdims=True) + 1e-9), lv


def breath(src, secs, level, env, way=lambda u: u, lift=lambda u: 0.0, tilt=lambda u: 0.0):
    """secs of breath: way(u) where in the source's course it is, env(u) how strong, lift(u) how far its formants are moved (share), tilt(u) dB an octave over 1 kHz"""
    c, B, _ = src
    n = int(secs * SR / H) + 1
    y = np.zeros(n * H + W)
    z = rng.standard_normal(n * H + W)
    for i in range(n):
        u = i / (n - 1)
        p = np.clip(way(u), 0, 1) * (len(B) - 1)
        j = int(p)
        q = p - j
        e = B[j] * (1 - q) + B[min(j + 1, len(B) - 1)] * q
        E = np.interp(ERB(F / (1 + lift(u))), c, e, left=-30, right=-30) + tilt(u) * np.log(10) / 10 * np.log2(np.maximum(F, 60) / 1000)
        M = np.exp(E / 2)
        M /= np.sqrt((M**2).mean())
        fr = np.fft.irfft(np.fft.rfft(z[i * H : i * H + W] * WIN) * M) * WIN
        y[i * H : i * H + W] += fr * env(u)
    y /= np.sqrt(np.mean(np.sort(np.convolve(y**2, np.ones(4410) / 4410, "same"))[-int(len(y) * 0.25) :]))
    return y * db(level)


sm = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))


def lay(total, parts):
    y = np.zeros(int(total * SR) + W)
    for at, x in parts:
        i = int(at * SR)
        k = min(len(x), len(y) - i)
        y[i : i + k] += x[:k]
    return y[: int(total * SR)]


hp = butter(2, 90, "hp", fs=SR, output="sos")
soft = mouth(RAW + "in-2.mp3", 1.60, 2.40)
shut = mouth(RAW + "in-3.mp3", 1.76, 2.18)
wide = mouth(RAW + "out-1.mp3", 2.27, 3.05)
far = mouth(RAW + "out-3.mp3", 2.36, 2.96)
# held: out, slowly, with the head going back; a while of nothing; in, slowly, through a mouth that stays open, and not out again
out = breath(soft, 2.0, -41, lambda u: sm(u / 0.16) * (1 - sm((u - 0.28) / 0.72)) ** 1.25, way=lambda u: 0.1 + 0.9 * u)
into = breath(
    shut,
    2.05,
    -38,
    lambda u: (0.10 + 0.90 * sm(u / 0.86) ** 1.15) * sm(u / 0.10) * (1 - sm((u - 0.955) / 0.045)),
    way=lambda u: 0.15 + 0.5 * u,
    lift=lambda u: 0.10 + 0.08 * u,
    tilt=lambda u: 1.0 + 1.9 * u,
)
held = sosfiltfilt(hp, lay(6.1, [(0.10, out), (3.98, into)]))


# let go: all of it at once and shaking, one short breath in, and out again more quietly
def shake(u, f=6.7, d=0.58, last=1.75):
    t = u * last
    return 1 - d * (1 - 0.4 * u) * (0.5 - 0.5 * np.cos(2 * np.pi * (f * t - 0.75 * t * t) + 1.05 * np.sin(2 * np.pi * 1.7 * t + 0.6) + 0.5 * np.sin(2 * np.pi * 3.1 * t)))


go = breath(wide, 1.75, -34.5, lambda u: sm(u / 0.07) * (1 - sm((u - 0.18) / 0.82)) ** 1.05 * shake(u), way=lambda u: 0.06 + 0.94 * u)
gasp = breath(
    shut, 0.66, -37.5, lambda u: (0.2 + 0.8 * sm(u / 0.7)) * sm(u / 0.12) * (1 - sm((u - 0.9) / 0.1)), way=lambda u: 0.2 + 0.5 * u, lift=lambda u: 0.14 + 0.05 * u, tilt=lambda u: 1.6 + 1.4 * u
)
again = breath(far, 1.9, -40, lambda u: sm(u / 0.15) * (1 - sm((u - 0.26) / 0.74)) ** 1.2 * shake(u, 6.1, 0.28), way=lambda u: 0.08 + 0.9 * u)
let = sosfiltfilt(hp, lay(5.0, [(0.02, go), (2.06, gasp), (2.95, again)]))
# the cricket: each chirp by itself, nothing between them
x = load(REPO + "public/audio/amb/crickets.mp3")
bp = butter(4, [4350, 6100], "bp", fs=SR, output="sos")
y = sosfiltfilt(bp, x)
A = [(0.98, 1.12), (2.47, 2.60), (3.33, 3.46), (4.52, 4.66), (5.80, 5.95), (6.60, 6.75), (8.70, 8.83), (10.02, 10.15), (10.73, 10.88), (12.03, 12.15), (13.28, 13.43), (14.57, 14.72)]
B = [(0.70, 0.85), (2.24, 2.37), (4.27, 4.38), (5.60, 5.70), (11.72, 11.85), (13.05, 13.18), (14.30, 14.43)]


def chirp(a, b):
    i, j = int((a - 0.028) * SR), int((b + 0.034) * SR)
    c = y[i:j].copy()
    r = int(0.018 * SR)
    c[:r] *= sm(np.linspace(0, 1, r))
    c[-r:] *= sm(np.linspace(1, 0, r))
    return c / np.sqrt((c**2).mean())


secs = 9.2
st = np.zeros((int(secs * SR) + SR, 2))
gains = []


def put(c, at, level, pan):
    i = int(at * SR)
    g = db(level)
    a = (pan + 1) * np.pi / 4
    d = int(round(abs(pan) * 0.00042 * SR))
    L = np.pad(c, (d if pan > 0 else 0, d if pan <= 0 else 0))
    R = np.pad(c, (d if pan <= 0 else 0, d if pan > 0 else 0))
    st[i : i + len(L), 0] += L * g * np.cos(a) * 1.414
    st[i : i + len(R), 1] += R * g * np.sin(a) * 1.414


at = [0.05, 1.62, 2.72, 3.60, 4.38, 5.12, 5.84, 6.55, 7.25, 7.95]
for k, t in enumerate(at):
    put(chirp(*A[(3 * k + 4) % len(A)]), t, -37 + min(k, 3) * 0.6 - (1.6 if k > 6 else 0) - (2.0 if k > 7 else 0), -0.34)
for k, t in enumerate([4.02, 5.47, 6.24, 6.98, 7.66, 8.33]):
    put(chirp(*B[(2 * k + 1) % len(B)]), t, -43 + min(k, 3) * 0.9, 0.46)
one = st[: int(secs * SR)]
# all of them, close about him: the night's own chorus without the wash under it, from two places of the recording, and five near by, each at its own pace (whole numbers of chirps to the round)
LOOP = 26.0
n = int(LOOP * SR)
v = int(2 * SR)
ch = sosfiltfilt(butter(4, [2700, 8200], "bp", fs=SR, output="sos"), x)
f = np.sin(np.pi / 2 * np.linspace(0, 1, v))


def turn(a):
    w = np.concatenate([ch[int(0.1 * SR) : -int(0.1 * SR)]] * 3)[int(a * SR) : int(a * SR) + n + v].copy()
    y = w[:n].copy()
    y[:v] = w[:v] * f + w[n : n + v] * f[::-1]
    return y


bed = np.stack([turn(0.4), turn(13.7)], 1)
bed *= db(-37) / np.sqrt((bed**2).mean())
near = bed.copy()


def pitched(c, k):
    return np.interp(np.arange(0, len(c) - 1, k), np.arange(len(c)), c)


for src, kk, count, pan, level, pitch in [(A, 1, 35, -0.34, -35.5, 1.0), (B, 2, 32, 0.46, -37, 1.0), (A, 5, 39, -0.86, -40, 0.935), (B, 3, 29, 0.9, -41, 1.055), (A, 7, 43, 0.08, -44, 1.03)]:
    for i in range(count):
        c = pitched(chirp(*src[(kk * i + i // 3) % len(src)]), pitch * (1 + 0.004 * rng.standard_normal()))
        at = (i + 0.06 * rng.standard_normal() + 0.11 * kk) * LOOP / count
        if rng.random() < 0.045:
            continue
        a = (pan + 1) * np.pi / 4
        g = db(level + 0.9 * rng.standard_normal())
        j = (int(at * SR) + np.arange(len(c))) % n
        d = int(round(abs(pan) * 0.00042 * SR))
        near[(j + (d if pan > 0 else 0)) % n, 0] += c * g * np.cos(a) * 1.414
        near[(j + (d if pan <= 0 else 0)) % n, 1] += c * g * np.sin(a) * 1.414
near *= db(-33) / np.sqrt((near**2).mean())
game.into("breath", held[None], "96k", SR)
game.into("lets_go", let[None], "96k", SR)
game.into("cricket", one.T, "112k", SR)
game.into("near", near.T, "112k", SR)
