#!/usr/bin/env python3
"""2026-12-28, the revolver's shot from nothing up (docs/SOUND.md, docs/IMPACT.md section 6; asked: "dramatically improve the sound design in any/every
way of hits and blows, also the revolver"): public/audio/sfx/gun_crack*, gun_body* and gun_<place>* (its tail on a moor, among trees, in a street, a
room, a cellar, a cave), and silver_sear* (a silver round burning in what silver hurts).

    python3 -I tools/revolver_sounds.py <the Freesound recording 675641.mp3> [--measure] [--to <folder>] [name ...]

(needs `pip install av numpy scipy`). The one CC0 recording of a big revolver there is (craigsmith's transfer of a film library's) has the powder's
own roar in it but no crack: it was pressed flat on its way to the film, and stands at one level for most of a second. So the shot is laid as a shot is made:
  the crack  the muzzle's blast wave: up in a few hundredths of a millisecond, gone in under one, a suck of air after it; the gap at the cylinder a
             moment before; the same wave off the ground some milliseconds on, duller; and the gas tearing out behind the ball;
  the body   the push in the chest: a low note falling from 150 to 50 Hz in a tenth of a second, under the recording's roar with a real shot's fall;
  the tail   crack and body heard back from the place: played through what each place would answer (`PLACES`), so every tail is this shot's own.
The sear has no recording in it: steam torn off wet meat by hot metal, a hiss that closes as it cools, unsteady, with the fat spitting in it.
Mono MP3 at 44.1 kHz, 96 kbps, its peak at -1.4 dBFS. Run `python3 tools/audio_levels.py` after it. The small iron (the cock, the rounds, the
cases) is tools/impact_sounds.py.
"""
import os
import sys

import numpy as np
from scipy.signal import butter, fftconvolve, sosfiltfilt

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from impact_sounds import PEAK, RATE, ROOT, load, write_mp3  # noqa: E402

SHOTS = (0.205, 4.141, 8.123)  # s: where the recording's three shots begin
CRACKS = 5
BODIES = 5
TAILS = 3  # of each place
SEARS = 3

# What a place answers a shot with.
#   first   its single answers: (after s, how loud, low-pass Hz): a wall, a hill
#   dense   the many that run together: (from s, falling by 60 dB in s, how loud, high-pass Hz, low-pass Hz at first, low-pass Hz at the end)
#   beat    two walls that answer each other: (every s, each so much of the last, low-pass Hz), or none
#   length  s
PLACES = {
    # nothing near to answer: the roll of it going out over open ground, and a far hill once
    'gun_open': dict(first=[(0.009, 0.35, 5000), (0.62, 0.5, 900), (1.13, 0.4, 620)], dense=(0.03, 2.2, 0.34, 90, 1500, 300), beat=None, length=2.6),
    # a thousand trunks, each a little: a rush that swells before it falls, its top end eaten by leaves
    'gun_wood': dict(first=[(0.012, 0.3, 4000)], dense=(0.05, 1.5, 0.62, 140, 2800, 500), beat=None, length=1.9),
    # two rows of house fronts: hard slaps that answer one another away down the street
    'gun_street': dict(first=[(0.021, 0.7, 5500), (0.034, 0.55, 4800), (0.19, 0.24, 2200)], dense=(0.02, 1.3, 0.42, 110, 3400, 700), beat=(0.058, 0.72, 3200), length=1.8),
    # boards, plaster and hangings: close, boxy, over at once
    'gun_room': dict(first=[(0.006, 0.8, 5200), (0.011, 0.7, 4600), (0.017, 0.55, 4200)], dense=(0.004, 0.42, 0.9, 130, 4200, 1400), beat=(0.013, 0.6, 2600), length=0.62),
    # a stone cellar: near walls that give it all back, and the low notes of the vault standing in it
    'gun_cellar': dict(first=[(0.007, 0.8, 6000), (0.013, 0.7, 5200)], dense=(0.008, 1.25, 0.85, 90, 4200, 800), beat=(0.0168, 0.8, 900), length=1.5),
    # a great hollow in the rock: a breath of nothing, then a long dark answer, and the far wall after it
    'gun_cave': dict(first=[(0.048, 0.5, 2600), (0.29, 0.7, 1300), (0.55, 0.6, 900)], dense=(0.04, 3.0, 0.6, 85, 2200, 360), beat=None, length=3.4),
}


def low(x: np.ndarray, hz: float, order: int = 2) -> np.ndarray:
    return sosfiltfilt(butter(order, min(hz, RATE * 0.45), 'lowpass', fs=RATE, output='sos'), x)


def high(x: np.ndarray, hz: float, order: int = 2) -> np.ndarray:
    return sosfiltfilt(butter(order, hz, 'highpass', fs=RATE, output='sos'), x)


