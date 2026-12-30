#!/usr/bin/env python3
"""2026-12-28, the investigator's lantern heard (docs/LANTERN.md, docs/SOUND.md): cuts CC0 recordings (Freesound; each credited in public/audio/CREDITS.md) into
what is heard as he pours an oil into it (public/audio/sfx/oil_*), as it catches, flutters, sighs and is shuttered (lantern_*), and as each of four oils burns
(public/audio/amb/lantern_*). The golden oil burns without a sound, and Ibn Ghazi's powder is drawn in code (src/data/lanternSounds.ts).

    python3 -I tools/lantern_sounds.py <folder of the Freesound previews, named by their id: 685673.mp3 ...> [--measure] [--to <folder>] [name ...]

(needs `pip install av numpy scipy`). Two kinds of cut, by the means of tools/mount_sounds.py:
  a shot    one pop, glug, drop or whump alone, from a few milliseconds before its onset, the recording's own hiss turned down. What is brass is kept dull: the author
            would hear nothing of metal ring at his hip (docs/DECISIONS.md, round 83), so the shutter ends at 1.5 kHz;
  a round   a loop of a flame: as it was recorded, closed by laying its end over its beginning; or, where it is one steady rush, woven of its stiller grains.
Mono MP3 at 44.1 kHz, 96 kbps; a shot's peak at -1.4 dBFS, a loop's rms at -22. Run `python3 tools/audio_levels.py` after it.
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # (`-I` leaves the script's own folder out)
from mount_sounds import PEAK, PRESSED, RATE, ROOT, band, levelled, load, quiet, shot, stillest, weave, write_mp3  # noqa: E402

PRESSED['lantern_sear'] = 2.2  # (fat spits in ticks: they are rounded over, so that the seething between them is heard)
# name: (length s, high-pass Hz, low-pass Hz, fade s, how far the hiss goes down (dB), played at, [(source id, onset s[, length s]), ...])
SHOTS = {
    'oil_cork': (0.34, 90, 5200, 0.2, 14, 1.32, [('685673', 0.352), ('734620', 0.402), ('734620', 4.262), ('734620', 13.806), ('734620', 14.862)]),  # a small flask: the wine bottles' pops, played quicker
    'oil_cap': (0.36, 200, 3200, 0.14, 12, 1, [('160444', 8.708, 0.27), ('160444', 19.118, 0.3)]),  # the tin's cap given a turn
    'oil_lid': (0.2, 300, 4200, 0.12, 10, 1, [('435000', 0.048)]),  # the cruet's lid
    'oil_pour': (0.56, 80, 3600, 0.16, 8, 1.12, [('578869', 0.205, 0.55), ('578869', 0.43, 0.56), ('578869', 0.7, 0.56)]),  # out of a small bottle's neck
    'oil_drop': (0.2, 160, 2600, 0.1, 12, 1.2, [('264455', t) for t in (44.888, 45.712, 48.642, 49.782, 51.056, 52.07)]),  # oil into a vessel, drop by drop
    'lantern_catch': (0.3, 45, 1500, 0.14, 10, 1, [('421589', 2.935), ('421589', 9.525), ('421589', 15.565)]),  # what lights it, its spark left out
    'lantern_burst': (0.44, 55, 2600, 0.2, 10, 1, [('637533', 0.022), ('689189', 11.29, 0.36)]),  # ...and lights it at a rush
    'lantern_flutter': (0.34, 70, 1800, 0.12, 6, 1, [('826338', 0.372), ('826338', 0.715, 0.32), ('826338', 0.985, 0.3)]),  # a candle's flame, shaken
    'lantern_sigh': (0.55, 60, 1700, 0.34, 6, 1, [('826338', 1.318)]),  # ...and gone
    'lantern_sear': (0.56, 420, 5600, 0.36, 0, 1, [('563892', 9.53), ('563892', 3.33, 0.7), ('563892', 5.09, 0.62)]),  # fat on a hot pan: the skin of a foe in the light of petrol
    'lantern_shutter': (0.36, 110, 1500, 0.12, 12, 1, [('516740', 17.02, 0.41), ('516740', 15.09, 0.31), ('516740', 20.03, 0.3)]),  # a lantern's own, opened and shut
}
# name: (source, from s, to s, high-pass, low-pass, how far its hiss goes down (dB), seconds laid over one another where it closes)
ROUNDS = {
    'lantern_olibanum': ('680476', 4.0, 19.0, 260, 5200, 10, 0.6),  # a wooden wick, ticking and spitting as resin does
    'lantern_river': ('651861', 9.6, 22.4, 55, 620, 6, 0.5),  # a flame that laps and drowns
}
# name: (source, from s, to s, high-pass, low-pass, seconds, a grain's least and most s, the share of the stillest grains it is drawn from)
WEAVES = {
    'lantern_petrol': ('479302', 15.0, 27.5, 140, 2400, 11, 0.4, 0.9, 0.5),  # a gas torch: a thin fierce rush
    'lantern_dothur': ('387924', 1.5, 19.0, 45, 420, 13, 0.6, 1.3, 0.8),  # a great fire, a long way down
}


def round_of(x: np.ndarray, a: float, b: float, lo: float, hi: float, down: float, cross: float) -> np.ndarray:
    y = band(x[int(a * RATE): int((b + cross) * RATE)], lo, hi)
    y = quiet(y, stillest(y, 0.25), down)
    n = int(cross * RATE)
    out = y[: len(y) - n].copy()
    ramp = np.sin(np.linspace(0, np.pi / 2, n))
    out[:n] = out[:n] * ramp + y[len(y) - n:] * ramp[::-1]
    top = np.sqrt((out ** 2).mean()) * 7  # (one snap in a loop is known again each time round)
    return levelled(np.tanh(out / top) * top)


def main() -> None:
    args = sys.argv[1:]
    measure = '--measure' in args
    to = args[args.index('--to') + 1] if '--to' in args else ROOT
    names = [a for i, a in enumerate(args) if i and not a.startswith('--') and args[i - 1] != '--to']
    cache: dict[str, np.ndarray] = {}

    def raw(sid: str) -> np.ndarray:
        if sid not in cache:
            cache[sid] = load(os.path.join(args[0], f'{sid}.mp3'))
        return cache[sid]

    def done(kind: str, name: str, y: np.ndarray) -> None:
        y = y * min(1, 10 ** (PEAK / 20) / np.abs(y).max())
        s = np.abs(np.fft.rfft(y * np.hanning(len(y))))
        f = np.fft.rfftfreq(len(y), 1 / RATE)
        print(f'{name}: {len(y) / RATE:.2f} s, rms {20 * np.log10(np.sqrt((y ** 2).mean())):.1f} dB, centroid {(s * f).sum() / s.sum():.0f} Hz')
        if not measure:
            os.makedirs(os.path.join(to, kind), exist_ok=True)
            write_mp3(y, os.path.join(to, kind, f'{name}.mp3'))

    def wanted(name: str) -> bool:
        return not names or name in names

    for name, (length, lo, hi, fade, down, rate, takes) in SHOTS.items():
        if wanted(name):
            for k, (sid, at, *own) in enumerate(takes):
                done('sfx', f'{name}{k + 1}', shot(name, raw(sid), at, own[0] if own else length, lo, hi, fade, down, rate))
    for name, (sid, *w) in ROUNDS.items():
        if wanted(name):
            done('amb', name, round_of(raw(sid), *w))
    for k, (name, (sid, *w)) in enumerate(WEAVES.items()):
        if wanted(name):
            done('amb', name, weave(raw(sid), *w, np.random.default_rng(300 + k)))
    if not measure:
        print('written; now run python3 tools/audio_levels.py')


if __name__ == '__main__':
    main()
