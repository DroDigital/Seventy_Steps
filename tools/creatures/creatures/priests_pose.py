"""
What the priests' clips are keyed with (docs/creature_models/nasht_kaman_thah.md, Phase 21c): the pose they are carried in, a man's keys told without his
letter (`of`), his hands put in his sleeves or taken out, and his feet, which stay on the ground they were set on however he turns.
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin

import numpy as np

from keykit import Channels
from priests_plan import FACES, J, MEN, STANDS, side
from rig import qrot, quat

_BUILD = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'build', 'game.json')))
GAME = _BUILD.get('nasht_kaman_thah', _BUILD)
MOVES = GAME['moves']

SPAN = {'n': 0.098, 'k': 0.135}  # how far out from his middle each foot stands
SLEEVED = {  # his hands in his sleeves: each wrist in his own frame, its elbow's way, its hand's turn on the forearm, the fingers shut a little
    'n': {'handL': (0.048, 1.108, 0.220), 'handR': (-0.044, 1.075, 0.234), 'elbowL': (0.95, -0.25, 0.10), 'elbowR': (-0.95, -0.25, 0.10),
          'wristL': (0.0, 0.0, 26.0), 'wristR': (0.0, 0.0, 26.0), 'curlL': (22.0,), 'curlR': (26.0,), 'dropL': (0.25,), 'dropR': (0.25,)},
    'k': {'handL': (0.070, 1.050, 0.352), 'handR': (-0.068, 1.082, 0.334), 'elbowL': (0.95, 0.12, 0.30), 'elbowR': (-0.95, 0.08, 0.28),
          'wristL': (0.0, 0.0, 26.0), 'wristR': (0.0, 0.0, 26.0), 'curlL': (26.0,), 'curlR': (22.0,), 'dropL': (0.25,), 'dropR': (0.25,)},
}
TRUNK = ('hips', 'hips_rot', 'spine', 'chest', 'neck', 'head', 'crown', 'jaw', 'clavL', 'clavR', 'sleeveL', 'sleeveR')


def of(m, **keys):
    """Keys of man `m`, told without his letter."""
    return {f'{m}_{k}': np.asarray(v, float) for k, v in keys.items()}


def flat(m, s, out=None, ahead=0.0, toe=9.0, at=(0.0, 0.0), yaw=None):
    """A foot's keys set flat on the ground: so far out from his middle and ahead in his own frame, its toes turned out, for where he is and how he faces."""
    w = 1.0 if s == 'L' else -1.0
    yaw = FACES[m] if yaw is None else yaw
    ankle = side(m, 'ankle', s)
    p = np.array([w * (SPAN[m] if out is None else out), ankle[1], ankle[2] + 0.035 + ahead])
    p = qrot(quat((0.0, 1.0, 0.0), yaw), p) + STANDS[m] + [at[0], 0.0, at[1]]
    return {f'{m}_foot{s}': p, f'{m}_foot{s}_rot': np.array([0.0, yaw + w * toe, 0.0]), f'{m}_toe{s}': np.zeros(1)}


def stood():
    """Every channel at the pose they are carried in."""
    b = Channels()
    for m in MEN:
        b.update(of(m, at=(0.0, 0.0), yaw=(FACES[m],), hips=(0.0, -0.012, 0.0), **{n: (0.0, 0.0, 0.0) for n in TRUNK if n != 'hips'}))
        b.update(of(m, **SLEEVED[m]))
        b.update(flat(m, 'L', ahead=0.030 if m == 'n' else -0.020))
        b.update(flat(m, 'R', ahead=-0.025 if m == 'n' else 0.035))
        for s in 'LR':
            b.update(of(m, **{f'thumb{s}': (10.0,), f'spread{s}': (0.0,), f'ride{s}': (1.0,), f'knee{s}': (0.10 if s == 'L' else -0.10, 0.0, 1.0)}))
    b.update(of('n', spine=(2.0, 0.0, 0.0), chest=(3.0, 0.0, 0.0), neck=(3.0, -4.0, 0.0), head=(-4.0, -4.0, -1.0)))  # (each a little toward the other, the
    b.update(of('k', spine=(3.0, 0.0, 0.0), chest=(5.0, 0.0, 0.0), neck=(5.0, 4.0, 0.0), head=(-7.0, 5.0, 1.5)))  # elder stooped a little more)
    return b


