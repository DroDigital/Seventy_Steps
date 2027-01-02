#!/usr/bin/env python3
"""2026-12-25, every standard creature its own sounds: cuts the ElevenLabs sound effects made for each (tools/creature_sounds.json: what was
asked for, how long, whether it loops, and which takes were kept) into `public/audio/foes/<creature>/<sound><take>.mp3`, and writes
`src/data/creatureSets.ts` (how many takes each has, how loud, where a loop turns) and `public/audio/foes/CREDITS.md`.

    python3 -I tools/creature_sounds.py <folder holding the downloads, named by their id: <id>.mp3 or <id>.wav> [--only deep_one,ghoul]

(needs `pip install av numpy scipy`). A blow is cut to begin a moment before it is struck, a cry where the throat opens; the hiss a quiet
take came with is taken down, its tail faded, and every take of every creature brought to one loudness (`LOUD`, K-weighted, over its
loudest fifth of a second), its peaks held under -1.5 dBFS. A loop's ends are crossed into each other and it is written with a margin of
itself at either end, so that the turn (`CreatureSet.loop`) is clean whatever an MP3's decoder adds or leaves out. `--only` does those
creatures and leaves the other files as they are; the two lists are written whole all the same, from the measures kept in the manifest.
"""
import json
import os
import sys
from concurrent.futures import ProcessPoolExecutor

import av
import numpy as np
from scipy.ndimage import minimum_filter1d, uniform_filter1d
from scipy.signal import butter, istft, lfilter, resample, sosfiltfilt, stft

HERE = os.path.dirname(os.path.abspath(__file__))
MANIFEST = os.path.join(HERE, 'creature_sounds.json')
OUT = os.path.join(HERE, '..', 'public', 'audio', 'foes')
SETS = os.path.join(HERE, '..', 'src', 'data', 'creatureSets.ts')
RATE = 44100
CEILING = 10 ** (-1.5 / 20)
LOUD = {'one': -15.0, 'loop': -24.0}  # dB, K-weighted: a one-shot's loudest 200 ms, a loop's whole length
SQUASH = {'blow': 10.0, 'cast': 8.0, 'voice': 8.0, 'loop': 3.0}  # dB: the most a take's peaks are held down to reach it (a blow's spike the most: under it is the body)
BODY = {'blow': 0.4, 'cast': 0.25, 'voice': 0.15}  # how far a sound's quieter parts are drawn up toward its loudest (they come as one crack and a whisper of what follows)
LONGEST = {'effort': 0.9, 'hurt': 1.4, 'blow': 1.8, 'alert': 2.6, 'call': 3.2, 'cast': 3.0, 'die': 3.6}  # seconds
LEAD = {'blow': 0.05, 'cast': 0.12, 'voice': 0.14}  # seconds kept before the sound is in full
MARGIN = 0.15  # seconds of itself a loop carries before and after its turn
CROSS = 0.25  # seconds over which a loop's ends cross
STEP = int(0.005 * RATE)


def db(v: float) -> float:
    return 20 * np.log10(max(float(v), 1e-9))


def load(path: str) -> np.ndarray:
    c = av.open(path)
    r = av.AudioResampler(format='flt', layout='mono', rate=RATE)
    parts = [f.to_ndarray().reshape(-1) for fr in c.decode(audio=0) for f in r.resample(fr)]
    parts += [f.to_ndarray().reshape(-1) for f in r.resample(None)]
    c.close()
    return np.concatenate(parts).astype(np.float64)


def weighted(x: np.ndarray) -> np.ndarray:
    """x as the ear weighs it (ITU-R BS.1770: a shelf over 1.7 kHz, and the bottom let go)."""
    out = x
    for kind, gain, q, hz in (('shelf', 4.0, 1 / np.sqrt(2), 1500.0), ('high', 0.0, 0.5, 38.0)):
        a = 10 ** (gain / 40)
        w = 2 * np.pi * hz / RATE
        alpha, c = np.sin(w) / (2 * q), np.cos(w)
        if kind == 'shelf':
            root = 2 * np.sqrt(a) * alpha
            b = [a * ((a + 1) + (a - 1) * c + root), -2 * a * ((a - 1) + (a + 1) * c), a * ((a + 1) + (a - 1) * c - root)]
            d = [(a + 1) - (a - 1) * c + root, 2 * ((a - 1) - (a + 1) * c), (a + 1) - (a - 1) * c - root]
        else:
            b = [(1 + c) / 2, -(1 + c), (1 + c) / 2]
            d = [1 + alpha, -2 * c, 1 - alpha]
        out = lfilter(np.array(b) / d[0], np.array(d) / d[0], out)
    return out


