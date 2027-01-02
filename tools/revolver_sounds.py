#!/usr/bin/env python3
"""The revolver's shot (2027-01-01; docs/SOUND.md "Hits and blows"; asked: "record a new revolver sound because the new one doesn't even sound like a
real revolver shot"): cuts whole gunshots made with ElevenLabs sound effects into public/audio/sfx/gun_shot* (the shot itself, close) and
gun_<place>* (a shot heard in that place, from behind its first instant: what the moor, the trees, the street, the room, the cellar, the cave give back).

    python3 -I tools/revolver_sounds.py <folder holding the downloads, each with its id in its name> [--to <folder>]

(needs `pip install av numpy scipy`). A shot is not cut as the small sounds are (tools/effect_sounds.py): its top end is its crack and its first
milliseconds are its force, so neither is held down. What is done to one: it begins on its blast, its first hundredth of a second stands out a
little, and where the recording is thin its low end is lifted to a big revolver's. Writes its rows in public/audio/CREDITS.md too. Run
`python3 tools/audio_levels.py` after it. The small iron (the cock, the rounds, the cases) is tools/impact_sounds.py.
"""
import glob
import os
import re
import sys

import numpy as np
from scipy.signal import butter, sosfiltfilt

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from impact_sounds import PEAK, RATE, ROOT, load, write_mp3  # noqa: E402

DATE = '2027-01-01'
ASKED = {
    'range': 'Single .44 revolver shot at an indoor firing range, close, explosive crack, tight thump, quick decay',
    'field': 'Single gunshot, .38 caliber revolver, close-mic field recording outdoors: razor-sharp explosive crack, heavy low punch, short natural decay',
    'moor': 'Revolver gunshot, single shot, open moorland, long low echo rolling away over the hills',
    'forest': 'Single revolver gunshot in a dense forest, sharp crack, the report rushing and scattering away through the trees',
    'trees': 'Revolver gunshot, single shot, in a forest, echo through the trees',
    'night street': 'Single revolver gunshot in a narrow empty city street at night, sharp crack slapping back and forth between brick house fronts',
    'street': 'Revolver gunshot, single shot, city street, echo off brick buildings',
    'boards': 'Single revolver gunshot inside a small wooden room, deafening crack, tight boxy slap back from the walls',
    'room': 'Revolver gunshot, single shot, in a small wooden room, loud, short',
    'cellar': 'Single revolver gunshot in a stone cellar, explosive crack, hard ringing reverberation off brick vaults',
    'cave': 'Single revolver gunshot in a huge cave, explosive crack, long dark booming echo rolling away through the rock',
}
# Each: seconds, how long it dies away at its end, and its takes (what was asked for, the id of the recording)
SHOT = (0.6, 0.45, [('range', '6rM1LuHEc54uhKvdkXZk'), ('night street', 'ecNBmRqIi6oMQ6I6SsUk'), ('trees', 'J0DelL0unuvVJxin7XIW'), ('forest', 'K3wHxSJeU5siJO7X9WZU'), ('cellar', '8hugh7xDWUJeWFAly3ET')])
PLACES = {
    'gun_open': (3.2, 1.8, [('moor', 'vhnCTM0RY3TOiL4qaPHr'), ('moor', '8XW4c4ZH6iLKpEJhoQ2D'), ('field', 'ntawcpnEuPXnm84kfGWE')]),
    'gun_wood': (2.2, 1.3, [('forest', '3OHgGw91CxMuHxlmea1B'), ('trees', '7uSxQyg67HJOqilv9sZv'), ('forest', '1h8sJFsumyllfbE32Vs5')]),
    'gun_street': (1.9, 1.1, [('night street', 'B4MUkKIF4wYzRIu9DbRN'), ('street', 'FW5MdHKCnmqcYQBhFsBC'), ('street', 'pTnTbjjfPmRx5lkFjJVR')]),
    'gun_room': (0.75, 0.45, [('boards', '17nOWdbbqK7LiqrFRSaj'), ('boards', '4j1S90QN44dcYTpvZNpd'), ('room', 'DTWgnt4jKqmn4DvvfjTQ')]),
    'gun_cellar': (1.8, 1.0, [('cellar', 'fNaRb86qWu1pclrkNS3W'), ('cellar', 'LJMZ0Xxd48yzY797fwFx'), ('cellar', 'a1rlwULGmZyAtwWjDs75')]),
    'gun_cave': (3.8, 2.2, [('cave', 'ab0tRWfTd7qy5AvjCQBh'), ('cave', 'aFFWsKFXap0bP1KQj8dE'), ('cave', '4dhLRnFILmDFQj88cbGU')]),
}
WEIGHT = -7.0  # dB of the whole: how much of a shot's first tenth of a second lies under 200 Hz, at the least
LIFT = 9.0  # dB, the most that low end is lifted for it
SNAP = (0.9, 0.010)  # its first instant over the rest: how much more, and for how long (s)
BEHIND = (0.03, 0.05)  # s: a place's answer comes in over this stretch, behind the shot itself


