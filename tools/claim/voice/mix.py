"""mix.py: the scene put together out of its layers: work/scene.npy (stereo, 0 to 75 s, 48 kHz), work/env.json (how loud the song, the muttering and the whole are, thirty times a second)"""

import sys, os, json

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from voice import *
from voice import _rng
from loud import *

N = 75 * SR
t = np.arange(N) / SR
P = A + "work/stems/"


def at(*k):
    return np.interp(t, [a for a, _ in k], [b for _, b in k])


def dbs(*k):
    return 10 ** (at(*k) / 20)


def stem(n, t0=6.0):
    o = np.zeros((2, N))
    x = np.load(P + n + ".npy")
    i = int(t0 * SR)
    m = min(x.shape[1], N - i)
    o[:, i : i + m] = x[:, :m]
    return o


def level(x, a, b):
    i, j = int(a * SR), int(b * SR)
    return x / np.sqrt((x[:, i:j] ** 2).mean() + 1e-20) * 0.1


def rms(x):
    return np.sqrt((x**2).mean())


far = sky_tail(12.5, 0.32, 2300, 5)
near = sky_tail(8.0, 0.16, 3000, 9)
# each layer at one level, then led by hand (dB)
L = {}
song = {}
for n, g in (("hi", (-6, -5, -8, -9.5, -9)), ("mid", (-9, -3, -1, 0, 0)), ("low", (None, None, -5, -2.5, -2))):
    for l in range(5):
        if g[l] is None:
            continue
        a = [18, 25.95, 34, 41.3, 48.9][l]
        x = level(stem(f"{n}{l}"), a + 0.5, min(a + 7, 53.9)) * db(g[l])
        if n == "mid" and l == 0:
            x *= dbs((18, -16), (20, -9), (22.5, -2), (26, 0))
        song[n, l] = x
S12 = sum(x for (n, l), x in song.items() if l < 2)
S34 = sum(x for (n, l), x in song.items() if 2 <= l < 4)
S5 = 1.35 * sum(x for (n, l), x in song.items() if l == 4)
hum = level(stem("hum"), 20, 40) * dbs((14, 8), (17.3, 7), (20.5, -15), (34, -14), (42, -13), (47, -14), (54, -11))
halo = level(stem("halo"), 36, 48) * dbs((18, -10), (26, -9), (34, -7), (42, -6), (48, -8), (54, -8))
stars = level(stem("stars"), 10, 14) * dbs((6, 0), (13.9, 0), (15.5, -7), (18, -9), (22, -14))
ans = level(stem("answer"), 20, 40) * dbs((18, -20), (34, -20), (42, -19), (54, -17))
slide = level(stem("slide"), 49, 54) * dbs((42, -9), (46, -5), (50, -1), (54, 1.5))
eleven = level(stem("eleven"), 46, 54) * dbs((41.5, -4), (44, 0), (48, -3), (54, -3))
tone = level(stem("tone"), 50, 54) * dbs((42, -2), (50, -1), (54, 2))
turn = level(stem("turn"), 48, 54) * dbs((42, -7), (50, -5), (54, -3))
mut = level(stem("mutter"), 45, 54) * dbs((43, 0), (47, 2), (54, 5))
heart = stem("heart") * dbs((43, -4), (47, 2), (54, 3)) if os.path.exists(P + "heart.npy") else 0


def space(x, dry, wet, ir):
    return x * dry + through(x, ir) * wet


lo = ss.butter(1, 3600, fs=SR, output="sos")
SONG = space(ss.sosfilt(lo, S12), 0.45, 0.95, far) + space(S34, 0.8, 0.62, far) + space(S5, 1.0, 0.34, near) + space(halo, 0.5, 0.8, far)
SONG = ss.sosfilt(ss.butter(3, 88, "hp", fs=SR, output="sos"), SONG)
SKY = space(stars, 0.55, 0.9, far) + space(ans, 0.5, 0.9, far)
HUM = space(hum, 0.3, 1.0, far)
STIR = space(slide, 0.85, 0.45, near) + space(eleven, 0.85, 0.45, near)
MUT = space(mut, 1.0, 0.28, near)
UNDER = tone + turn + heart
first = SONG + SKY + HUM + STIR + MUT + UNDER
# as loud as it is to be, by a slow hand
WANT = [(6.5, -54), (8, -50), (11, -45), (13.3, -41.8), (14.4, -37.8), (16.5, -36.8), (18.2, -33.5), (20, -31.5), (26, -30), (34, -26), (42, -20), (48, -16.8), (52.4, -14.2), (54, -14)]
g = np.ones(N)
tk = None
for _ in range(3):
    tk, now = lufs(first * g, 3.0)
    want = np.interp(tk, [a for a, _ in WANT], [b for _, b in WANT])
    d = np.where((tk > 6.6) & (tk < 54), np.clip(want - now, -40, 40), np.nan)
    ok = ~np.isnan(d)
    d = np.interp(tk, tk[ok], d[ok])
    d = ss.filtfilt(*ss.butter(1, 0.16, fs=20), d)
    g *= 10 ** (np.interp(t, tk, d) / 20)