def loudness(x: np.ndarray, whole: bool = False) -> float:
    """dB, K-weighted: over the whole of x, or over its loudest 200 ms."""
    y = weighted(x) ** 2
    if whole:
        return 10 * np.log10(y.mean() + 1e-12)
    n = min(len(y), int(0.2 * RATE))
    sums = np.concatenate([[0.0], np.cumsum(y)])
    return 10 * np.log10((sums[n:] - sums[:-n]).max() / int(0.2 * RATE) + 1e-12)


def envelope(x: np.ndarray) -> np.ndarray:
    """dB under its own loudest, every 5 ms."""
    n = len(x) // STEP
    e = np.sqrt((x[: n * STEP].reshape(n, STEP) ** 2).mean(axis=1))
    e = uniform_filter1d(e, 3)
    return 20 * np.log10(np.maximum(e, 1e-9) / max(e.max(), 1e-9))


def dehiss(x: np.ndarray) -> np.ndarray:
    """What lies under the sound all through it taken down by up to 14 dB, where there is enough of it to hear."""
    env = envelope(x)
    if np.percentile(env, 8) < -46:
        return x
    _, _, z = stft(x, RATE, nperseg=1024, noverlap=768)
    mag = np.abs(z)
    quiet = np.argsort(mag.sum(axis=0))[: max(4, mag.shape[1] // 10)]
    under = mag[:, quiet].mean(axis=1, keepdims=True)
    keep = np.clip(1 - (1.7 * under / np.maximum(mag, 1e-9)) ** 2, 0.2, 1)
    keep = uniform_filter1d(uniform_filter1d(keep, 3, axis=0), 3, axis=1)
    return istft(z * keep, RATE, nperseg=1024, noverlap=768)[1][: len(x)]


def body(x: np.ndarray, by: float) -> np.ndarray:
    """What follows a blow's first crack brought up under it: every level drawn toward the loudest by `by` of the way, and what is under -50 dB let go."""
    env = np.concatenate([envelope(x), [-90.0]])
    for i in range(1, len(env)):
        env[i] = max(env[i], env[i - 1] - 2.0)  # (let go over some 25 ms for each 10 dB: it does not flutter)
    lift = -by * np.maximum(env, -50) + 1.5 * np.minimum(env + 50, 0)
    at = np.arange(len(env)) * STEP
    return x * 10 ** (np.interp(np.arange(len(x)), at, lift) / 20)


def cut(x: np.ndarray, kind: str, sort: str, most: float = 0) -> np.ndarray:
    env = envelope(x)
    under = float(np.percentile(env, 10)) + 5  # what lies under it all
    first = int(np.argmax(env > -30))
    full = int(np.argmax(env > (-6 if sort == 'blow' else -12)))
    a = max(first - 2, full - int(LEAD[sort] * RATE / STEP), 0)
    b = len(env) - int(np.argmax(env[::-1] > min(-20, max(-46, under))))
    if kind in ('hurt', 'effort') or sort == 'blow':  # one cry, one blow: what comes after a silence is another
        hush = 0
        for i in range(a + int(0.25 * RATE / STEP), b):
            hush = hush + 1 if env[i] < min(-28, max(-40, under)) else 0
            if hush * STEP > 0.22 * RATE:
                b = i - hush + int(0.06 * RATE / STEP)
                break
    most = int((most or LONGEST.get(kind, LONGEST[sort] if sort in LONGEST else 3.0)) * RATE / STEP)
    long = b - a > most
    b = min(b, a + most)
    y = x[a * STEP: b * STEP].copy()
    up = int((0.002 if sort == 'blow' else 0.006) * RATE)
    down = min(len(y) // 2, int((0.4 if long else 0.08) * RATE))
    y[:up] *= np.linspace(0, 1, up)
    y[-down:] *= np.cos(np.linspace(0, np.pi / 2, down)) ** 2
    return y


def hold(x: np.ndarray) -> np.ndarray:
    """Its peaks held under the ceiling, a few milliseconds ahead of each."""
    need = np.minimum(1, CEILING / np.maximum(np.abs(x), 1e-9))
    n = int(0.004 * RATE)
    return x * uniform_filter1d(minimum_filter1d(need, 2 * n + 1), n)


def level(x: np.ndarray, to: float, squash: float, whole: bool = False) -> np.ndarray:
    k = 10 ** ((to - loudness(x, whole)) / 20)
    most = CEILING / np.abs(x).max() * 10 ** (squash / 20)
    y = hold(x * min(k, most))
    return y * min(1, CEILING / np.abs(y).max())


def turning(x: np.ndarray) -> tuple[np.ndarray, float, float]:
    """x as a loop: evened, its ends crossed, a margin of itself at either end; and where it turns."""
    env = envelope(x)
    live = np.nonzero(env > -50)[0]
    x = x[live[0] * STEP: (live[-1] + 1) * STEP]
    slow = np.sqrt(uniform_filter1d(x ** 2, int(0.8 * RATE), mode='wrap')) + 1e-6
    x = x * np.clip((np.median(slow) / slow) ** 0.6, 0.35, 2.5)
    f = int(CROSS * RATE)
    n = len(x) - f
    t = np.linspace(0, np.pi / 2, f)
    y = x[:n].copy()
    y[:f] = x[:f] * np.sin(t) + x[n: n + f] * np.cos(t)
    m = int(MARGIN * RATE)
    return np.concatenate([y[-m:], y, y[:m]]), MARGIN, MARGIN + n / RATE


def write_mp3(x: np.ndarray, path: str) -> None:
    out = av.open(path, 'w', format='mp3')
    st = out.add_stream('libmp3lame', rate=RATE, layout='mono')
    st.codec_context.bit_rate = 96000
    x = x.astype(np.float32)
    for i in range(0, len(x), 1152):
        fr = av.AudioFrame.from_ndarray(x[None, i: i + 1152].copy(), format='fltp', layout='mono')
        fr.sample_rate = RATE
        for pkt in st.encode(fr):
            out.mux(pkt)
    for pkt in st.encode(None):
        out.mux(pkt)
    out.close()


def make(job: tuple[str, str, str, str, float, float]) -> dict:
    """One take: from the download at `src` to the file at `dest`. Returns what is to be written down of it."""
    src, dest, kind, sort, slow, most = job  # `slow`: played at this share of its speed, and so much lower; `most`: seconds it may last, where that is more than its kind's
    x = load(src)
    if slow != 1:
        x = resample(x, int(len(x) / slow))
    x = sosfiltfilt(butter(2, 40, 'highpass', fs=RATE, output='sos'), x)
    if sort == 'loop':
        y, a, b = turning(x)
        y = level(y, LOUD['loop'], SQUASH['loop'], True)
        write_mp3(y, dest)
        return {'length': round(len(y) / RATE, 2), 'turn': [round(a, 4), round(b, 4)]}
    y = level(body(cut(dehiss(x), kind, sort, most), BODY[sort]), LOUD['one'], SQUASH[sort])
    write_mp3(y, dest)
    return {'length': round(len(y) / RATE, 2), 'loud': round(loudness(y), 1)}


def path(folder: str, ident: str) -> str:
    for ext in ('wav', 'mp3'):
        p = os.path.join(folder, f'{ident}.{ext}')
        if os.path.exists(p):
            return p
    raise FileNotFoundError(ident)


def write_sets(sounds: dict, gains: dict, size: dict) -> None:
    """`gains`: by sound, else by its kind; `size`: dB more or less for all a creature's sounds, by how great it is."""
    lines = [
        '/**',
        " * The standard creatures' own recordings (2026-12-25; made with ElevenLabs sound effects, cut and levelled by tools/creature_sounds.py, which",
        ' * writes this file: run it again, do not edit). By creature, then by sound: its idle `call`, its `alert` as it turns on the investigator, its cry',
        ' * when `hurt`, as it dies (`die`) and with a blow (`effort`), the `loop` its body makes while it is near, and what its own blows sound like. Which',
        " * blow sounds which, and what of the shared recordings is kept beside them, is data/creatureSounds.ts; the files are public/audio/foes/<creature>/<sound><take>.mp3",
        ' * and are fetched only while such a creature is about (render/audio/creatureVoices.ts). Data only.',
        ' */',
        '',
        'export interface CreatureSet {',
        '  takes: number; // how many recordings of it there are',
        '  gain: number;',
        '  loop?: readonly [from: number, to: number]; // seconds: held, turning between these',
        '}',
        '',
        'export const CREATURE_SETS = {',
    ]
    for who in dict.fromkeys(k.split('.')[0] for k in sounds):
        lines.append(f'  {who}: {{')
        for key, s in sounds.items():
            c, what = key.split('.')
            if c != who:
                continue
            gain = min(1, (gains.get(what) or gains[s['kind']]) * 10 ** ((size.get(who, 0) + s.get('trim', 0)) / 20))
            turn = f", loop: [{s['takes'][0]['turn'][0]}, {s['takes'][0]['turn'][1]}]" if s['kind'] == 'loop' else ''
            lines.append(f"    {what}: {{ takes: {len(s['takes'])}, gain: {gain:.2f}{turn} }},")
        lines.append('  },')
    lines += [
        '} as const satisfies Readonly<Record<string, Readonly<Record<string, CreatureSet>>>>;',
        '',
        'export type CreatureWithSets = keyof typeof CREATURE_SETS;',
        '/** `<creature>.<sound>` */',
        'export type CreatureSetId = { [C in CreatureWithSets]: `${C}.${keyof (typeof CREATURE_SETS)[C] & string}` }[CreatureWithSets];',
        '',
    ]
    with open(SETS, 'w') as fh:
        fh.write('\n'.join(lines))


def write_credits(sounds: dict) -> None:
    lines = [
        "# The standard creatures' own sounds",
        '',
        'Made with ElevenLabs sound effects on the author\'s own account (model `eleven_text_to_sound_v3`, prompt influence 0.5), not found: each row says what was',
        'asked for, the length asked for, whether it was asked for as a loop, and the day. Cut, cleaned and levelled by `tools/creature_sounds.py` (mono MP3, 44.1 kHz, 96 kbps).',
        'The shared recordings they stand beside are credited in `../CREDITS.md`.',
        '',
        '| File | Made with | Asked for | Date |',
        '| --- | --- | --- | --- |',
    ]
    for key, s in sounds.items():
        who, what = key.split('.')
        for i, t in enumerate(s['takes']):
            asked = f"{t['seconds']} s" + (', loop' if s['kind'] == 'loop' else '') + (f", then slowed to {s['slow']:.2f} of its speed" if 'slow' in s else '')
            lines.append(f"| `foes/{who}/{what}{i + 1}.mp3` | ElevenLabs sound effects ({asked}) | {t['prompt']} | {t['date']} |")
    with open(os.path.join(OUT, 'CREDITS.md'), 'w') as fh:
        fh.write('\n'.join(lines) + '\n')


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if not args:
        sys.exit(__doc__)
    folder = args[0]
    only = set(args[1].split(',')) if '--only' in sys.argv else None
    with open(MANIFEST) as fh:
        book = json.load(fh)
    sounds = book['sounds']
    jobs, takes = [], []
    for key, s in sounds.items():
        who, what = key.split('.')
        if only and who not in only:
            continue
        home = os.path.join(OUT, who)
        os.makedirs(home, exist_ok=True)
        sort = s['kind']
        for i, t in enumerate(s['takes']):
            jobs.append((path(folder, t['id']), os.path.join(home, f'{what}{i + 1}.mp3'), what, sort, s.get('slow', 1), s.get('most', 0)))
            takes.append(t)
    with ProcessPoolExecutor() as pool:
        for t, made in zip(takes, pool.map(make, jobs, chunksize=8)):
            t.update(made)
    wanted = {f"{k.replace('.', os.sep)}{i + 1}.mp3" for k, s in sounds.items() for i in range(len(s['takes']))}
    for who in os.listdir(OUT):
        home = os.path.join(OUT, who)
        for f in os.listdir(home) if os.path.isdir(home) else []:
            if os.path.join(who, f) not in wanted:
                os.remove(os.path.join(home, f))
    write_sets(sounds, book['gains'], book['size'])
    write_credits(sounds)
    with open(MANIFEST, 'w') as fh:
        json.dump(book, fh, indent=1, ensure_ascii=False)
        fh.write('\n')
    print(len(jobs), 'files,', len(sounds), 'sounds')


if __name__ == '__main__':
    main()