def posed(sk, keys):
    """The whole of the carried pose with these keys laid over it, solved: (their rig, for where a man's forearms came to)."""
    import nasht_kaman_thah as mod
    ch = stood()
    ch.update({k: np.asarray(v, float) for k, v in keys.items()})
    rig = mod.rig(sk)
    rig.solve(ch)
    return rig


def reach(sk, keys, m, s, at, palm=None, fingers=None, elbow=None, curl=None, thumb=None, spread=None, drop=1.0):
    """`keys` with man `m`'s wrist at `at` (his own frame), out of its sleeve, the palm turned to face `palm` and the fingers along `fingers` as near as
    his wrist can."""
    from priests_rig import faced
    w = 1.0 if s == 'L' else -1.0
    out = dict(keys)
    out.update(of(m, **{'hand' + s: at, 'elbow' + s: (0.80 * w, -0.45, -0.40) if elbow is None else elbow, 'wrist' + s: (0.0, 0.0, 0.0), 'drop' + s: (drop,), 'ride' + s: (0.0,),
                        'curl' + s: (12.0,) if curl is None else (curl,), 'thumb' + s: (6.0,) if thumb is None else (thumb,),
                        'spread' + s: (0.0,) if spread is None else (spread,)}))
    if palm is not None:
        man = posed(sk, out).men[m]
        angles, _ = faced(man.hands[s], man.fore[s], palm, fingers)
        out[f'{m}_wrist{s}'] = angles
    return out


def riding(sk, keys, m, *sides, ahead=0.0):
    """`keys` with man `m`'s hands (or one) in his sleeves; `ahead`, so much off his body as he bows over them."""
    out = {**keys, **sleeved(m, *sides)}
    for s in sides or 'LR':
        out[f'{m}_hand{s}'] = out[f'{m}_hand{s}'] + [0.0, 0.0, ahead]
    return out


def sleeved(m, *sides):
    """His hands (or one of them) in his sleeves, where they go with his breast."""
    keep = sides or ('L', 'R')
    return of(m, **{k: v for k, v in SLEEVED[m].items() if k[-1] in keep}, **{'thumb' + s: (10.0,) for s in keep}, **{'spread' + s: (0.0,) for s in keep}, **{'ride' + s: (1.0,) for s in keep})


def step(c, m, s, start, end, was, to, lift=0.055):
    """Man `m`'s foot stepped from one set of `flat` keys to another over these frames: up heel first, set down flat."""
    foot, rot, toe = (f'{m}_foot{s}', f'{m}_foot{s}_rot', f'{m}_toe{s}')
    a, b, ra, rb = (np.asarray(v, float) for v in (was[foot], to[foot], was[rot], to[rot]))
    span = end - start
    c.key(start, ease='smooth', **{foot: a, rot: ra, toe: (0.0,)})
    c.key(start + 0.25 * span, ease='smooth', **{foot: a + (b - a) * 0.10 + [0.0, 0.45 * lift, 0.0], rot: ra + (rb - ra) * 0.10 + [17.0, 0.0, 0.0], toe: (12.0,)})
    c.key(start + 0.60 * span, ease='smooth', **{foot: a + (b - a) * 0.66 + [0.0, lift, 0.0], rot: ra + (rb - ra) * 0.66 + [9.0, 0.0, 0.0], toe: (-6.0,)})
    c.key(end, ease='smooth', **{foot: b, rot: rb, toe: (0.0,)})


def feet(b, m, *sides):
    """The channels of his feet (or one) in a pose."""
    keep = sides or ('L', 'R')
    return {k: np.asarray(b[k], float) for s in keep for k in (f'{m}_foot{s}', f'{m}_foot{s}_rot', f'{m}_toe{s}')}


def wave(f, period, phase=0.0):
    return sin(2 * pi * (f / period + phase))


def lull(f, period, phase=0.0):
    return 0.5 - 0.5 * cos(2 * pi * (f / period + phase))
