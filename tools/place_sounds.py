#!/usr/bin/env python3
"""2026-12-28, what the dungeons, the boss halls and the open arenas sound of: cuts the ElevenLabs sound effects made for each
(tools/place_sounds.json: what was asked for, how long, of which kind, and which takes were kept) into
`public/audio/places/<whose>/<what><take>.mp3`, and writes `src/data/placeSets.ts` (how many takes each has, how loud, where a held one
turns) and `public/audio/places/CREDITS.md`.

    python3 -I tools/place_sounds.py <folder holding the downloads, named by their id: <id>.mp3 or <id>.wav> [--only dr_munoz,shared,slumber/gulf]
    python3 -I tools/place_sounds.py --sets          # the two lists alone, from the measures kept in the manifest

(needs `pip install av numpy scipy`). A `bed` and a `roused` bed (a place's air), and a `loop` (a thing that sounds where it stands) are
held: evened a little, softened at the top where they are bright enough to weary, their ends crossed into each other, and written with a
margin of themselves at either end, so that the turn (`PlaceSet.loop`) is clean whatever an MP3's decoder adds or leaves out. The rest
(`one`, `step`, `wake`, `end`) are cut to where they begin and fade as they end. All of a sort are brought to one loudness (K-weighted: a
held one over its whole length, the others over their loudest fifth of a second), their peaks under -1.5 dBFS, so that a gain in the tables
of src/data/places means the same whatever it stands beside. A take may have a `rate`
(run slower, it is larger and darker: bronze bells came out at 10 kHz) and a `bright` of its own (dB: the most that what lies over 3 kHz
may be of the whole).
"""
import json
import os
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from scipy.ndimage import uniform_filter1d
from scipy.signal import butter, resample_poly, sosfiltfilt

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)  # (-I leaves it out)
from creature_sounds import MARGIN, RATE, STEP, body, dehiss, envelope, level, load, loudness, path, write_mp3  # noqa: E402

MANIFEST = os.path.join(HERE, 'place_sounds.json')
OUT = os.path.join(HERE, '..', 'public', 'audio', 'places')
SETS = os.path.join(HERE, '..', 'src', 'data', 'placeSets.ts')
HELD = ('bed', 'roused', 'loop')
LOUD = {'held': -24.0, 'heard': -15.0}
GAIN = {'bed': 0.3, 'roused': 0.42, 'loop': 0.6, 'one': 0.8, 'step': 0.7, 'wake': 0.9, 'end': 0.9}  # by kind, unless the sound says its own
BOTTOM = {'bed': 30, 'roused': 30, 'loop': 36, 'one': 36, 'step': 36, 'wake': 28, 'end': 28}  # Hz: under it nothing is heard, and it eats the headroom
CROSS = {'bed': 1.2, 'roused': 1.2, 'loop': 0.3}  # seconds over which a held one's ends cross
EVEN = {'bed': (3.0, 0.4), 'roused': (3.0, 0.3), 'loop': (1.6, 0.35)}  # seconds, and how far its swells are drawn together: it still breathes
BRIGHT = {'bed': -13.0, 'roused': -11.0, 'loop': -8.0}  # dB: the most that what lies over 3 kHz may be of the whole, as the ear weighs it: more, and an air is a hiss (a sound may ask for less in the manifest: `bright`)
LEAD = {'one': 0.05, 'step': 0.02, 'wake': 0.08, 'end': 0.08}  # seconds kept before the sound is in full
SQUASH = {'bed': 3.0, 'roused': 3.0, 'loop': 9.0, 'one': 7.0, 'step': 7.0, 'wake': 7.0, 'end': 7.0}  # dB: the most its peaks are held down to reach its loudness (a held thing may be all ticks: eggs, frost)
FADE = {'one': 0.35, 'step': 0.12, 'wake': 1.1, 'end': 1.6}  # seconds of a tail let go


def a_weight(f: np.ndarray) -> np.ndarray:
    f2 = np.maximum(f, 1.0) ** 2
    return 1.2589 * (12194 ** 2 * f2 ** 2) / ((f2 + 20.6 ** 2) * np.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194 ** 2))


