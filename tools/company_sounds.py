#!/usr/bin/env python3
"""2027-01-02, those he stood by, as they are heard while he goes about (docs/SOUND.md; docs/OUTSIDENESS.md 8.3, 8.5): cuts the takes made for it with ElevenLabs (what each was asked for
stands beside it in public/audio/CREDITS.md) into the one-shots public/audio/sfx/company_*, which stand in front of what render/company/companySound.ts makes.

    python3 -I tools/company_sounds.py <folder of the takes, named as in the tables below> [--measure] [--to <folder>] [name ...]

(needs `pip install av numpy scipy pyworld`, and ffmpeg). Four kinds of cut:
  a shot    a crack, a hiss, a bark alone, from a few thousandths of a second before it begins;
  a fall    what the kitten knocks over: the knock, and what the thing does then, out of two takes laid one over the other;
  a crowd   one cat's purring laid over itself at many pitches, each coming and going at its own time and standing in its own place: a hundred of them, more felt than heard;
  a door    somebody who prays or sings in a room, with the shut door of it between: the low of the voice whole, of its consonants what comes through the cracks, and the room about it.
            Who it is, and that it is loud, can be told; hardly a word.
The voice that sings did not know the tune it was asked for. It is set to it note by note (`hymn`: "Abide with Me", to Monk's of 1861) and is left as old and as unsteady as it was.
MP3 at 44.1 kHz. Run `python3 tools/audio_levels.py` after it.
"""

import os
import subprocess
import sys

import numpy as np
from scipy.signal import fftconvolve

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # (-I leaves it out)
from mount_sounds import LEAD, PEAK, RATE, band, load, slowed  # noqa: E402

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'audio', 'sfx')

# name: (high-pass Hz, low-pass Hz, fade s, played at, rms dBFS of its loudest 0.4 s or None (its peak is set instead), [(take, from s, to s), ...])
SHOTS = {
    'company_purr': (48, 3200, 0.5, 1.12, -19, [('purr_a', 0.10, 4.95), ('purr_b', 0.18, 4.95)]),  # (a kitten's: a little higher than the cat's it was)
    'company_spit': (420, 11000, 0.25, 1.16, None, [('spit_a', 0.20, 1.05), ('spit_d', 0.26, 1.05), ('spit_b', 0.24, 1.0)]),
    'company_pot': (70, 11000, 0.22, 1, None, [('pot_a', 0.32, 1.3), ('pot_b', 0.17, 1.1), ('pot_c', 0.13, 0.9)]),
    'company_pan': (160, 11000, 0.3, 1, None, [('pan_a', 0.37, 2.2), ('pan_b', 0.43, 2.1), ('pan_c', 0.20, 1.5)]),
    'company_dog': (150, 7000, 0.12, 1, None, [('dog_b', 0.03, 0.95), ('dog_c', 0.03, 0.95), ('dog_d', 0.07, 0.95), ('dog_c', 0.60, 0.95)]),  # two barks, and two, and two; and one alone
    'company_stirs': (900, 15000, 0.35, 0.8, None, [('bell_a', 0.0, 1.0), ('bell_b', 0.0, 1.0), ('bell_c', 0.0, 0.9)]),
}
PRESSED = {'company_pot': 2.2}  # one crack and little else: it is rounded over, so the shards and the earth after it are heard
# the knock it gets, and what it does then: (take, from s, to s, how loud), each a little after the one before it
FALLS = {
    'company_pail': [
        [('pail_a', 0.0, 0.5, 1.0, 0.0), ('pail_f', 0.0, 1.9, 0.72, 0.17)],
        [('pail_b', 0.0, 0.5, 1.0, 0.0), ('pail_e', 0.1, 1.9, 0.72, 0.2)],
        [('pail_c', 0.0, 0.5, 1.0, 0.0), ('pail_d', 0.0, 2.1, 0.72, 0.15)],
    ],
}
# seconds, how many, from which take on (the long one the first time they come, the short one afterwards: render/company/midst.ts)
CROWDS = {'company_purrs_long': [(15.6, 30, 3), (15.6, 30, 11)], 'company_purrs': [(5.0, 24, 5), (5.0, 24, 17)]}


