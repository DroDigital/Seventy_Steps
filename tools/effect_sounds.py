#!/usr/bin/env python3
"""2026-12-31, every sound effect that was made in code, recorded: cuts the ElevenLabs sound effects made for each
(tools/effect_sounds.json: what was asked for, which stretch of which recording is which take, and how loud the recipe it stands for was) into
`public/audio/made/<group>/<what><take>.mp3`, and writes `src/data/effectSets.ts` (how many takes each has, how loud, where a held one turns)
and `public/audio/made/CREDITS.md`.

    python3 -I tools/effect_sounds.py <folder holding the downloads, named by their id: <id>.mp3> [--only ui,hands/coins]
    python3 -I tools/effect_sounds.py --sets          # the two lists alone, from the measures kept in the manifest

(needs `pip install av numpy scipy`). Most were asked for as a row of the same small sound done several times over ("seven separate..."), so a
take is a stretch `from`..`to` of a recording. What each is cut by, in the manifest:
  kind    `row` or `one` (heard once) or `loop` (held: its ends crossed into each other, with a margin of itself at either end)
  most    seconds, the longest it may last; `slow`: it gathers and dies away (a long fade); `tail`: it stops dead (a short one)
  peak    seconds from its start to its loudest moment: what is seen waits on it (a weapon's swing)
  bright  dB, the most that what lies over 3 kHz may be of the whole, as the ear weighs it; `low`: Hz, nothing is let past;
          `air`: dB, the most that may lie over 6 kHz, where it is not AIR's; `rate`: a loop is read so many times as fast
  loud    dB, K-weighted, what the code made there was as loud as: the set's gain brings the recording to it, so that nothing in the game's
          mix moved when the code gave way (`trim`: dB more or less, on purpose)
"""
import json
import os
import re
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from scipy.signal import butter, resample_poly, sosfiltfilt

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)  # (-I leaves it out)
from creature_sounds import CEILING, RATE, STEP, envelope, level, load, loudness, write_mp3  # noqa: E402
from place_sounds import soften, turning  # noqa: E402

MANIFEST = os.path.join(HERE, 'effect_sounds.json')
OUT = os.path.join(HERE, '..', 'public', 'audio', 'made')
SETS = os.path.join(HERE, '..', 'src', 'data', 'effectSets.ts')
LOUD = {'once': -15.0, 'held': -24.0}  # dB, K-weighted: over the loudest fifth of a second, or over the whole
SQUASH = 10.0  # dB: the most its peaks are held down to reach that (its set is brought down to what most of it reached, so its takes are of one loudness)


AIR = {'once': -11.0, 'long': -17.0}  # dB of the whole: the most that may lie over 6 kHz, in what is short, and in what lasts a second or is held (a hiss)


def source(folder: str, ident: str) -> str:
    return os.path.join(folder, re.sub('[^A-Za-z0-9]', '', ident) + '.mp3')


