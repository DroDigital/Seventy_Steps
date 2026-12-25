"""
The Elder Shoggoth as jelly (docs/creature_models/shoggoth.md, "Rework, 2026-12-19"; the author: "the Shoggoth should consistently
resemble a gelatinous mass, as depicted in the reference images, rather than appearing rigid ... the existing tentacles should be
modified to appear more natural, dynamic, and varied"). Clip layers laid over the keys of shoggoth_boss_clips.py:

- `jelly`: the upper mass lags its core and overshoots it, a damped spring on the core's lean (its turn, and its shove taken as a
  lean over the planted foot), so a heave or a lunge sets the top wobbling after it; the foot slumps the way it leans (`sag_*`), and a
  drop squashes it out (`spread`).
- `ooze`: three lobes of the foot's rim pushed out and drawn in, a wave going round it (`ooze`, `ooze2`).
- `writhe`: a wave down each pod that is out (aim_pod_pose `writhe`), each pod its own speed, length of wave and reach.
- `living_pods`: pods out at rest, each at its own length and pace, feeling about its own resting tip; the others budding and sinking.

None moves a blow's tip off its aim (the writhe spares a pod's tip), and each one-shot clip's layers rise from nothing at its first frame
and fall to nothing at its last, so its ends are the carried pose.
"""

from __future__ import annotations

from math import cos, radians, sin, tau

import numpy as np

import shoggoth_boss_body as bd

PERIOD = 50.0  # frames: the mass's wobble (about 0.8 s at 60 Hz, a body over 6 m tall)
DAMPING = 0.22  # of the critical: two or three wobbles before it settles
OVER = 3.0  # metres from the foot to where a shove of the core is taken as a lean
LAG = (0.75, 0.55)  # the lag laid on the chest and on the crown (the crown rides the chest: 1.3 of it at the top)
MOST = 16.0  # degrees of lag at most, either way
EASE = 12  # frames over which a one-shot clip's layers rise and fall
# Each pod's writhe: its share of the reach, waves along it, and how fast the wave runs (cycles a second, near enough)
WRITHE = {  # (its share of the reach times its waves at most 0.1: a steeper wave than that zig-zags six bones, and a joint swings past
    # its parent from one frame to the next)
    'podL0': (0.07, 1.2, 0.9), 'podL1': (0.05, 0.8, 0.5), 'podL2': (0.04, 0.7, 0.6), 'podL3': (0.07, 1.1, 0.8),
    'podL4': (0.08, 1.2, 1.1), 'podL5': (0.06, 1.0, 0.6), 'podR0': (0.07, 1.1, 0.7), 'podR1': (0.08, 1.2, 1.0),
    'podR2': (0.04, 0.8, 0.5), 'podR3': (0.05, 0.9, 0.7), 'podR4': (0.06, 1.2, 0.9), 'podR5': (0.08, 1.3, 1.2),
}
# Each pod's bow when it reaches (up, out), its own (they all bowed alike)
BOWS = {
    'podL0': (0.30, 0.12), 'podL1': (0.14, 0.20), 'podL2': (0.10, 0.08), 'podL3': (0.26, 0.18), 'podL4': (0.32, 0.06),
    'podL5': (0.18, 0.22), 'podR0': (0.24, -0.16), 'podR1': (0.12, -0.08), 'podR2': (0.16, -0.20), 'podR3': (0.28, -0.10),
    'podR4': (0.20, -0.22), 'podR5': (0.34, -0.06),
}
# The pods out at rest: how far out, how much that breathes, and the pace of its feeling about (frames a round). Whips, middling
# arms and fat stubs, about the mass: the five first out were nearly all the whips, and the mass read as wearing thin feelers
RESTING = {'podL0': (0.42, 0.12, 200), 'podL3': (0.30, 0.10, 150), 'podL5': (0.46, 0.10, 210), 'podR2': (0.50, 0.12, 180),
           'podR3': (0.30, 0.08, 170), 'podR5': (0.36, 0.12, 190)}


def _ends(f, frames, loop):
    """1 through a loop; a one-shot clip's layers risen from nothing over EASE frames and fallen to nothing by its last."""
    if loop:
        return 1.0
    a = min(1.0, f / EASE)
    b = min(1.0, max(0.0, (frames - f) / EASE))
    return (a * a * (3 - 2 * a)) * (b * b * (3 - 2 * b))


