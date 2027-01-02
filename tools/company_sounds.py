#!/usr/bin/env python3
"""2027-01-02, those he stood by, as they are heard while he goes about (docs/SOUND.md; docs/OUTSIDENESS.md 8.3, 8.5): cuts the takes made for it with ElevenLabs (what each was asked for
stands beside it in public/audio/CREDITS.md) into the one-shots public/audio/sfx/company_*, which stand in front of what render/company/companySound.ts makes.

    python3 -I tools/company_sounds.py <folder of the takes, named as in the tables below> [--measure] [--to <folder>] [name ...]

(needs `pip install av numpy scipy pyworld`). Four kinds of cut:
  a shot    a crack, a hiss, a bark alone, from a few thousandths of a second before it begins;
  a fall    what the kitten knocks over: the knock, and what the thing does then, out of two takes laid one over the other;
  a crowd   one cat's purring laid over itself at many pitches, each coming and going at its own time and standing in its own place: a hundred of them, more felt than heard;
  a door    somebody who prays or sings in a room, with the shut door of it between: the low of the voice whole, of its consonants what comes through the cracks, and the room about it.
            Who it is, and that it is loud, can be told; hardly a word.
The voice that sings did not know the tune it was asked for. It is set to it note by note (`hymn`: "Abide with Me", to Monk's of 1861) and is left as old and as unsteady as it was.
MP3 at 44.1 kHz. Run `python3 tools/audio_levels.py` after it.
"""
import os
import sys

import numpy as np
from scipy.signal import fftconvolve

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # (-I leaves it out)
from mount_sounds import LEAD, PEAK, RATE, band, load, slowed  # noqa: E402

import av  # noqa: E402

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'audio', 'sfx')

# name: (high-pass Hz, low-pass Hz, fade s, played at, rms dBFS of its loudest 0.4 s or None (its peak is set instead), [(take, from s, to s), ...])
SHOTS = {
    'company_purr': (48, 3200, 0.5, 1.12, -19, [('purr_a', 0.10, 4.95), ('purr_b', 0.18, 4.95)]),  # (a kitten's: a little higher than the cat's it was)
    'company_spit': (420, 11000, 0.25, 1.16, None, [('spit_a', 0.10, 1.05), ('spit_d', 0.05, 1.05), ('spit_b', 0.24, 1.0)]),
    'company_pot': (70, 11000, 0.22, 1, None, [('pot_a', 0.32, 1.3), ('pot_b', 0.17, 1.1), ('pot_c', 0.13, 0.9)]),
    'company_pan': (160, 11000, 0.3, 1, None, [('pan_a', 0.37, 2.2), ('pan_b', 0.43, 2.1), ('pan_c', 0.20, 1.5)]),
    'company_dog': (150, 7000, 0.12, 1, None, [('dog_b', 0.03, 0.95), ('dog_c', 0.03, 0.95), ('dog_d', 0.07, 0.95), ('dog_c', 0.60, 0.95)]),  # two barks, and two, and two; and one alone
    'company_stirs': (900, 15000, 0.35, 0.8, None, [('bell_a', 0.0, 1.0), ('bell_b', 0.0, 1.0), ('bell_c', 0.0, 0.9)]),
}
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
    loud = np.sqrt(np.convolve(mono**2, np.ones(n) / n, 'valid').max()) if len(mono) > n else np.sqrt((mono**2).mean())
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
    return x[max(0, int((a - lead) * RATE)): int(b * RATE)]


def fall(raw, parts) -> np.ndarray:
    out = np.zeros(int(max(at + b - a for _, a, b, _, at in parts) * RATE) + RATE // 10)
    for name, a, b, k, at in parts:
        y = eased(part(band(raw(name), 70, 11000), a, b), 0.002, 0.28)
        i = int(at * RATE)
        out[i: i + len(y)] += y / np.abs(y).max() * k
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
                y[a:b] += piece[a - at: b - at]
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


# What a shut door lets through, dB at Hz: the boards take the top, and the cracks give a little of it back.
DOOR = [(20, -40), (70, -18), (110, -3), (180, 0), (420, 0), (650, -4), (1000, -11), (1600, -17), (2600, -20), (4200, -27), (7000, -42), (20000, -80)]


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


# Somebody at their prayers, by heart and louder than anybody needs: (take, from s, to s), one after another; it goes round, as a rosary does, so the second begins where the first has not ended.
PRAYERS = {}
# the hymn: each syllable of what was sung, from s to s in the take; the tune's note for it (semitones over the one it stands on) and its beats
HYMN = {}


def write_mp3(x: np.ndarray, path: str) -> None:
    out = av.open(path, 'w', format='mp3')
    wide = x.ndim == 2
    st = out.add_stream('libmp3lame', rate=RATE)
    st.codec_context.bit_rate = 128000 if wide else 96000
    st.codec_context.layout = 'stereo' if wide else 'mono'
    data = np.ascontiguousarray((x if wide else x[:, None]).T.astype(np.float32))
    for i in range(0, data.shape[1], 1152):
        fr = av.AudioFrame.from_ndarray(data[:, i: i + 1152].copy(), format='fltp', layout='stereo' if wide else 'mono')
        fr.sample_rate = RATE
        for pkt in st.encode(fr):
            out.mux(pkt)
    for pkt in st.encode(None):
        out.mux(pkt)
    out.close()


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
            done(f'{name}{k + 1}', levelled(eased(y, 0.25 if 'purr' in name else 0.002, fade), rms))
    for name, takes in FALLS.items():
        for k, parts in enumerate(takes if wanted(name) else ()):
            done(f'{name}{k + 1}', levelled(fall(raw, parts), None))
    for name, takes in CROWDS.items():
        for k, (seconds, many, seed) in enumerate(takes if wanted(name) else ()):
            done(f'{name}{k + 1}', levelled(crowd(raw, seconds, many, seed), -19))


if __name__ == '__main__':
    main()
