#!/usr/bin/env python3
"""2026-12-28, a weapon heard in the air (docs/SOUND.md, docs/IMPACT.md section 6): computes the swish of each of the investigator's weapons
(public/audio/sfx/swing_*). No recording is in them.

    python3 tools/swing_sounds.py [--measure] [--to <folder>] [name ...]

(needs `pip install av numpy scipy`). What is heard of a stick in the air is the wake it sheds: at each point along it a hiss about one pitch, a fifth
of the speed there over the thickness there, as loud as the cube of the speed. So a weapon is cut into pieces along its length, each given its own
speed through the swing (the tip fastest) and its own thickness, and what they shed is summed: the thick slow axe is broad and low, a thin quick
rapier high. A blade going edge first sheds from its edge as well: `edge`, a wider hiss higher up. No two takes are the same swing.
Mono MP3 at 44.1 kHz, 96 kbps, its peak at -1.4 dBFS. Run `python3 tools/audio_levels.py` after it.
"""
import os
import sys

import numpy as np
from scipy.signal import butter, sosfiltfilt

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from impact_sounds import PEAK, RATE, ROOT, write_mp3  # noqa: E402

STROUHAL = 0.2
BLOCK = 128  # samples the speed is held for
SPREAD = 0.16  # how wide the hiss about each pitch is, as a share of it

# name: (takes, the swing's length s, where its fastest moment is (0..1 of it), the tip's speed m/s, the pieces: (how far out 0..1, m thick), the edge's share, high-pass Hz, low-pass Hz)
SWINGS = {
    'swing_cane': (5, 0.36, 0.42, 27, [(r, 0.021 - 0.004 * r) for r in np.linspace(0.35, 1, 9)], 0.24, 90, 5200),
    'swing_axe': (4, 0.56, 0.46, 21, [(r, 0.034) for r in np.linspace(0.3, 0.85, 6)] + [(0.92, 0.05), (0.97, 0.07), (1.0, 0.09)], 0.2, 60, 3600),
    'swing_razor': (5, 0.22, 0.4, 15, [(r, 0.006) for r in np.linspace(0.8, 1, 4)], 0.7, 380, 7000),
    'swing_cutlass': (4, 0.42, 0.42, 29, [(r, 0.011 - 0.004 * r) for r in np.linspace(0.35, 1, 9)], 0.45, 220, 6000),
    'swing_rapier': (5, 0.28, 0.36, 26, [(r, 0.012 - 0.006 * r) for r in np.linspace(0.3, 1, 10)], 0.26, 260, 7000),
}


def hiss(speed: np.ndarray, thick: float, rng) -> np.ndarray:
    """Noise about a pitch that follows the speed: a two-pole band-pass moved every BLOCK samples."""
    n = len(speed)
    x = rng.standard_normal(n)
    out = np.zeros(n)
    y1 = y2 = 0.0
    for a in range(0, n, BLOCK):
        v = float(speed[a])
        f = min(9000.0, max(30.0, STROUHAL * v / thick))
        r = np.exp(-np.pi * SPREAD * f / RATE)
        c = 2 * r * np.cos(2 * np.pi * f / RATE)
        g = (1 - r * r) ** 0.5
        for i in range(a, min(n, a + BLOCK)):
            y = g * x[i] + c * y1 - r * r * y2
            y2, y1 = y1, y
            out[i] = y
    return out * speed ** 3


def swing(seconds: float, top: float, tip: float, pieces, edge: float, lo: float, hi: float, rng) -> np.ndarray:
    n = int(seconds * rng.uniform(0.9, 1.12) * RATE)
    top = float(np.clip(top + rng.normal(0, 0.04), 0.25, 0.6))
    u = np.linspace(0, 1, n)
    rise, fall = rng.uniform(1.7, 2.3), rng.uniform(1.5, 2.1)
    before, after = np.clip(u / top, 0, 1), np.clip((u - top) / (1 - top), 0, 1)
    bell = np.where(u < top, np.sin(np.pi / 2 * before) ** rise, np.abs(np.cos(np.pi / 2 * after)) ** fall)
    # the hand's own unevenness: never a machine's curve
    wobble = np.interp(u, np.linspace(0, 1, 9), 1 + rng.normal(0, 0.05, 9))
    v = tip * rng.uniform(0.88, 1.12) * bell * wobble
    out = np.zeros(n)
    for r, thick in pieces:
        out += hiss(v * r, thick * rng.uniform(0.92, 1.08), rng) / len(pieces)
        # (the drag's own hiss an octave over it, weaker)
        out += 0.32 * hiss(v * r, thick / 2, rng) / len(pieces)
    shed = sosfiltfilt(butter(2, [900, min(hi, 6500)], 'bandpass', fs=RATE, output='sos'), rng.standard_normal(n)) * v ** 3
    out = out / np.sqrt((out ** 2).mean()) + edge * shed / np.sqrt((shed ** 2).mean())
    out = sosfiltfilt(butter(3, lo, 'highpass', fs=RATE, output='sos'), out)
    out = sosfiltfilt(butter(2, hi, 'lowpass', fs=RATE, output='sos'), out)
    end = int(0.03 * RATE)
    out[:end] *= np.linspace(0, 1, end)
    out[-end:] *= np.linspace(1, 0, end)
    return out * 10 ** (PEAK / 20) / np.abs(out).max()


def main() -> None:
    args = sys.argv[1:]
    to = args[args.index('--to') + 1] if '--to' in args else ROOT
    names = [a for i, a in enumerate(args) if not a.startswith('--') and args[i - 1] != '--to']
    for k, (name, (takes, *how)) in enumerate(SWINGS.items()):
        if names and name not in names:
            continue
        for take in range(takes):
            y = swing(*how, np.random.default_rng(1900 + 31 * k + take))
            s = np.abs(np.fft.rfft(y))
            f = np.fft.rfftfreq(len(y), 1 / RATE)
            print(f'{name}{take + 1}: {len(y) / RATE:.2f} s, rms {20 * np.log10(np.sqrt((y ** 2).mean())):.1f} dB, centroid {(s * s * f).sum() / (s * s).sum():.0f} Hz')
            if '--measure' not in args:
                os.makedirs(os.path.join(to, 'sfx'), exist_ok=True)
                write_mp3(y, os.path.join(to, 'sfx', f'{name}{take + 1}.mp3'))
    if '--measure' not in args:
        print('written; now run python3 tools/audio_levels.py')


if __name__ == '__main__':
    main()