def blast(n: int, at: float, tau: float) -> np.ndarray:
    """A blast wave (Friedlander's): at once at its height, through nothing after `tau` s, a longer shallow suck behind it."""
    t = np.arange(n) / RATE - at
    return np.where(t >= 0, (1 - t / tau) * np.exp(-np.clip(t, 0, None) / tau * 0.9), 0)


def levelled(x: np.ndarray, peak: float = PEAK) -> np.ndarray:
    return x * 10 ** (peak / 20) / np.abs(x).max()


def crack(rng) -> np.ndarray:
    n = int(0.16 * RATE)
    t = np.arange(n) / RATE
    tau = rng.uniform(0.00042, 0.0006)
    x = blast(n, 0.0022, tau) + 0.32 * blast(n, 0.0011, tau * 0.6)
    bounce = blast(n, 0.0022 + rng.uniform(0.0062, 0.0078), tau * 1.4)
    x += 0.62 * low(bounce, 5200)
    x += 0.3 * low(blast(n, 0.0022 + rng.uniform(0.0125, 0.0155), tau * 2), 2600)
    gas = high(low(rng.standard_normal(n), 7600), 420)
    x += 0.34 * gas / gas.std() * np.where(t > 0.0022, np.exp(-(t - 0.0022) / 0.0075), 0)
    x += 0.09 * gas / gas.std() * np.where(t > 0.0022, np.exp(-(t - 0.0022) / 0.034), 0)
    x = np.tanh(2.1 * x)  # (an ear, or a recorder, so near a muzzle does not follow it to its top)
    x[-int(0.05 * RATE):] *= np.cos(np.linspace(0, np.pi / 2, int(0.05 * RATE))) ** 2
    return levelled(high(low(x, 11000), 90))


def body(roar: np.ndarray, rng) -> np.ndarray:
    n = int(0.46 * RATE)
    t = np.arange(n) / RATE
    hz = 48 + rng.uniform(92, 112) * np.exp(-t / 0.028)
    push = np.sin(2 * np.pi * np.cumsum(hz) / RATE) * np.exp(-t / 0.085) * np.clip(t / 0.0015, 0, 1)
    rate = rng.uniform(0.86, 1.02)
    x = np.interp(np.arange(n) * rate, np.arange(len(roar)), roar)
    x = high(low(x, 3600), 70)
    x = x / np.sqrt((x[: int(0.1 * RATE)] ** 2).mean()) * (np.exp(-t / 0.055) + 0.16 * np.exp(-t / 0.17)) * np.clip(t / 0.0008, 0, 1)
    y = np.tanh(1.15 * push + 0.42 * x)
    y[-int(0.16 * RATE):] *= np.cos(np.linspace(0, np.pi / 2, int(0.16 * RATE))) ** 2
    return levelled(y)


