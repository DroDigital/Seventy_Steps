"""
Zkauba the Wizard among men (docs/creature_models/zkauba.md, Phase 19a; "Through the Gates of the Silver Key"): "a waxen mask and loose costume
enabling him to pass among men as a human being of a sort". A loose near-black overcoat that sits badly on him, a soft hat pulled down to hide
the mask's edge, large white mittens, and behind the wax "night-black, burning, almost irisless eyes". What wears it is his second body
(zkauba_eldritch.py), which stands up out of it at half his strength; the clothes fall empty and stay.

His pieces were made with Tripo AI (public/creatures/models/CREDITS.md) and are put together here: the clothes (zkauba_dress.py), the claws
and the Silver Key (zkauba_props.py), the clock (zkauba_clock.py), on the bones of zkauba_rig.py.
"""

from __future__ import annotations

import sys
from functools import lru_cache

import numpy as np

import tripo
import zkauba_clock as clock
import zkauba_rig as rig_
from shelled import Skin, Whole

ID, PLAN, KIND = 'zkauba', 'jointed', 'horror'
HEIGHT, RADIUS = 1.83, 0.57
TRIS = (17000, 8200, 3500)
PAGE = 1024
MESHED = True
OWN_MATTER = True  # its page's own colour is what the game tones it from (2026-12-24)
LINED = True  # there is nobody to be seen in it: the insides of the sleeves, the hem and the hat are their own dark
KEYED = ('life', 'blows', 'fall')  # the files his clips are in (zkauba_<name>.py)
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


ANCHORS = {
    'hat': ('hat', (0.0, 1.80, 0.0)), 'mask': ('mask', (0.0, 1.60, 0.13)), 'head': ('head', (0.0, 1.66, 0.0)), 'breast': ('chest', (0.0, 1.25, 0.19)), 'back': ('chest', (0.0, 1.25, -0.14)),
    'key': ('key', _at(rig_.KEYAT + 0.085 * rig_.KEYWAY)), 'ribL': ('ribL', (0.24, 1.11, 0.10)), 'ribR': ('ribR', (-0.24, 1.11, 0.10)),
    **{'claw' + s: ('f1' + s + '2', _at(rig_.props.joints(rig_.sided(s, *rig_.HAND), rig_.FRAMES[s], rig_.CLAW)['f1'][2])) for s in 'LR'},
    **{'mitten' + s: ('mitt' + s, _at(rig_.in_hand(s, -0.01, 0.20, 0.0))) for s in 'LR'},
    **{'foot' + s: ('foot' + s, _at(rig_.sided(s, 0.196, 0.0, 0.03))) for s in 'LR'}, **{'toe' + s: ('toe' + s, _at(rig_.sided(s, 0.215, 0.0, 0.14))) for s in 'LR'},
    **clock.ANCHORS,
}
PARTS = {
    'coat': ['root', 'hips', 'spine', 'chest', 'clavL', 'clavR', 'ribL', 'ribR', *rig_.SKIRTS], 'head': ['head'], 'mask': ['mask'], 'hat': ['hat'],
    'muffler': ['neck', 'mufL', 'mufL2', 'mufR', 'mufR2'],
    **{'sleeve' + s: ['arm' + s, 'fore' + s] for s in 'LR'}, **{'mitten' + s: ['hand' + s, 'mitt' + s, 'thm' + s] for s in 'LR'},
    **{'claw' + s: list(rig_.CLAWED[s]) for s in 'LR'}, **{'leg' + s: list(rig_.LEGS[s]) for s in 'LR'},
    'key': ['key'], 'clock': list(clock.BONES),
}
SEVER = {'mittenL': 'kill', 'mittenR': 'kill'}  # (a mitten, with what is in it)
STRIKES = {'zkauba_hands': ('clawR', 'clawL')}
LOOSES = {'zkauba_spell': 'key', 'zkauba_prism': 'clawL'}
STAGES = {'phase': (0, 1)}  # it ends as the heap he leaves (`stagger@1`), not as he stood
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}
LOOSE_PARTS = ('coat', 'head', 'mask', 'hat', 'muffler', 'sleeveL', 'sleeveR', 'mittenL', 'mittenR', 'clawL', 'clawR', 'legL', 'legR', 'key', 'clock')  # clothes with nobody in them, lying on one another
LOOSE_LEFT = True  # (and so not looked for: selfhit.py `firm`)
SOFT_PARTS = ()
SCALES = [b for g in rig_.GROUPS.values() for b in g]
TURN_STEPS = ('footL', 'footR')
CHAINS = [
    *({'bones': [f'tail{n}2'], 'stiff': 260.0, 'damp': 20.0, 'weight': 0.25, 'sway': [1.2, 0.21 + 0.02 * k]} for k, n in enumerate(rig_.COLUMNS)),
    *({'bones': ['muf' + s + '2'], 'stiff': 120.0, 'damp': 11.0, 'weight': 0.4, 'sway': [1.5, 0.27]} for s in 'LR'),
]
FOLLOW = [(('spine', 'chest', 'neck', 'head'), 4, 0.30)]
CADENCE = 2.4


def poser(sk):
    if id(sk) not in _POSED:
        import zkauba_solve
        from keykit import Channels
        _POSED[id(sk)] = zkauba_solve.Poser(sk, rig_).hinged(Channels({k: np.asarray(v, float) for k, v in base().items()}))
    return _POSED[id(sk)]


def solve(sk, ch):
    return poser(sk).solve(ch)


def base(sk=None, mod=None, hang=True):
    """The carried pose (zkauba_life.rest)."""
    import zkauba_life
    return zkauba_life.rest()


def paint(*a):
    import zkauba_paint
    return zkauba_paint.paint(*a)


def clips(sk):
    if not _CLIPS:
        import importlib
        for name in KEYED:
            _CLIPS.extend(importlib.import_module(f'zkauba_{name}').clips(sk, sys.modules[__name__]))
    return list(_CLIPS)
