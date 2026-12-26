"""The mixing desk of the films' sound (2026-12-26; used by mix.py, intro.py and endings.py): what a recording is cut, cleaned, tuned and coloured with, the rooms it is heard in,
the few sounds that are made rather than recorded, and the desk itself, on which each is laid at a second of its scene, at a level, to a side, and into a room.

A sound is an array [channels, samples] at 48 kHz, 1.0 being full scale; levels are decibels; times seconds.
"""
import hashlib
import subprocess
from fractions import Fraction

import numpy as np
from scipy.signal import butter, fftconvolve, istft, lfilter, resample_poly, sosfiltfilt, stft

SR = 48000


def gain(db):
    return 10.0 ** (np.asarray(db, dtype=float) / 20)


def seeded(*what):
    """Chance that is the same at every mixing."""
    return np.random.default_rng(int(hashlib.sha256(repr(what).encode()).hexdigest()[:12], 16))


def read(path, a=0.0, b=None):
    cmd = ['ffmpeg', '-v', 'error', '-ss', str(a)] + (['-t', str(b - a)] if b is not None else []) + ['-i', str(path), '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-']
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).reshape(-1, 2).T.astype(np.float64)
    if x.shape[1] == 0:
        raise SystemExit(f'{path}: nothing between {a} and {b}')
    return x


def secs(x):
    return x.shape[1] / SR


def mono(x):
    return x.mean(0, keepdims=True)


# --- colour ------------------------------------------------------------------------------------------------------------------------------------------------------------------

def _pass(x, hz, kind, order):
    return sosfiltfilt(butter(order, np.clip(hz, 10, SR / 2 - 100), kind, fs=SR, output='sos'), x, axis=1)


def hp(x, hz, order=2):
    return _pass(x, hz, 'highpass', order)


def lp(x, hz, order=2):
    return _pass(x, hz, 'lowpass', order)


def bell(x, hz, db, q=1.0):
    """Lifts or lowers what lies about `hz`."""
    a, w = 10 ** (db / 40), 2 * np.pi * hz / SR
    al = np.sin(w) / (2 * q)
    return lfilter(np.array([1 + al * a, -2 * np.cos(w), 1 - al * a]) / (1 + al / a), np.array([1 + al / a, -2 * np.cos(w), 1 - al / a]) / (1 + al / a), x, axis=1)


