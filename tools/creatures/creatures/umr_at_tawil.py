"""
'Umr at-Tawil, "the Most Ancient One", "the Guide and Guardian of the Gate" (docs/creature_models/umr_at_tawil.md, Phase 19c; "Through the
Gates of the Silver Key"): he "seemed to glide or float", "not exactly permanent in outline, but held transient suggestions of something remotely
preceding or paralleling the human form", under one cloth in which there is no opening; and in its outflung folds a sphere of "obscurely iridescent
metal", which wakes. Its pieces were made with Tripo AI (public/creatures/models/CREDITS.md) and are put together in umr_whole.py on the
bones of umr_rig.py; the nimbus is ribbons (umr_veils.py). There is nobody in the cloth: its inside is drawn dark (`LINED`).
"""

from __future__ import annotations

import sys
from functools import lru_cache

import numpy as np

import tripo
import umr_rig as rig_
from shelled import Skin, Whole

ID, PLAN, KIND = 'umr_at_tawil', 'jointed', 'horror'
HEIGHT, RADIUS = 3.60, 0.80
TRIS = (17000, 8200, 3500)
PAGE = 1024
MESHED = True
OWN_MATTER = True  # its page's own colour is what the game tones it from (2026-12-24)
LINED = True
VEIL_PAGE = 128
KEYED = ('life', 'blows', 'change', 'fall')  # the files his clips are in (umr_<name>.py)
_POSED, _CLIPS = {}, []


@lru_cache(maxsize=1)
def whole():
    import umr_whole
    return Whole(umr_whole.shells())


def skeleton() -> Skin:
    import umr_whole
    sk = rig_.bones(Skin(), umr_whole.hung())
    sk.whole = whole
    return sk


def body():
    return whole().body()


def twins(points, tris):
    return whole().twins(points, tris)


def lighter(level, points, tris, corner_uv, target):
    return whole().lighter(level, points, tris, corner_uv, target)


_UP = np.array([0.0, 0.01, 0.0])
BARE = ('root', 'sp0', 'sp1', 'light', 'aura', *rig_.NIMBUS)  # what holds no cloth


def clay():
    """A capsule about what each bone holds of him, and a ball for the metal he holds. Light has none."""
    sk = skeleton()
    c = tripo.clay(sk, sk.body, skip=BARE)
    c.cone('sphere', rig_.SPHERE - _UP, rig_.SPHERE + _UP, rig_.ROUND, rig_.ROUND)
    return c


def _at(p):
    return tuple(float(round(v, 4)) for v in p)


ANCHORS = {
    'face': (rig_.HEAD, (0.0, 2.72, 0.17)), 'crown': (rig_.HEAD, (0.0, 3.0, 0.0)), 'breast': ('sp4', (0.0, 1.95, 0.34)), 'hem': ('root', (0.0, 0.30, 0.0)),
    'sphere': ('sphere', _at(rig_.SPHERE)), 'gleam': ('light', _at(rig_.SPHERE)), 'nimbus': ('aura', _at(rig_.BLAZE + [0.0, 0.16, 0.0])),
    **{'fold' + s: (rig_.fold(s)[4], _at(rig_.fold_at(s, 4.5))) for s in rig_.SIDES},
}
PARTS = {
    'shroud': ['root', *rig_.SPINES, *rig_.SHAPES, *rig_.SKIRTS], 'folds': [*rig_.fold('L'), *rig_.fold('R')], 'sphere': ['sphere', 'light'], 'nimbus': ['aura', *rig_.NIMBUS],
}
DENSITY = {rig_.HEAD: 1.5, 'sp6': 1.2, 'sh5': 1.5, 'sphere': 2.1, **{n: 0.85 for n in rig_.SKIRTS}, **{n: 1.05 for s in rig_.SIDES for n in rig_.fold(s)}}
GLEAM = {'light': 'light', 'part': 'sphere', 'round': rig_.ROUND}  # what the light in him is told by (render/models/modelGleam.ts)
STRIKES = {'umr_sphere': ('sphere',)}
SEVER = {}  # (his fall is his own, data/bossDeathsDeep.ts, with no `gore`: nothing parts him)
STAGES = {'phase': (0, 1), 'phase@2': (1, 2), 'umr_seals': (1, 1), 'summon': (1, 1), 'umr_yield': (2, 2), 'death': (2, 2)}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}
ADRIFT = {'clip': 'drift', 'rates': {}}  # what he is that minute
LOOSE_PARTS = ('shroud', 'folds', 'nimbus', 'sphere')  # one cloth, and what it is wrapped about: it lies on itself
LOOSE_LEFT = True
SOFT_PARTS = ()
SCALES = ['light', 'aura', 'sphere', *rig_.SPINES, *rig_.SKIRTS, *rig_.NIMBUS]
CHAINS = [{'bones': rig_.skirt(i)[-2:], 'stiff': 420.0, 'damp': 25.0, 'weight': 0.10, 'sway': [1.2, 0.13]} for i in range(rig_.CHAINS)]
FOLLOW = []
CADENCE = 1.4


def _face(p, n, bones, w):
    import umr_whole
    return umr_whole.pressed(p, n) * np.array([[not str(b).startswith(('ray', 'fold', 'sphere'))] for b in bones[:, 0]])


MORPHS = {'face': _face}  # "Probably it did not need to gaze": what is under the cloth, turned to you
BENDS = ('face',)  # and the light finds it (morphs.py)
SKINS = ['base', 'gazing']  # the second is the first with the face's hollows in it, turned to as the face is pressed
TURN = {'page': 'gazing', 'morph': 'face', 'from': (0.0, 2.62, 0.30), 'reach': 0.55}  # out from the nose


def ribbons(sk):
    import umr_veils
    return umr_veils.ribbons(sk)


def veil_capsules(sk):
    return {}


FORM = {}
_RAYS = [f'ray{k:02d}{side}' for k in range(rig_.RAYS) for side in 'ab']
JOINED = [(p, q) for i, p in enumerate(_RAYS) for q in _RAYS[i + 1:]]  # the tongues of one blaze rise from one place, each flat its own way: light is not passed through by light (formhit.py)


def poser(sk):
    if id(sk) not in _POSED:
        import umr_solve
        _POSED[id(sk)] = umr_solve.Poser(sk)
    return _POSED[id(sk)]


def solve(sk, ch):
    return poser(sk).solve(ch)


def base(sk=None, mod=None, hang=True):
    """How he hangs in the first of his phases (umr_kit.rest)."""
    import umr_kit
    return umr_kit.rest()


def paint(*a):
    import umr_at_tawil_paint
    return umr_at_tawil_paint.paint(*a)


def clips(sk):
    if not _CLIPS:
        import importlib
        for name in KEYED:
            _CLIPS.extend(importlib.import_module(f'umr_{name}').clips(sk, sys.modules[__name__]))
    return list(_CLIPS)