def cut(x: np.ndarray, s: dict) -> np.ndarray:
    env = envelope(x)
    first = int(np.argmax(env > (-34 if s.get('slow') else -30)))
    full = int(np.argmax(env > -10))
    a = max(first - 1, full - int((1.6 if s.get('slow') else 0.8) * RATE / STEP), 0)
    b = len(env) - int(np.argmax(env[::-1] > (-42 if s.get('slow') or s['kind'] == 'one' else -36)))
    if s.get('peak'):  # the swing's fastest moment falls where the blow's frames look for it
        a = max(0, int(np.argmax(env)) - int(s['peak'] * RATE / STEP))
    long = (b - a) * STEP > s['most'] * RATE
    b = min(b, a + int(s['most'] * RATE / STEP))
    y = x[a * STEP: b * STEP].copy()
    up = min(len(y) // 4, int((0.03 if s.get('slow') else 0.002) * RATE))
    fade = 0.02 if s.get('tail') else 0.9 if s.get('slow') else 0.3 * s['most'] if long else 0.04
    down = min(int(len(y) * 0.6), int(fade * RATE))
    y[:up] *= np.linspace(0, 1, up)
    y[-down:] *= np.cos(np.linspace(0, np.pi / 2, down)) ** 2
    return y


def dulled(x: np.ndarray, most: float) -> np.ndarray:
    """x under as gentle a slope as brings what lies over 6 kHz down to `most` of the whole."""
    f = np.fft.rfftfreq(len(x), 1 / RATE)
    z = np.fft.rfft(x)
    y = z
    for hz in np.geomspace(14000, 1500, 24):
        p = np.abs(y) ** 2
        if 10 * np.log10(p[f > 6000].sum() / p.sum() + 1e-12) <= most:
            break
        y = z / (1 + (f / hz) ** 2)
    return np.fft.irfft(y, len(x))


def make(job: tuple[str, str, dict, dict]) -> dict:
    """One take: from the download at `src` to the file at `dest`. Returns what is to be written down of it."""
    src, dest, s, t = job
    x = load(src)
    asked = {} if t.get('seconds') else {'seconds': round(len(x) / RATE * 2) / 2}
    if 'rate' in s:  # a loop, come round often enough to be as long as it was
        x = resample_poly(np.tile(x, int(np.ceil(s['rate']))), 10, round(10 * s['rate']))
    if 'from' in t:
        x = x[max(0, int((t['from'] - 0.01) * RATE)): int((t['to'] + 0.03) * RATE)]
    x = np.concatenate([np.zeros(STEP), x, np.zeros(STEP)])
    x = sosfiltfilt(butter(2, 32, 'highpass', fs=RATE, output='sos'), x, padlen=min(len(x) - 1, 400))
    if s.get('low'):
        x = sosfiltfilt(butter(1, s['low'], 'lowpass', fs=RATE, output='sos'), x)
    x, softened = soften(x, s.get('bright', 0.0))
    x = dulled(x, s.get('air', AIR['long' if s['kind'] == 'loop' or s['most'] >= 1 else 'once']))
    if s['kind'] == 'loop':
        y, a, b = turning(x, 'bed')
        y = level(y, LOUD['held'], 4.0, True)
        write_mp3(y, dest)
        return {'length': round(len(y) / RATE, 2), 'loud': round(loudness(y, True), 1), 'turn': [round(a, 4), round(b, 4)], **asked}
    y = level(cut(x, s), LOUD['once'], SQUASH)
    if 'aim' in s:
        y = y * min(1.0, 10 ** ((s['aim'] - loudness(y)) / 20))  # (turned down as it is: levelled anew to less, a sharp sound falls short of that too)
    y = np.concatenate([y, np.zeros(int(0.01 * RATE))])
    write_mp3(y, dest)
    power = np.abs(np.fft.rfft(y)) ** 2
    f = np.fft.rfftfreq(len(y), 1 / RATE)
    return {'length': round(len(y) / RATE, 2), 'loud': round(loudness(y), 1), 'hz': int((power * f).sum() / power.sum()), **({'softened': softened} if softened else {}), **asked}


def gain_of(s: dict) -> float:
    return 10 ** ((s['loud'] + s.get('trim', 0) - float(np.mean([t['loud'] for t in s['takes']]))) / 20)


def write_sets(sounds: dict) -> None:
    lines = [
        '/**',
        ' * The recordings that sound where the code made a sound of its own (2026-12-31; made with ElevenLabs sound effects, cut and levelled by',
        ' * tools/effect_sounds.py, which writes this file: run it again, do not edit). What stands for which recipe is data/recordedAs.ts; the files',
        ' * are public/audio/made/<group>/<what><take>.mp3, played by render/audio/effects.ts (heard once) and render/audio/held.ts (held). Data only.',
        ' */',
        '',
        'export interface EffectSet {',
        '  takes: number; // how many recordings of it there are',
        '  gain: number; // brings it to the level of what the code made there',
        '  loop?: readonly (readonly [from: number, to: number])[]; // seconds, by take: held, turning between these',
        '}',
        '',
        'export const EFFECT_SETS = {',
    ]
    for key, s in sounds.items():
        turn = ', loop: [' + ', '.join(f"[{t['turn'][0]}, {t['turn'][1]}]" for t in s['takes']) + ']' if s['kind'] == 'loop' else ''
        lines.append(f"  '{key}': {{ takes: {len(s['takes'])}, gain: {gain_of(s):.4g}{turn} }},")
    lines += [
        '} as const satisfies Readonly<Record<string, EffectSet>>;',
        '',
        'export type EffectId = keyof typeof EFFECT_SETS;',
        '',
    ]
    with open(SETS, 'w') as fh:
        fh.write('\n'.join(lines))


def write_credits(sounds: dict) -> None:
    lines = [
        '# What the code made of oscillators and noise, recorded',
        '',
        "Made with ElevenLabs sound effects on the author's own account (model `eleven_text_to_sound_v3`), not found: each row says what was asked for,",
        'the length asked for, which stretch of it the take is, and the day. Cut, softened and levelled by `tools/effect_sounds.py` (mono MP3, 44.1 kHz,',
        '96 kbps). What each is for: `docs/SOUND.md`. The recordings they stand beside are credited in `../CREDITS.md`.',
        '',
        '| File | Made with | Asked for | Date |',
        '| --- | --- | --- | --- |',
    ]
    for key, s in sounds.items():
        for i, t in enumerate(s['takes']):
            part = f", {t['from']:.2f} to {t['to']:.2f} s" if 'from' in t else (', loop' + (f", {s['rate']:g} times as fast" if 'rate' in s else '')) if s['kind'] == 'loop' else ''
            lines.append(f"| `made/{key}{i + 1}.mp3` | ElevenLabs sound effects ({t['seconds']:g} s{part}) | {t['prompt']} | {t['date']} |")
    with open(os.path.join(OUT, 'CREDITS.md'), 'w') as fh:
        fh.write('\n'.join(lines) + '\n')


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    with open(MANIFEST) as fh:
        book = json.load(fh)
    sounds = book['sounds']
    if '--sets' not in sys.argv:
        if not args:
            sys.exit(__doc__)
        only = set(args[1].split(',')) if '--only' in sys.argv else None
        jobs, takes = [], []
        for key, s in sounds.items():
            if only and key not in only and key.split('/')[0] not in only:
                continue
            os.makedirs(os.path.dirname(os.path.join(OUT, key)), exist_ok=True)
            for i, t in enumerate(s['takes']):
                jobs.append((source(args[0], t['id']), os.path.join(OUT, f'{key}{i + 1}.mp3'), {k: v for k, v in s.items() if k != 'takes'}, t))
                takes.append(t)
        with ProcessPoolExecutor() as pool:
            def run(which: list[int]) -> None:
                for i, made in zip(which, pool.map(make, [jobs[i] for i in which], chunksize=8)):
                    for k in ('softened', 'turn'):
                        takes[i].pop(k, None)
                    takes[i].update(made)

            run(list(range(len(jobs))))
            again = []  # a sharp little sound cannot be brought up to the level without crushing it: its set is brought down to what most of it reached
            for key, s in sounds.items():
                mine = [i for i, t in enumerate(takes) if any(t is u for u in s['takes'])]
                if not mine or s['kind'] == 'loop':
                    continue
                heard = [takes[i]['loud'] for i in mine]
                aim = min(float(np.percentile(heard, 25)), min(heard) + 2.0)  # (and no take is left far under the others)
                for i in mine:
                    if takes[i]['loud'] > aim + 0.7:
                        jobs[i][2]['aim'] = aim
                        again.append(i)
            run(again)
        wanted = {f'{key}{i + 1}.mp3' for key, s in sounds.items() for i in range(len(s['takes']))}
        for group in os.listdir(OUT):
            home = os.path.join(OUT, group)
            for f in os.listdir(home) if os.path.isdir(home) else []:
                if f'{group}/{f}' not in wanted:
                    os.remove(os.path.join(home, f))  # (a take no longer kept)
        with open(MANIFEST, 'w') as fh:
            json.dump(book, fh, indent=1, ensure_ascii=False)
            fh.write('\n')
        print(len(jobs), 'files')
    write_sets(sounds)
    write_credits(sounds)
    print(len(sounds), 'sounds')


if __name__ == '__main__':
    main()
