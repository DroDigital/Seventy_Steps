"""
Zkauba the Wizard as he is (docs/creature_models/zkauba.md, Phase 19a; "Through the Gates of the Silver Key"): "rugose, partly squamous, and curiously
articulated in a fashion mainly insect-like yet not without a caricaturish resemblance to the human outline", one of the "clawed, tapir-snouted
denizens" of Yaddith. Grey, wrinkled, narrow at every joint, four-armed, for his key is "in his right upper claw"; he goes low and quick, in a "sort
of shuffle", and stops dead between steps, all but the snout. He is what wears the costume of zkauba.py, and stands up out of it at half his strength.

His pieces were made with Tripo AI (public/creatures/models/CREDITS.md) and are put together here: his flesh (zkauba_flesh.py), the arms, claws and
the Silver Key (zkauba_props.py) and the clock (zkauba_clock.py), on the bones of zkauba_eldritch_rig.py.
"""

from __future__ import annotations

import sys
from functools import lru_cache

import numpy as np

import tripo
import zkauba_clock as clock
import zkauba_eldritch_rig as rig_
import zkauba_flesh as flesh
from shelled import Skin, Whole

ID, PLAN, KIND = 'zkauba_eldritch', 'jointed', 'horror'
HEIGHT, RADIUS = 1.83, 0.57
TRIS = (17000, 8200, 3500)
PAGE = 1024
MESHED = True
OWN_MATTER = True  # its page's own colour is what the game tones it from (2026-12-24)
KEYED = ('life', 'blows', 'fall')  # the files his clips are in (zkauba_eldritch_<name>.py)
_POSED, _CLIPS = {}, []


@lru_cache(maxsize=1)
def whole():
    return Whole(rig_.shells())


def skeleton() -> Skin:
    sk = rig_.bones(Skin())
    sk.whole = whole
    return sk


def body():
    return whole().body()


def twins(points, tris):
    return whole().twins(points, tris)


def lighter(level, points, tris, corner_uv, target):
    return whole().lighter(level, points, tris, corner_uv, target)


def clay():
    """A capsule about what each bone holds of the body (build.py reads them as its parts' capsules). The clock has
    none: it is wood, not he, and drawn to nothing about his middle it would take the blows meant for him."""
    sk = skeleton()
    return tripo.clay(sk, sk.body, skip=clock.BONES)


def _at(p):
    return tuple(float(round(v, 4)) for v in p)


def _tip(h):
    return _at(rig_.props.joints(rig_.joints(h)['hand'], rig_.FRAMES[h], rig_.CLAW[h])['f1'][2])


ANCHORS = {
    'head': ('head', _at(flesh.set_on((0.0, 0.70, 0.0)))), 'mouth': ('jaw', _at(flesh.set_on((0.0, 0.24, 0.30)))), 'snout': ('snout5', _at(rig_.snout_at(flesh.LONG))),
    'breast': ('chest', (0.0, 1.26, 0.14)), 'back': ('chest', (0.0, 1.30, -0.16)), 'key': ('key', _at(rig_.KEYAT + 0.085 * rig_.KEYWAY)),
    'clawL': ('f1L2', _tip('L')), 'clawR': ('f1R2', _tip('R')), 'clawLowL': ('f1LL2', _tip('LL')), 'clawLowR': ('f1LR2', _tip('LR')),
    **{'foot' + s: ('foot' + s, _at(rig_.sided(s, 0.160, 0.0, -0.03))) for s in 'LR'}, **{'toe' + s: ('toe' + s, _at(rig_.sided(s, 0.196, 0.0, 0.10))) for s in 'LR'},
    **clock.ANCHORS,
}
PARTS = {
    'trunk': ['root', 'hips', 'spine', 'waist', 'chest'], 'head': ['neck', 'head', 'jaw'], 'snout': list(rig_.TRUNKED),
    **{'arm' + h: [b + h for b in ('clav', 'arm')] for h in 'LR'}, **{'fore' + h: [b + h for b in ('fore', 'carp')] for h in 'LR'}, **{'claw' + h: list(rig_.CLAWED[h]) for h in 'LR'},
    **{'armLow' + s: [b + 'L' + s for b in ('clav', 'arm')] for s in 'LR'}, **{'foreLow' + s: [b + 'L' + s for b in ('fore', 'carp')] for s in 'LR'}, **{'clawLow' + s: list(rig_.CLAWED['L' + s]) for s in 'LR'},
    **{'leg' + s: list(rig_.LEGS[s]) for s in 'LR'}, 'key': ['key'], 'clock': list(clock.BONES),
}
# The sheet: "the two lower arms come away at the middle joint"; and the arm with the key, or no cut from before him would ever take anything (it
# meets an upper claw first). The other shuts the clock's door as he dies, and stays on him.
SEVER = {'foreLowL': 'kill', 'foreLowR': 'kill', 'foreR': 'kill'}
STRIKES = {'zkauba_hands': ('clawR', 'clawL')}
LOOSES = {'zkauba_fan': 'key'}
STAGES = {}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}
LOOSE_PARTS = ('key', 'clock')  # the key in his claw; the clock, which he goes into, and which is drawn to nothing about his middle until it is wanted
LOOSE_LEFT = True  # (and so not looked for: selfhit.py `firm`)
SOFT_PARTS = ('snout',)
SCALES = [b for g in rig_.GROUPS.values() for b in g]
TURN_STEPS = ('footL', 'footR')
CHAINS = [{'bones': list(rig_.TRUNKED[3:]), 'stiff': 90.0, 'damp': 10.0, 'weight': 0.35, 'sway': [2.6, 0.53]}]
FOLLOW = [(('spine', 'waist', 'chest', 'neck', 'head'), 3, 0.30)]
CADENCE = 3.4


def poser(sk):
    if id(sk) not in _POSED:
        import zkauba_solve
        _POSED[id(sk)] = zkauba_solve.Poser(sk, rig_, _channels()).hinged(_channels())
    return _POSED[id(sk)]


def _channels():
    from keykit import Channels
    return Channels({k: np.asarray(v, float) for k, v in base().items()})


def solve(sk, ch):
    return poser(sk).solve(ch)


def base(sk=None, mod=None, hang=True):
    """The carried pose (zkauba_eldritch_life.rest)."""
    import zkauba_eldritch_life
    return zkauba_eldritch_life.rest()


def paint(*a):
    import zkauba_paint
    return zkauba_paint.paint(*a)


def clips(sk):
    if not _CLIPS:
        import importlib
        for name in KEYED:
            _CLIPS.extend(importlib.import_module(f'zkauba_eldritch_{name}').clips(sk, sys.modules[__name__]))
    return list(_CLIPS)