def answer(place: dict, rng) -> np.ndarray:
    n = int(place['length'] * RATE)
    t = np.arange(n) / RATE
    out = np.zeros(n)

    def put(at: float, loud: float, hz: float) -> None:
        """One answer `at` s after: as sharp as the wall is near, smeared the more the farther it has come, and only ever duller than what went out."""
        a, m = int(at * rng.uniform(0.93, 1.08) * RATE), 4096
        if a >= n - m:
            return
        one = np.zeros(m)
        one[m // 2] = 1
        wide = min(3800, int(max(0.0, at - 0.08) * 0.22 * RATE))
        if wide > 40:  # (a hillside is no mirror: it is heard over some hundredths of a second)
            grain = rng.standard_normal(wide) * np.hanning(wide)
            one = fftconvolve(one, grain / np.sqrt((grain ** 2).sum()), 'same')
        one = low(one, hz)
        s = max(0, a - m // 2)
        out[s: a + m // 2] += loud * one[m // 2 - (a - s):]

    for at, loud, hz in place['first']:
        put(at, loud, hz)
    if place['beat']:
        every, keep, hz = place['beat']
        k, loud = 1, 0.6
        while loud > 0.01 and k * every < place['length']:
            put(k * every, loud, hz)
            loud *= keep
            k += 1
    start, fall, loud, lo, bright, dark = place['dense']
    noise = rng.standard_normal(n)
    # its top end closes as it goes: four stretches of the same noise, each duller, one fading into the next
    hues = [low(noise, bright * (dark / bright) ** (k / 3)) for k in range(4)]
    where = np.clip(t / (0.6 * fall), 0, 1) * 3
    field = sum(np.clip(1 - np.abs(where - k), 0, 1) * h / h.std() for k, h in enumerate(hues))
    grow = 1 - np.exp(-np.clip(t - start, 0, None) / max(0.002, start))
    uneven = np.interp(t, np.linspace(0, place['length'], 24), rng.uniform(0.72, 1.2, 24))  # (no place answers as evenly as a formula)
    dense = high(field, lo) * 10 ** (-3 * np.clip(t - start, 0, None) / fall) * grow * uneven
    return out + loud * dense / np.sqrt((dense ** 2).sum()) * 1.4


def tail(place: dict, dry: np.ndarray, rng) -> np.ndarray:
    y = fftconvolve(high(dry, place['dense'][3]), answer(place, rng))  # (its lowest notes are the body's own: a place that rolled them back would only be mud)
    y = high(y, place['dense'][3])[: int(place['length'] * RATE)]
    end = int(place['length'] * 0.45 * RATE)
    y[-end:] *= np.cos(np.linspace(0, np.pi / 2, end)) ** 2
    y = y / np.abs(y).max()
    return levelled(np.tanh(1.5 * y))


def sear(rng) -> np.ndarray:
    n = int(rng.uniform(0.66, 0.8) * RATE)
    t = np.arange(n) / RATE
    noise = rng.standard_normal(n)

    def hue(lo: float, hi: float, loud: float, fall: float) -> np.ndarray:
        y = high(low(noise, hi), lo)
        return loud * y / y.std() * np.exp(-t / fall)

    # the steam: its top goes first, as the metal cools
    hiss = hue(3800, 9200, 0.5, 0.085) + hue(1900, 4600, 0.62, 0.17) + hue(700, 2000, 0.3, 0.11)
    # it never stands still: it flutters some twenty times a second, the deeper the longer it goes on
    flutter = np.interp(t, np.linspace(0, t[-1], int(26 * t[-1]) + 2), rng.uniform(-1, 1, int(26 * t[-1]) + 2))
    hiss *= 1 + np.clip(0.25 + t, 0, 0.6) * flutter
    # the fat: small spits by the hundred, thinning out, and a few fat ones among them
    spits = np.zeros(n)
    at = 0.004
    while at < t[-1] - 0.03:
        fat = rng.random() < 0.05
        hz = rng.uniform(850, 1900) if fat else np.exp(rng.uniform(np.log(2100), np.log(6800)))
        fall = rng.uniform(0.0025, 0.0045) if fat else rng.uniform(0.0004, 0.0016)
        loud = (2.6 if fat else 1.5) * rng.lognormal(0, 0.55) * np.exp(-at / 0.34)
        k = np.arange(int(8 * fall * RATE)) / RATE
        a = int(at * RATE)
        one = loud * np.sin(2 * np.pi * hz * k) * np.exp(-k / fall)
        spits[a: a + len(one)] += one[: n - a]
        at += rng.exponential(1 / (60 + 420 * np.exp(-at / 0.14)))
    x = (hiss + spits) * np.clip(t / 0.006, 0, 1)
    x = np.tanh(0.62 * high(low(x, 9000), 420))
    end = int(0.22 * RATE)
    x[-end:] *= np.cos(np.linspace(0, np.pi / 2, end)) ** 2
    return levelled(x)


def main() -> None:
    args = sys.argv[1:]
    measure = '--measure' in args
    to = args[args.index('--to') + 1] if '--to' in args else ROOT
    names = [a for i, a in enumerate(args) if i and not a.startswith('--') and args[i - 1] != '--to']
    x = load(args[0])

    def done(name: str, y: np.ndarray) -> None:
        s = np.abs(np.fft.rfft(y)) ** 2
        f = np.fft.rfftfreq(len(y), 1 / RATE)
        up = int(np.argmax(np.abs(y)))
        print(f'{name}: {len(y) / RATE:.2f} s, rms {20 * np.log10(np.sqrt((y ** 2).mean())):.1f} dB, its height at {up / RATE * 1000:.1f} ms, centroid {(s * f).sum() / s.sum():.0f} Hz')
        if not measure:
            os.makedirs(os.path.join(to, 'sfx'), exist_ok=True)
            write_mp3(y, os.path.join(to, 'sfx', f'{name}.mp3'))

    def wanted(name: str) -> bool:
        return not names or name in names

    if wanted('silver_sear'):
        for k in range(SEARS):
            done(f'silver_sear{k + 1}', sear(np.random.default_rng(79 + k)))
    if names == ['silver_sear']:
        return
    roars = [x[int((at + 0.02) * RATE): int((at + 0.8) * RATE)] for at in SHOTS]
    cracks = [crack(np.random.default_rng(675 + k)) for k in range(CRACKS)]
    bodies = [body(roars[k % 3], np.random.default_rng(641 + k)) for k in range(BODIES)]
    for name, takes in (('gun_crack', cracks), ('gun_body', bodies)):
        if wanted(name):
            for k, y in enumerate(takes):
                done(f'{name}{k + 1}', y)
    for p, (name, place) in enumerate(PLACES.items()):
        if wanted(name):
            for k in range(TAILS):
                dry = bodies[k].copy()
                dry[: len(cracks[k])] += cracks[k]
                done(f'{name}{k + 1}', tail(place, dry, np.random.default_rng(1000 + 10 * p + k)))
    if not measure:
        print('written; now run python3 tools/audio_levels.py')


if __name__ == '__main__':
    main()
