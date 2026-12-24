"""
The Yithian archivist (docs/creature_models/yithian_archivist.md; "The Shadow out of Time", Phase 21d): one of the Great Race that keeps its library. "These
objects moved intelligently around the great rooms, getting books from the shelves and taking them to the great tables", "and sometimes writing
diligently with a penlike rod gripped in the greenish head-tentacles"; they "had no clothing, but wore satchels or knapsacks suspended from the top of
the conical trunk". His body is the Yithian's own, for they are one race: its bones, skin and organs are read from yithian_*.py and never changed.
What is his is in archivist_*.py: three satchels on two crossed straps, a book in its "rustless metal" case, the pen, and in the front satchel the
"queer mixture of rods, wheels, and mirrors". He has no weapon.
"""

from __future__ import annotations

import sys
from functools import lru_cache

import numpy as np

import archivist_limbs
import archivist_rig as rig_
import tripo
import yithian as race
from shelled import Whole

ID, PLAN, KIND = 'yithian_archivist', 'soft', 'standard'
HEIGHT, RADIUS = 3.230, 0.884  # data/bodies.ts, as the Yithian
TRIS = (13400, 6000, 2400)
PAGE = 512
OWN_MATTER = True
MESHED = True
SKINS = ['base']
VIEW = race.VIEW
KEYED = ('clips', 'gait', 'blows', 'fall')  # the files his clips are in (archivist_<name>.py)
_POSED, _CLIPS = {}, []


@lru_cache(maxsize=1)
def whole():
    import archivist_whole
    return Whole(archivist_whole.shells())


def skeleton():
    sk = rig_.bones()
    sk.whole = whole
    return sk


def body():
    return whole().body()


def few(n):
    """The mesh as it was brought down piece by piece (yithian_whole.py `TRIS`, archivist_pieces.py)."""
    return whole().P, whole().T


def twins(points, tris):
    return whole().twins(points, tris)


def lighter(level, points, tris, corner_uv, target):
    return whole().lighter(level, points, tris, corner_uv, target)


def clay():
    """A capsule about what each bone holds (build.py reads them as its parts' capsules)."""
    sk = skeleton()
    return tripo.clay(sk, sk.body, skip=('root', 'pen', *(f'tendEnd{k}' for k in range(8))))


def _at(p):
    return tuple(float(round(v, 4)) for v in p)


ANCHORS = {
    **{k: race.ANCHORS[k] for k in ('crown', 'eye', 'clawL', 'clawR', 'trumpets')},
    'case': ('case', _at(rig_.case_place(np.array([0.0, 0.62, 0.0])))),
    'mirror': ('mirror', _at(rig_.in_bag(0, rig_.disc_place('mirror', np.array([0.0, 0.5, 0.30]))))),
    'pen': ('pen', _at(rig_.pen_place(np.array([0.0, 1.0, 0.0])))),
}
STRIKES = {'archive_nip': ('clawL',), 'archive_case': ('case',), 'archive_clack': ('clawL',), 'archive_clack_2': ('case',), 'archive_clack_3': ('case', 'clawL'), 'archive_reach': ('clawL',)}
LOOSES = {'archive_thought': 'mirror'}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}
PARTS = {
    **{k: list(v) for k, v in race.PARTS.items() if k != 'weapon'},
    'case': ['case'], 'satchels': [f'{n}{k}' for k in range(3) for n in ('satchel', 'flap')], 'machine': ['mirror', 'wheelL', 'wheelR'],
}
PARTS['tendrils'] = [*PARTS['tendrils'], 'pen']
SOFT_PARTS = race.SOFT_PARTS
LOOSE_PARTS = (*race.LOOSE_PARTS, 'satchels', 'machine')  # and bags that hang against him, with what is in them
SEVER = {k: v for k, v in race.SEVER.items() if k != 'weapon'}
DENSITY = {**{k: v for k, v in race.DENSITY.items() if k != 'weapon'}, 'case': 1.3, 'mirror': 1.3}
SCALES = race.SCALES
CHAINS = [
    *race.CHAINS,
    *({'bones': [f'satchel{k}'], 'stiff': 60.0 + 6.0 * k, 'damp': 6.0, 'weight': 0.30, 'sway': [1.2, 0.7 * k]} for k in range(3)),
]
MORPHS = race.MORPHS


def poser(sk) -> archivist_limbs.Poser:
    if id(sk) not in _POSED:
        _POSED[id(sk)] = archivist_limbs.Poser(sk)
    return _POSED[id(sk)]


def solve(sk, ch):
    return poser(sk).solve(ch)


def base(sk=None, mod=None, hang=True):
    """The carried pose (archivist_life.rest)."""
    import archivist_life
    return archivist_life.rest()


def paint(*a):
    import yithian_archivist_paint
    return yithian_archivist_paint.paint(*a)


def clips(sk):
    if not _CLIPS:
        import importlib
        for name in KEYED:
            _CLIPS.extend(importlib.import_module(f'archivist_{name}').clips(sk, sys.modules[__name__]))
    return list(_CLIPS)