gate = np.clip((STOPS - t) / 0.004, 0, 1)
gate = np.sin(np.pi / 2 * gate) ** 2
whole = first * g * gate
c = int(STOPS * SR)
whole[:, c:] = 0
whole[:, : int(6.5 * SR)] = 0
e0 = int(6.5 * SR)
whole[:, e0 : e0 + 2400] *= np.linspace(0, 1, 2400)
p = np.abs(whole).max()
print("peak before the ceiling", 20 * np.log10(p))
T = 0.80
whole = np.where(np.abs(whole) > T * 0.8, np.sign(whole) * (T * 0.8 + T * 0.2 * np.tanh((np.abs(whole) - T * 0.8) / (T * 0.2))), whole)  # (a soft ceiling, touched by a few crests at most)
out = whole.copy()
if os.path.exists(A + "work/after.npy"):
    out = out + np.load(A + "work/after.npy")
np.save(A + "work/scene.npy", out.astype(np.float32))
import soundfile as sf

sf.write(A + "work/scene.wav", out.T, SR, subtype="FLOAT")


def env(x):
    m = (x * g * gate).mean(0)
    e = np.sqrt(ss.sosfiltfilt(ss.butter(1, 6, fs=SR, output="sos"), m**2).clip(0))
    return e[:: SR // 30]


np.savez(A + "work/env.npz", song=env(SONG + SKY + HUM), mutter=env(MUT), under=env(UNDER), stir=env(STIR), heart=env(heart))
ts, l3 = lufs(out, 3.0)
tm, l4 = lufs(out, 0.4)
for s in (8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 34, 38, 42, 46, 50, 52.5):
    print(s, round(float(np.interp(s, ts, l3)), 1), end=" | ")
print("\nmomentary", [(s, round(float(np.interp(s, tm, l4)), 1)) for s in (53.7, 59.3, 59.8, 60.5, 61.5, 62.5, 64, 66, 68, 71)])
print("true peak", peak(out).round(2), "dB")
q = lambda x: 10 * np.log10((x**2).mean() + 1e-20)
for a, b in ((7, 14), (18, 26), (34, 42), (44, 54), (59.6, 64)):
    i, j = int(a * SR), int(b * SR)
    y = out[:, i:j]
    print(a, b, "mono loses", round(q(y) - q(y.mean(0)), 2), "dB", "stereo width r=", np.corrcoef(y[0], y[1])[0, 1].round(2))
print("each layer, LUFS, by stretches")
hp = ss.butter(4, 120, "hp", fs=SR, output="sos")
LAY = dict(
    hi12=sum(x for (n, l), x in song.items() if l < 2 and n == "hi"),
    mid12=sum(x for (n, l), x in song.items() if l < 2 and n == "mid"),
    S12=space(ss.sosfilt(lo, S12), 0.45, 0.95, far),
    S34=space(S34, 0.8, 0.62, far),
    S5=space(S5, 1.0, 0.34, near),
    halo=space(halo, 0.5, 0.8, far),
    hum=HUM,
    sky=SKY,
    slide=space(slide, 0.85, 0.45, near),
    eleven=space(eleven, 0.85, 0.45, near),
    mutter=MUT,
    mutter120=ss.sosfilt(hp, MUT),
    tone=tone,
    turn=turn,
    heart=heart,
)
SEG = ((14, 17.5), (19, 25), (27, 33), (35, 41), (42, 45), (45.5, 48.5), (49, 51.5), (51.5, 54))
print(" " * 10, *[f"{a:>5}" for a, _ in SEG])
for n, x in LAY.items():
    y = x * g * gate
    print(f"{n:10}", *[f"{lufs(y[:,int(a*SR):int(b*SR)],.4)[1].max() if 0 else 10*np.log10(np.mean(10**(lufs(y[:,int(a*SR):int(b*SR)],.4)[1]/10))+1e-9):5.0f}" for a, b in SEG], flush=True)

k = slice(int(45 * SR), int(54 * SR))
y = (MUT + tone) * g * gate
z = MUT * g * gate
q2 = lambda x: 10 * np.log10((x[:, k] ** 2).mean())
print("the muttering over 120 Hz alone is weaker by", round(q2(z) - q2(ss.sosfilt(hp, z)), 1), "dB; with the tone under it by", round(q2(y) - q2(ss.sosfilt(hp, y)), 1))