def filtered(x: np.ndarray, hz: float, kind: str, order: int = 2) -> np.ndarray:
    return sosfiltfilt(butter(order, hz, kind, fs=RATE, output='sos'), x)


def ended(x: np.ndarray, seconds: float, fade: float) -> np.ndarray:
    y = x[: int(seconds * RATE)].copy()
    n = min(len(y), int(fade * RATE))
    y[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2
    return y


def begun(x: np.ndarray) -> np.ndarray:
    """x from its blast on: where it first comes within 12 dB of its height."""
    x = filtered(np.pad(x, (RATE // 20, 0)), 32, 'highpass')
    a = int(np.argmax(np.abs(x) > np.abs(x).max() * 0.25))
    return x[max(0, a - int(0.0008 * RATE)):]


def weighed(x: np.ndarray) -> np.ndarray:
    """x with its low end lifted, if it has too little, until it weighs what a big revolver's does."""
    head = slice(0, RATE // 10)
    deep = filtered(x, 200, 'lowpass')
    for db in np.arange(0, LIFT + 0.1, 0.5):
        y = x + (10 ** (db / 20) - 1) * deep
        s = np.abs(np.fft.rfft(y[head], 16384)) ** 2
        f = np.fft.rfftfreq(16384, 1 / RATE)
        if 10 * np.log10(s[f < 200].sum() / s.sum()) >= WEIGHT:
            break
    return y


def levelled(x: np.ndarray, drive: float) -> np.ndarray:
    x = np.tanh(drive * x / np.abs(x).max())
    return x * 10 ** (PEAK / 20) / np.abs(x).max()


def shot(x: np.ndarray, seconds: float, fade: float) -> np.ndarray:
    y = ended(weighed(begun(x)), seconds, fade)
    t = np.arange(len(y)) / RATE
    y *= 1 + SNAP[0] * np.exp(-t / SNAP[1])
    y[:16] *= np.linspace(0, 1, 16)
    return levelled(y, 1.6)


def answer(x: np.ndarray, seconds: float, fade: float) -> np.ndarray:
    y = ended(begun(x), seconds, fade)
    t = np.arange(len(y)) / RATE
    y *= np.clip((t - BEHIND[0]) / BEHIND[1], 0, 1)
    return levelled(filtered(y, 70, 'highpass'), 1.2)


def main() -> None:
    folder = sys.argv[1]
    to = sys.argv[sys.argv.index('--to') + 1] if '--to' in sys.argv else ROOT
    rows = []
    for name, (seconds, fade, takes) in {'gun_shot': SHOT, **PLACES}.items():
        for k, (asked, ident) in enumerate(takes, 1):
            x = load(glob.glob(os.path.join(folder, f'*{ident}*.mp3'))[0])
            os.makedirs(os.path.join(to, 'sfx'), exist_ok=True)
            write_mp3((shot if name == 'gun_shot' else answer)(x, seconds, fade), os.path.join(to, 'sfx', f'{name}{k}.mp3'))
            what = 'the shot, close' if name == 'gun_shot' else 'what the place gives back of it'
            rows.append(f'| `sfx/{name}{k}.mp3` | ElevenLabs sound effects (Eleven text to sound v3): {what} (`tools/revolver_sounds.py`) | {ASKED[asked]} | {DATE} |')
    if '--to' not in sys.argv:
        path = os.path.join(ROOT, 'CREDITS.md')
        with open(path, encoding='utf8') as fh:
            lines = fh.read().split('\n')
        ours = re.compile(r'\| `sfx/gun_(shot|body|open|wood|street|room|cellar|cave)\d')
        lines = [line for line in lines if not ours.match(line)]
        at = next(i for i, line in enumerate(lines) if 'sfx/gun_cock1.mp3' in line)
        lines[at:at] = rows
        with open(path, 'w', encoding='utf8') as fh:
            fh.write('\n'.join(lines))
    print(f'{len(rows)} written; now run python3 tools/audio_levels.py')


if __name__ == '__main__':
    main()