def _bins(x, n=2048):
    f, t, z = stft(x, SR, nperseg=n, noverlap=n * 3 // 4)
    return f, t, z


def _back(z, like, n=2048):
    _, y = istft(z, SR, nperseg=n, noverlap=n * 3 // 4)
    out = np.zeros_like(like)
    m = min(out.shape[1], y.shape[1])
    out[:, :m] = y[:, :m]
    return out


def curve(points, t):
    """What `points` [(second, value), ...] come to at the seconds `t`, eased from each to the next."""
    p = np.array(points, dtype=float)
    i = np.clip(np.searchsorted(p[:, 0], t, side='right') - 1, 0, len(p) - 2) if len(p) > 1 else None
    if i is None:
        return np.full_like(np.asarray(t, dtype=float), p[0, 1])
    k = np.clip((t - p[i, 0]) / np.maximum(p[i + 1, 0] - p[i, 0], 1e-9), 0, 1)
    return p[i, 1] + (p[i + 1, 1] - p[i, 1]) * k * k * (3 - 2 * k)


def closing(x, points, slope=2):
    """A low-pass that moves: `points` [(second, hertz), ...]."""
    f, t, z = _bins(x)
    hz = np.exp(curve([(s, np.log(v)) for s, v in points], t))
    return _back(z / np.sqrt(1 + (f[None, :, None] / hz[None, None, :]) ** (2 * slope)), x)


def clean(x, quiet, over=1.6, floor=0.06):
    """Takes out the hiss and hum that lie under a recording, learnt from its `quiet` seconds [from, to]."""
    f, t, z = _bins(x)
    still = np.abs(z[:, :, (t >= quiet[0]) & (t <= quiet[1])])
    under = np.sqrt((still ** 2).mean(-1, keepdims=True)) * over
    m = np.abs(z)
    g = np.clip((m - under) / np.maximum(m, 1e-12), floor, 1)
    g = 0.25 * np.roll(g, 1, -1) + 0.5 * g + 0.25 * np.roll(g, -1, -1)
    return _back(z * g, x)


# --- time --------------------------------------------------------------------------------------------------------------------------------------------------------------------

def fade(x, a=0.01, b=0.05):
    """In over `a` seconds and out over `b`."""
    x = x.copy()
    for n, side in ((int(a * SR), 0), (int(b * SR), 1)):
        n = min(n, x.shape[1])
        if n > 1:
            r = np.sin(np.linspace(0, np.pi / 2, n)) ** 2
            if side == 0:
                x[:, :n] *= r
            else:
                x[:, -n:] *= r[::-1]
    return x


def cut(x, a, b, i=0.008, o=0.03):
    return fade(x[:, int(a * SR):int(b * SR)], i, o)


def speed(x, semitones):
    """As a tape run faster or slower: lower is longer."""
    r = Fraction(2 ** (-semitones / 12)).limit_denominator(160)
    return resample_poly(x, r.numerator, r.denominator, axis=1)


def loop(x, length, cross=1.5):
    """`x` woven into itself till it lasts `length` seconds."""
    need, c = int(length * SR), int(min(cross, secs(x) / 3) * SR)
    up = np.sin(np.linspace(0, np.pi / 2, c))
    out = x
    while out.shape[1] < need:
        joined = np.concatenate([out[:, :-c], out[:, -c:] * up[::-1] + x[:, :c] * up, x[:, c:]], 1)
        out = joined
    return out[:, :need]


def drawn_out(x, k, grain=0.3, seed=0):
    """`x` made `k` times as long and nothing left of its beats: its chords as a cloud (each grain's phases are thrown)."""
    rng, n = seeded('drawn', seed, k), int(grain * SR) // 2 * 2
    w = (1 - np.linspace(-1, 1, n) ** 2) ** 1.25
    hop, out = n // 2, np.zeros((x.shape[0], int(x.shape[1] * k) + n))
    for o in range(0, out.shape[1] - n, hop):
        s = int(o / k)
        g = x[:, s:s + n]
        if g.shape[1] < n:
            break
        z = np.fft.rfft(g * w)
        z = np.abs(z) * np.exp(2j * np.pi * rng.random((1, z.shape[1])) + 1j * rng.normal(0, 0.35, z.shape))
        out[:, o:o + n] += np.fft.irfft(z, n) * w
    return out


def ride(x, points):
    """Its level moved by hand: `points` [(second of the clip, decibels), ...]."""
    return x * gain(curve(points, np.arange(x.shape[1]) / SR))


def level(x, db):
    """Brought to a level: what its louder half comes to, root mean square, by twentieths of a second."""
    n = SR // 20
    m = x[:, :x.shape[1] // n * n]
    if m.shape[1] == 0:
        m, n = x, x.shape[1]
    e = np.sort(np.sqrt((m.reshape(x.shape[0], -1, n) ** 2).mean((0, 2))))
    return x * gain(db) / max(1e-9, np.sqrt((e[len(e) // 2:] ** 2).mean()))


def peak(x, db):
    return x * gain(db) / max(1e-9, np.abs(x).max())


def wide(x, much=1.0, seed=0):
    """One ear's recording spread before both: each ear its own faint smear of it."""
    rng, n = seeded('wide', seed), int(0.018 * SR)
    irs = rng.normal(0, 1, (2, n)) * np.exp(-np.linspace(0, 5, n))
    irs /= np.sqrt((irs ** 2).sum(1, keepdims=True))
    m = mono(x)[0]
    smear = np.stack([fftconvolve(m, ir)[:len(m)] for ir in irs])
    return m * (1 - 0.35 * much) + smear * 0.75 * much


# --- made, not recorded -----------------------------------------------------------------------------------------------------------------------------------------------------

def noise(length, seed=0, ears=2):
    return seeded('noise', seed).normal(0, 0.25, (ears, int(length * SR)))


def rush(length, points, breadth=0.7, seed=0):
    """Air going by: noise about a pitch that moves, `points` [(second, hertz), ...], `breadth` octaves broad."""
    f, t, z = _bins(noise(length, seed))
    c = curve([(s, np.log2(v)) for s, v in points], t)
    oct = np.log2(np.maximum(f, 20))[None, :, None] - c[None, None, :]
    return _back(z * np.exp(-0.5 * (oct / breadth) ** 2), np.zeros((2, int(length * SR))))


def deep(length, points, grit=0.0):
    """A tone felt more than heard: `points` [(second, hertz), ...]; with `grit`, a little of the harmonics that small speakers need to tell of it."""
    t = np.arange(int(length * SR)) / SR
    x = np.sin(2 * np.pi * np.cumsum(np.exp(curve([(s, np.log(v)) for s, v in points], t))) / SR)
    if grit:
        x = (np.tanh(x * (1 + 5 * grit)) + 0.35 * grit * np.tanh(3 * x) ** 2) / (1 + 0.6 * grit)
    return np.stack([x, x])


def bowl(hz, length, seed=0, bright=1.0, ring=3.2):
    """A great bowl of bronze touched once: its parts beat, each a little apart from its twin."""
    rng, t = seeded('bowl', seed, hz), np.arange(int(length * SR)) / SR
    out = np.zeros((2, len(t)))
    for k, (ratio, a) in enumerate(((1, 1), (2.71, 0.5), (5.15, 0.24), (8.3, 0.1), (12.1, 0.045))):
        for ear in range(2):
            f, beat = hz * ratio * (1 + 0.0004 * rng.normal()), 0.35 + 0.5 * rng.random() + 0.25 * k
            fall = np.exp(-t / (ring / (1 + 0.55 * k)))
            out[ear] += a * (bright ** k) * fall * (np.sin(2 * np.pi * f * t + rng.random()) + 0.7 * np.sin(2 * np.pi * (f + beat) * t + rng.random()))
    return out * (1 - np.exp(-t / 0.004)) * 0.35


def choir(notes, length, seed=0, vowel=((520, 90, 1), (1000, 110, 0.42), (2500, 160, 0.12)), voices=5):
    """Many throats on `notes` (hertz), none quite together: a glottal buzz through the mouths' resonances."""
    rng, t = seeded('choir', seed), np.arange(int(length * SR)) / SR
    out = np.zeros((2, len(t)))
    slow = lambda rate, n: np.interp(t, np.arange(0, length + 2 / rate, 1 / rate), rng.normal(0, 1, len(np.arange(0, length + 2 / rate, 1 / rate)))) * n
    for hz in notes:
        for _ in range(voices):
            f = hz * 2 ** ((rng.normal(0, 7) + slow(1.7, 4) + 9 * np.sin(2 * np.pi * (4.6 + rng.random()) * t + rng.random() * 6) * np.clip(t / 2, 0, 1)) / 1200)
            ph = np.cumsum(f) / SR + rng.random()
            buzz = sum(np.sin(2 * np.pi * h * ph) / h ** 1.15 for h in range(1, max(2, int(min(24, 5200 / hz)))))
            side = 0.5 + 0.42 * rng.uniform(-1, 1)
            out += np.stack([buzz * np.sqrt(1 - side), buzz * np.sqrt(side)]) * (1 + 0.22 * slow(0.9, 1)) / hz ** 0.25
    air = noise(length, ('air', seed)) * 0.5
    z = np.fft.rfft(out + air * 0.12)
    fr = np.fft.rfftfreq(out.shape[1], 1 / SR)
    form = sum(a * np.exp(-0.5 * ((fr - c) / (w * 1.6)) ** 2) for c, w, a in vowel) + 0.05 * np.exp(-fr / 900)
    return peak(np.fft.irfft(z * form, out.shape[1]), -3)


# --- rooms ------------------------------------------------------------------------------------------------------------------------------------------------------------------

ROOMS = {  # seconds to a thousandth, by low, middle and high; before it answers; how dense its first answers are; hertz it is dulled at
    'carriage': (0.32, 0.26, 0.16, 0.002, 30, 5200),
    'tunnel': (1.5, 1.1, 0.5, 0.004, 60, 3600),
    'study': (0.6, 0.5, 0.35, 0.006, 24, 6000),
    'ward': (1.9, 1.7, 0.9, 0.018, 26, 5000),
    'hall': (3.0, 2.6, 1.2, 0.028, 22, 4600),
    'theatre': (1.5, 1.3, 0.8, 0.016, 26, 5600),
    'valley': (4.5, 3.6, 1.0, 0.12, 5, 2200),
    'well': (8.0, 6.4, 2.0, 0.045, 16, 2800),
    'void': (13.0, 11.0, 4.2, 0.06, 12, 5200),
}


def answer(name):
    """What a room gives back of one clap."""
    low, mid, high, before, dense, dull = ROOMS[name]
    rng, n = seeded('room', name), int((max(low, mid) * 1.05 + before) * SR)
    t = np.arange(n) / SR
    body = np.zeros((2, n))
    hiss = rng.normal(0, 1, (2, n))
    for lo, hi, rt in ((30, 260, low), (260, 2400, mid), (2400, 15000, high)):
        sos = butter(2, [lo, min(hi, SR / 2 - 200)], 'bandpass', fs=SR, output='sos')
        body += sosfiltfilt(sos, hiss, axis=1) * 10 ** (-3 * t / rt)
    grows = np.clip(t / (0.012 + 0.02 * mid / 3), 0, 1)
    body *= grows
    for _ in range(dense):
        at = int(rng.uniform(0.003, 0.02 + 0.035 * min(mid, 4)) * SR)
        body[rng.integers(2), at] += rng.choice([-1, 1]) * rng.uniform(4, 11) * 10 ** (-3 * at / SR / mid)
    body = lp(body, dull, 1)
    body = np.concatenate([np.zeros((2, int(before * SR))), body], 1)[:, :n]
    return body / np.sqrt((body ** 2).sum(1).mean())


_answers = {}


def heard_in(x, name):
    """All of `x` as the room gives it back, and its tail."""
    ir = _answers.setdefault(name, answer(name))
    x = np.repeat(x, 2, 0) if x.shape[0] == 1 else x
    return np.stack([fftconvolve(x[e], ir[e]) for e in range(2)])


def drawn_in(x, name, length):
    """A sound's echo run backwards, so that it swells for `length` seconds to the moment the sound would come."""
    y = heard_in(x, name)[:, :int(length * SR)]
    return fade(y, 0.0, length * 0.6)[:, ::-1]


# --- the desk ---------------------------------------------------------------------------------------------------------------------------------------------------------------

LEVEL = 3.0 # dB: how loud a scene lies under the narrator's voice (filmPlayer.ts NARRATED) and with the title's theme


class Desk:
    def __init__(self, length, tail):
        """A scene `length` seconds long, whose last sounds go on `tail` seconds into what follows."""
        self.length, self.tail, self.n = length, tail, int((length + tail) * SR)
        self.bus = {name: np.zeros((2, self.n)) for name in ('bed', 'front')}
        self.sends = {}
        self.voice = None

    def _add(self, to, x, at):
        i = int(round(at * SR))
        a, b = max(0, i), min(self.n, i + x.shape[1])
        if b > a:
            to[:, a:b] += x[:, a - i:b - i]

    def lay(self, x, at, db=0.0, pan=0.0, room=None, wet=-12.0, bus='front', dry=0.0):
        """`x` at a second of the scene: `db` up or down, `pan` −1 (left) to 1, `wet` decibels of it into `room`, `dry` of it by itself (None: only the room's answer)."""
        x = x * gain(db)
        side = (pan + 1) * np.pi / 4
        x = np.stack([x[0] * np.cos(side), x[0] * np.sin(side)]) * np.sqrt(2) * 0.8 if x.shape[0] == 1 else x * np.array([[min(1, 1 - pan)], [min(1, 1 + pan)]])
        if dry is not None:
            self._add(self.bus[bus], x * gain(dry), at)
        if room:
            self._add(self.sends.setdefault((room, bus), np.zeros((2, self.n))), x * gain(wet), at)

    def cut(self, at, over=0.06, left=-60.0):
        """The picture is cut at `at`: all that was laid until now, and the rooms it was heard in, is gone within `over` seconds, down to `left` decibels."""
        self._answered()
        g = gain(curve([(at - over / 2, 0.0), (at + over / 2, left)], np.arange(self.n) / SR))
        for bus in self.bus:
            self.bus[bus] = self.bus[bus] * g

    def _answered(self):
        for (room, bus), x in self.sends.items():
            self.bus[bus] += heard_in(x, room)[:, :self.n]
        self.sends = {}

    def spoken(self, x, at):
        """The narrator, who is not in the mix but whom it gives way to."""
        self.voice = np.zeros(self.n)
        a, m = int(at * SR), mono(x)[0]
        m = m[:self.n - a]
        self.voice[a:a + len(m)] = m

    def done(self):
        """The whole scene: the rooms' answers, the beds giving way under the voice, and no peak past what is safe."""
        self._answered()
        bed, front = self.bus['bed'], self.bus['front']
        if self.voice is not None:
            e = np.sqrt(np.maximum(lp((self.voice ** 2)[None], 4, 1)[0], 0))
            said = np.clip(e / 0.05, 0, 1)
            said = np.maximum.reduce([np.roll(said, int(s * SR)) for s in (-0.12, 0, 0.12, 0.25)])
            said = np.clip(lp(said[None], 3, 1)[0], 0, 1)
            for x, most in ((bed, 7.0), (front, 4.0)):
                mid = sosfiltfilt(butter(1, [260, 4200], 'bandpass', fs=SR, output='sos'), x, axis=1)
                x -= mid * (1 - gain(-most * said))
        out = hp(bed + front, 24) * gain(LEVEL)
        out = fade(out, 0.0, min(self.tail * 0.8, 1.2) or 0.02)
        limit = gain(-2.5)
        over = np.abs(out).max(0)
        n = int(0.004 * SR)
        near = np.array([over[max(0, i - n):i + n].max() for i in range(0, self.n, n)])
        g = np.interp(np.arange(self.n), np.arange(len(near)) * n, np.minimum(1, limit / np.maximum(near, 1e-9)))
        g = np.minimum(g, lp(g[None], 12, 1)[0])
        return np.tanh(out * g / 0.95) * 0.95