def soften(x: np.ndarray, most: float) -> tuple[np.ndarray, float]:
    """What lies over 3 kHz let down until it is no more than `most` of the whole; and by how many dB it was."""
    z = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / RATE)
    p = (np.abs(z) * a_weight(f)) ** 2
    over = f > 3000
    share = 10 * np.log10(p[over].sum() / max(p.sum(), 1e-12) + 1e-12)
    if share <= most:
        return x, 0.0
    down = min(18.0, share - most + 2)  # (what is let down no longer counts in the whole either)
    slope = 1 / (1 + (f / 2200.0) ** 4)
    k = slope + (1 - slope) * 10 ** (-down / 20)
    return np.fft.irfft(z * k, len(x)), round(down, 1)


def turning(x: np.ndarray, kind: str) -> tuple[np.ndarray, float, float]:
    """x as a held sound: evened, its ends crossed, a margin of itself at either end; and where it turns."""
    env = envelope(x)
    live = np.nonzero(env > -50)[0]
    x = x[live[0] * STEP: (live[-1] + 1) * STEP]
    over, by = EVEN[kind]
    slow = np.sqrt(np.maximum(uniform_filter1d(x ** 2, int(over * RATE), mode='wrap'), 0)) + 1e-6
    x = x * np.clip((np.median(slow) / slow) ** by, 0.4, 2.0)
    f = int(min(CROSS[kind], len(x) / RATE / 6) * RATE)
    n = len(x) - f
    t = np.linspace(0, np.pi / 2, f)
    y = x[:n].copy()
    y[:f] = x[:f] * np.sin(t) + x[n: n + f] * np.cos(t)
    m = int(MARGIN * RATE)
    return np.concatenate([y[-m:], y, y[:m]]), MARGIN, MARGIN + n / RATE