def _spring(target, loop):
    """A damped spring's lag behind `target` (frames, one value a frame): what it reads less what it follows; a loop's steady round."""
    w = tau / PERIOD
    s, v = float(target[0]), 0.0
    out = np.zeros(len(target))
    for _ in range(4 if loop else 1):
        for g, x in enumerate(target):
            for _ in range(4):
                v += (w * w * (x - s) - 2.0 * DAMPING * w * v) / 4.0
                s += v / 4.0
            out[g] = s
    return out - np.asarray(target, float)


def jelly(clip):
    """The layer: the top's lag and overshoot, the foot's slump and squash (lay it after the keys' own layers, before the swells)."""
    made = {}

    def drive():
        me = clip.layers.index(layer)
        kept = clip.layers
        clip.layers = kept[:me]
        frames = clip.frames if clip.loop else clip.frames + 1
        rows = [clip.at(g) for g in range(frames)]
        clip.layers = kept
        turn = np.array([np.asarray(r.get('core', np.zeros(3)), float) for r in rows])
        shove = np.array([np.asarray(r.get('core_at', np.zeros(3)), float) for r in rows])
        lean = np.stack([turn[:, 0] + np.degrees(np.arctan(shove[:, 2] / OVER)), turn[:, 1],
                         turn[:, 2] - np.degrees(np.arctan(shove[:, 0] / OVER))], 1)
        lag = np.clip(np.stack([_spring(lean[:, k], clip.loop) for k in range(3)], 1), -MOST, MOST)
        drop = _spring(shove[:, 1], clip.loop)
        made.update(lean=lean, lag=lag, drop=drop)

    def layer(f, ch):
        if not made:
            drive()
        g = int(round(f)) % len(made['lag'])
        ease = _ends(f, clip.frames, clip.loop)
        lag, lean = made['lag'][g] * ease, made['lean'][g]
        ch.add('chest', lag * LAG[0])
        ch.add('crown', lag * LAG[1])
        ch.add('morph_spread', float(np.clip(-1.6 * made['drop'][g] * ease, -0.2, 0.3)))
        ch.add('morph_sag_z', float(np.clip(0.9 * sin(radians(lean[0] + lag[0])), -1.0, 1.0)))
        ch.add('morph_sag_x', float(np.clip(-0.9 * sin(radians(lean[2] + lag[2])), -1.0, 1.0)))

    return layer


def ooze(clip, rounds: int, amp: float = 0.7):
    """The foot's rim oozing round: its three lobes go `rounds` times round in the clip's frames."""
    def layer(f, ch):
        a = tau * rounds * f / clip.frames
        k = amp * _ends(f, clip.frames, clip.loop)
        ch.add('morph_ooze', k * sin(a))
        ch.add('morph_ooze2', k * cos(a))
    return layer


def writhe(clip, amp: float = 1.0):
    """Each pod's wave down it, at its own pace (a loop's pods go whole rounds in it); `amp` scales them all."""
    def layer(f, ch):
        ease = _ends(f, clip.frames, clip.loop) * amp
        for i, sp in enumerate(bd.POD_SPECS):
            share, waves, pace = WRITHE[sp['part']]
            rounds = max(1, round(pace * clip.frames / 60.0)) if clip.loop else pace * clip.frames / 60.0
            ch[f"{sp['part']}_writhe"] = np.array([share * ease, tau * rounds * f / clip.frames + 1.7 * i, waves])
    return layer


def living_pods(clip, out: float = 1.0):
    """Pods out at rest, feeling about their resting tips, and the rest budding and sinking at their roots (an idle's, a walk's)."""
    def layer(f, ch):
        for i, sp in enumerate(bd.POD_SPECS):
            name = sp['part']
            if name in RESTING:
                reach, breath, pace = RESTING[name]
                rounds = max(1, round(clip.frames / pace))
                a = tau * rounds * f / clip.frames + 1.3 * i
                ch[f'{name}_ext'] = np.array([out * (reach + breath * sin(a))])
                tip = np.asarray(sp['joints'][-1], float)
                ch[f'{name}_aim'] = tip + np.array([0.45 * sin(a + 0.7) * (1 if 'L' in name else -1), 0.35 * sin(2 * a), 0.40 * cos(a)])
            else:
                u = 0.5 + 0.5 * sin(tau * f / clip.frames + i * tau / len(bd.POD_SPECS))
                ch[f'{name}_ext'] = np.array([0.05 + 0.07 * u ** 3])
    return layer


def bows():
    """Each pod's own bow, for the carried pose."""
    return {f'{name}_bow': np.array(b) for name, b in BOWS.items()}