def levelled(y: np.ndarray, rms: float | None) -> np.ndarray:
    """Its peak at PEAK; or its loudest 0.4 s at `rms`, and what would go over PEAK then rounded off."""
    top = 10 ** (PEAK / 20)
    if rms is None:
        return y * top / np.abs(y).max()
    n = int(0.4 * RATE)
    mono = y if y.ndim == 1 else y.mean(1)
    sums = np.cumsum(np.concatenate([[0], mono**2]))
    loud = np.sqrt((sums[n:] - sums[:-n]).max() / n) if len(mono) > n else np.sqrt((mono**2).mean())
    y = y * 10 ** (rms / 20) / loud
    knee = top * 0.7
    over = np.abs(y) > knee
    y[over] = np.sign(y[over]) * (knee + (top - knee) * np.tanh((np.abs(y[over]) - knee) / (top - knee)))
    return y


def eased(y: np.ndarray, up: float, down: float) -> np.ndarray:
    a, b = max(1, int(up * RATE)), min(len(y) // 2, int(down * RATE))
    y = y.copy()
    y[:a] *= np.linspace(0, 1, a)
    y[-b:] *= np.cos(np.linspace(0, np.pi / 2, b)) ** 2
    return y


def part(x: np.ndarray, a: float, b: float, lead: float = LEAD) -> np.ndarray:
    return x[max(0, int((a - lead) * RATE)) : int(b * RATE)]


def fall(raw, parts) -> np.ndarray:
    out = np.zeros(int(max(at + b - a for _, a, b, _, at in parts) * RATE) + RATE // 10)
    for name, a, b, k, at in parts:
        y = eased(part(band(raw(name), 70, 11000), a, b), 0.002, 0.28)
        i = int(at * RATE)
        out[i : i + len(y)] += y / np.abs(y).max() * k
    return eased(out, 0.002, 0.2)


def crowd(raw, seconds: float, many: int, seed: int) -> np.ndarray:
    """In stereo. They come one after another, and are all there by the middle; and they stop as they came."""
    r = np.random.default_rng(seed)
    takes = [band(raw(n), 42, 2600) for n in ('purr_a', 'purr_b')]
    takes = [t / np.sqrt((t**2).mean()) for t in takes]
    n = int(seconds * RATE)
    out = np.zeros((n, 2))
    for i in range(many):
        t = slowed(takes[i % 2], float(r.uniform(0.74, 1.3)))
        begins, ends = int(n * 0.5 * (i / many) ** 1.3), int(n * (1 - 0.3 * r.random()))
        y = np.zeros(n)
        at = begins - int(r.random() * len(t) * 0.5)
        while at < ends:  # (one breath of it after another, each laid over the end of the last)
            piece = eased(t, 0.3, 0.5)
            a, b = max(at, 0), min(at + len(piece), n)
            if b > a:
                y[a:b] += piece[a - at : b - at]
            at += len(piece) - int(0.55 * RATE)
        env = np.clip((np.arange(n) - begins) / (0.9 * RATE), 0, 1) * np.clip((ends - np.arange(n)) / (1.1 * RATE), 0, 1)
        far = r.uniform(0.35, 1)
        side = np.sin(i * 2.4 + r.normal(0, 0.3)) * 0.9
        y *= np.sin(env * np.pi / 2) ** 2 * far
        late = int(abs(side) * 0.0006 * RATE)  # (an ear's breadth later on the far side)
        left, right = (y, np.concatenate([np.zeros(late), y[: n - late]])) if side < 0 else (np.concatenate([np.zeros(late), y[: n - late]]), y)
        out[:, 0] += left * np.sqrt((1 - side) / 2)
        out[:, 1] += right * np.sqrt((1 + side) / 2)
    return eased(out[:, 0], 0.05, 0.4)[:, None] * [1, 0] + eased(out[:, 1], 0.05, 0.4)[:, None] * [0, 1]


VOICE = -14  # dBFS: a voice that is raised
# What a shut door lets through, dB at Hz: the boards take the top, and the cracks give a little of it back.
DOOR = [(20, -40), (70, -18), (110, -3), (180, 0), (420, 0), (650, -4), (1000, -11), (1600, -17), (2600, -20), (4200, -27), (7000, -42), (20000, -80)]


def held(y: np.ndarray, how: float = 0.55) -> np.ndarray:
    """The loud of it and the soft drawn together by `how`: whoever wants to drown something does not let their voice sink."""
    n = int(0.3 * RATE)
    w = np.hanning(n) / np.hanning(n).sum()
    env = np.sqrt(np.maximum(fftconvolve(y**2, w, 'same'), 1e-10))
    loud = np.percentile(env, 85)
    return y * np.clip(loud / np.maximum(env, loud * 0.02), 0.4, 6) ** how


def behind(y: np.ndarray, size: float = 0.42, wet: float = 0.5, seed: int = 1) -> np.ndarray:
    """`y` in a room with a low ceiling (`size`: seconds until it is still), heard through the door of it."""
    r = np.random.default_rng(seed)
    n = int(size * 1.6 * RATE)
    tail = r.normal(0, 1, n) * 10 ** (-3 * np.arange(n) / (size * RATE))
    tail[: int(0.006 * RATE)] = 0
    tail = band(tail, 120, 3600)
    tail /= np.sqrt((tail**2).sum())
    y = np.concatenate([y, np.zeros(int(0.5 * RATE))])
    y = y + wet * fftconvolve(y, tail)[: len(y)]
    f = np.fft.rfftfreq(len(y), 1 / RATE)
    gain = np.interp(np.log(np.maximum(f, 20)), np.log([p[0] for p in DOOR]), [p[1] for p in DOOR])
    return np.fft.irfft(np.fft.rfft(y) * 10 ** (gain / 20), len(y))


# Somebody at their prayers, by heart and louder than anybody needs: (take, from s, to s), one after another. It goes round, as a rosary does, so the second begins where the first has not ended.
PRAYERS = {
    'company_prayer_pl': [
        [('pl_c', 0.0, 7.95), ('pl_c', 8.40, 12.10)],
        [('pl_c', 8.40, 15.0), ('pl_c', 0.0, 5.10)],
    ],  # the Hail Mary in Polish: whom the witch-house keeps awake has prayed it all night
    'company_prayer_es': [[('es_c', 0.0, 8.97), ('es_c', 9.31, 11.08)], [('es_c', 9.31, 15.66), ('es_c', 0.0, 3.98)]],  # and in Spanish
    'company_prayer': [[('psalm_a', 0.0, 11.9)], [('psalm_c', 3.74, 13.2), ('psalm_c', 0.0, 3.4)]],  # "Thou shalt not be afraid for the terror by night": two men
}

# The hymn. Each syllable of what was sung: its seconds in the take; and the note the tune has for it, semitones over the one it stands on, and its beats.
LINES = (
    [
        (0.62, 1.28, 4, 2),
        (1.32, 3.21, 4, 1),
        (3.22, 3.88, 2, 1),
        (3.92, 5.42, 0, 2),
        (5.80, 6.53, 7, 2),
        (6.54, 7.22, 9, 1),
        (7.25, 7.55, 7, 1),
        (7.55, 8.48, 7, 1),
        (8.48, 9.05, 5, 1),
        (9.05, 10.42, 4, 3.4),
    ],  # A-bide with me; fast falls the e-ven-tide;
    [
        (11.05, 11.67, 4, 2),
        (11.68, 13.64, 5, 1),
        (13.65, 14.30, 7, 1),
        (14.31, 15.74, 9, 2),
        (16.20, 16.88, 7, 2),
        (16.90, 17.53, 5, 1),
        (17.53, 18.16, 2, 1),
        (18.20, 18.90, 4, 1),
        (18.90, 19.46, 6, 1),
        (19.47, 21.60, 7, 3.6),
    ],  # the dark-ness deep-ens; Lord, with me a-bide
)
STANDS = 277.2  # Hz, the note it stands on: a fifth and a half under the highest she reached
BEAT = 0.5  # s: she takes it faster than it is meant to be taken
HYMNS = [(0, 1), (1, 0)]  # both lines; and the second, and round again


def hymn(x: np.ndarray, lines, seed: int = 3) -> np.ndarray:
    import pyworld as pw

    r = np.random.default_rng(seed)
    step = 0.005
    x = np.ascontiguousarray(band(x, 90, 15000))
    f0, t = pw.harvest(x, RATE, f0_floor=120, f0_ceil=700, frame_period=step * 1000)
    sp, ap = pw.cheaptrick(x, f0, t, RATE), pw.d4c(x, f0, t, RATE)
    at, hz = [], []  # which frame of the take each frame of the hymn is, and the pitch it gets
    before = 0.0
    for line in lines:
        for k, (a, b, note, beats) in enumerate(LINES[line]):
            n, have = int(beats * BEAT / step), (b - a) / step
            on, off = min(0.14 / step, have * 0.35), min(0.09 / step, have * 0.2)  # (what it begins and ends with is as long as it was: only the vowel is held)
            i = np.arange(n)
            where = a / step + np.where(i < on, i, np.where(i > n - off, have - (n - i), on + (i - on) * (have - on - off) / max(1, n - on - off)))
            src = np.clip(where.round().astype(int), 0, len(f0) - 1)
            own = f0[src]
            voiced = own > 0
            mid = np.median(own[voiced]) if voiced.any() else STANDS
            shake = np.zeros(n)
            shake[voiced] = np.clip(12 * np.log2(own[voiced] / mid), -0.7, 0.7)
            smooth = np.convolve(np.pad(shake, 4, mode='edge'), np.ones(9) / 9, 'valid')
            semi = note + 0.75 * smooth + r.normal(-0.06, 0.1)
            if k == len(LINES[line]) - 1:
                semi = semi - 0.3 * np.clip((i / n - 0.5) * 2, 0, 1) ** 2  # (the last one sinks: there is not breath enough)
            glide = np.clip(i * step / 0.085, 0, 1)
            semi = semi + (before - semi) * (1 - glide) ** 2 * (k > 0)
            before = note
            at.append(src)
            hz.append(np.where(voiced, STANDS * 2 ** (semi / 12), 0.0))
        rest = int(0.34 / step)  # she fetches breath
        at.append(np.full(rest, int(5.58 / step)))
        hz.append(np.zeros(rest))
    at, hz = np.concatenate(at), np.concatenate(hz)
    y = pw.synthesize(hz, sp[at].copy(order='C'), ap[at].copy(order='C'), RATE, step * 1000)
    return eased(y, 0.01, 0.12)


def write_mp3(x: np.ndarray, path: str) -> None:
    wide = x.ndim == 2
    how = ['-f', 'f32le', '-ar', str(RATE), '-ac', '2' if wide else '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '128k' if wide else '96k', '-map_metadata', '-1', path]
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *how], input=x.astype(np.float32).tobytes(), check=True)


def main() -> None:
    args = sys.argv[1:]
    to = args[args.index('--to') + 1] if '--to' in args else ROOT
    names = [a for i, a in enumerate(args) if i and not a.startswith('--') and args[i - 1] != '--to']
    cache: dict[str, np.ndarray] = {}

    def raw(name: str) -> np.ndarray:
        if name not in cache:
            cache[name] = load(os.path.join(args[0], f'{name}.mp3'))
        return cache[name]

    def done(name: str, y: np.ndarray) -> None:
        mono = y if y.ndim == 1 else y.mean(1)
        s, f = np.abs(np.fft.rfft(mono * np.hanning(len(mono)))), np.fft.rfftfreq(len(mono), 1 / RATE)
        print(f'{name}: {len(y) / RATE:.2f} s, peak {20 * np.log10(np.abs(y).max()):.1f}, rms {20 * np.log10(np.sqrt((mono**2).mean())):.1f} dB, centroid {(s * f).sum() / s.sum():.0f} Hz')
        if '--measure' not in args:
            os.makedirs(to, exist_ok=True)
            write_mp3(y, os.path.join(to, f'{name}.mp3'))

    def wanted(name: str) -> bool:
        return not names or name in names

    for name, (lo, hi, fade, rate, rms, takes) in SHOTS.items():
        for k, (take, a, b) in enumerate(takes if wanted(name) else ()):
            y = slowed(part(band(raw(take), lo, min(hi, 16000)), a, b), rate)
            y = eased(y, 0.25 if 'purr' in name else 0.002, fade)
            if name in PRESSED:
                y = np.tanh(y / np.abs(y).max() * PRESSED[name])
            done(f'{name}{k + 1}', levelled(y, rms))
    for name, takes in FALLS.items():
        for k, parts in enumerate(takes if wanted(name) else ()):
            done(f'{name}{k + 1}', levelled(fall(raw, parts), None))
    for name, takes in CROWDS.items():
        for k, (seconds, many, seed) in enumerate(takes if wanted(name) else ()):
            done(f'{name}{k + 1}', levelled(crowd(raw, seconds, many, seed), -19))
    for name, takes in PRAYERS.items():
        for k, parts in enumerate(takes if wanted(name) else ()):
            y = np.concatenate([eased(part(band(raw(take), 60, 15000), a, b, 0.02), 0.01, 0.06) for take, a, b in parts])
            done(f'{name}{k + 1}', levelled(eased(held(behind(held(y), seed=k + 1), 0.4), 0.005, 0.5), VOICE))
    for k, lines in enumerate(HYMNS if wanted('company_hymn') else ()):
        done(f'company_hymn{k + 1}', levelled(eased(held(behind(held(hymn(raw('hymn_a'), lines, 3 + k)), seed=9 + k), 0.6), 0.005, 0.7), VOICE))


if __name__ == '__main__':
    main()