def cut(x: np.ndarray, kind: str, most: float) -> np.ndarray:
    env = envelope(x)
    under = float(np.percentile(env, 10)) + 5
    first = int(np.argmax(env > -34))
    full = int(np.argmax(env > (-14 if kind in ('wake', 'end') else -9)))
    slow = 1.4 if kind in ('wake', 'end') else 0.5  # what gathers before it breaks is part of it, so long as it does not keep the ear waiting
    a = max(first - 2, full - int(max(LEAD[kind], slow) * RATE / STEP), 0)
    b = len(env) - int(np.argmax(env[::-1] > min(-26, max(-50, under))))
    b = min(b, a + int(most * RATE / STEP))
    y = x[a * STEP: b * STEP].copy()
    up = int((0.03 if first <= 1 else 0.008) * RATE)
    down = min(len(y) // 2, int(FADE[kind] * RATE))
    y[:up] *= np.linspace(0, 1, up)
    y[-down:] *= np.cos(np.linspace(0, np.pi / 2, down)) ** 2
    return y


def make(job: tuple[str, str, str, float, float, float]) -> dict:
    """One take: from the download at `src` to the file at `dest`. Returns what is to be written down of it."""
    src, dest, kind, seconds, bright, rate = job
    x = sosfiltfilt(butter(2, BOTTOM[kind], 'highpass', fs=RATE, output='sos'), load(src))
    if rate < 1:
        x = resample_poly(x, 100, round(100 * rate))
    x, softened = soften(x, bright)
    top = {'softened': softened} if softened else {}
    if kind in HELD:
        y, a, b = turning(x, kind)
        y = level(y, LOUD['held'], SQUASH[kind], True)
        write_mp3(y, dest)
        made = {'length': round(len(y) / RATE, 2), 'loud': round(loudness(y, True), 1), 'turn': [round(a, 4), round(b, 4)]}
        return {**made, **top}
    y = cut(dehiss(x) if kind in ('one', 'step') else x, kind, min(seconds / rate, seconds * 1.8) + 0.2)
    y = level(body(y, 0.12) if kind in ('one', 'step') else y, LOUD['heard'], SQUASH[kind])
    write_mp3(y, dest)
    return {'length': round(len(y) / RATE, 2), 'loud': round(loudness(y), 1), **top}


def write_sets(who: dict) -> None:
    lines = [
        '/**',
        " * The recordings of the dungeons, the horrors' halls and the open arenas (2026-12-28; made with ElevenLabs sound effects, cut and levelled by",
        ' * tools/place_sounds.py, which writes this file: run it again, do not edit). By whose they are (a dungeon, a horror whose hall or arena it is, or',
        ' * `shared` between places), then by what they are. What is heard where, and how loud, is data/places/; the files are',
        ' * public/audio/places/<whose>/<what><take>.mp3, fetched only while the investigator is there (render/audio/atm/places.ts). Data only.',
        ' */',
        '',
        'export interface PlaceSet {',
        '  takes: number; // how many recordings of it there are',
        '  gain: number;',
        '  loop?: readonly [from: number, to: number]; // seconds: held, turning between these',
        '}',
        '',
        'export const PLACE_SETS = {',
    ]
    for w, sounds in who.items():
        lines.append(f'  {w}: {{')
        for what, s in sounds.items():
            takes = s.get('takes', [])
            gain = min(1, s.get('gain', GAIN[s['kind']]) * 10 ** (s.get('trim', 0) / 20))
            turn = ''
            if s['kind'] in HELD:
                a, b = takes[0]['turn'] if takes and 'turn' in takes[0] else (MARGIN, s['seconds'] - MARGIN)
                turn = f', loop: [{a}, {b}]'
            lines.append(f'    {what}: {{ takes: {max(1, len(takes))}, gain: {gain:.2f}{turn} }},')
        lines.append('  },')
    lines += [
        '} as const satisfies Readonly<Record<string, Readonly<Record<string, PlaceSet>>>>;',
        '',
        'export type PlaceWithSets = keyof typeof PLACE_SETS;',
        '/** `<whose>/<what>` */',
        'export type PlaceSoundId = { [W in PlaceWithSets]: `${W}/${keyof (typeof PLACE_SETS)[W] & string}` }[PlaceWithSets];',
        '',
    ]
    with open(SETS, 'w') as fh:
        fh.write('\n'.join(lines))


def write_credits(who: dict) -> None:
    lines = [
        "# What the dungeons, the boss halls and the open arenas sound of",
        '',
        "Made with ElevenLabs sound effects on the author's own account (model `eleven_text_to_sound_v3`, prompt influence 0.5), not found: each row says what",
        'was asked for, the length asked for, whether it was asked for as a loop, and the day. Cut, cleaned and levelled by `tools/place_sounds.py` (mono MP3,',
        '44.1 kHz, 96 kbps). What each is for: `docs/PLACE_SOUND.md`. The shared recordings they stand beside are credited in `../CREDITS.md`.',
        '',
        '| File | Made with | Asked for | Date |',
        '| --- | --- | --- | --- |',
    ]
    for w, sounds in who.items():
        for what, s in sounds.items():
            for i, t in enumerate(s.get('takes', [])):
                asked = f"{t.get('seconds', s['seconds'])} s" + (', loop' if s['kind'] in HELD else '')
                lines.append(f"| `places/{w}/{what}{i + 1}.mp3` | ElevenLabs sound effects ({asked}) | {t.get('prompt', s['prompt'])} | {t['date']} |")
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, 'CREDITS.md'), 'w') as fh:
        fh.write('\n'.join(lines) + '\n')


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    with open(MANIFEST) as fh:
        book = json.load(fh)
    who = book['who']
    if '--sets' not in sys.argv:
        if not args:
            sys.exit(__doc__)
        only = set(args[1].split(',')) if '--only' in sys.argv else None
        jobs, takes = [], []
        for w, sounds in who.items():
            if only and w not in only and not any(o.startswith(f'{w}/') for o in only):
                continue
            os.makedirs(os.path.join(OUT, w), exist_ok=True)
            for what, s in sounds.items():
                if only and w not in only and f'{w}/{what}' not in only:
                    continue  # (one sound of a place: the downloads of the rest are not wanted for it)
                for i, t in enumerate(s.get('takes', [])):
                    jobs.append((path(args[0], t['id']), os.path.join(OUT, w, f'{what}{i + 1}.mp3'), s['kind'], t.get('seconds', s['seconds']), t.get('bright', s.get('bright', BRIGHT.get(s['kind'], 0.0))), t.get('rate', 1.0)))
                    takes.append(t)
        with ProcessPoolExecutor() as pool:
            for t, made in zip(takes, pool.map(make, jobs, chunksize=4)):
                t.pop('softened', None)
                t.update(made)
        wanted = {os.path.join(w, f'{what}{i + 1}.mp3') for w, sounds in who.items() for what, s in sounds.items() for i in range(len(s.get('takes', [])))}
        for w in os.listdir(OUT):
            home = os.path.join(OUT, w)
            for f in os.listdir(home) if os.path.isdir(home) else []:
                if os.path.join(w, f) not in wanted:
                    os.remove(os.path.join(home, f))
        with open(MANIFEST, 'w') as fh:
            json.dump(book, fh, indent=1, ensure_ascii=False)
            fh.write('\n')
        print(len(jobs), 'files')
    write_sets(who)
    write_credits(who)


if __name__ == '__main__':
    main()
