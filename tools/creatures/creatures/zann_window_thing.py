"""
The Thing Beyond Erich Zann's Window (docs/creature_models/zann_window_thing.md, Phase 19b; "The Music of Erich Zann"): "the blackness of space
illimitable; unimagined space alive with motion and music, and having no semblance to anything on earth". It has no body: what stands in the
garret, and turns to look at you wherever you go, is the window, with the dark in it (render/shaders/beyond.ts), its curtains blown in and the
pages going out; and at half its strength the old man is brought up out of the dark to the sill, dead, on his chair, and still playing.

Its pieces were made with Tripo AI (public/creatures/models/CREDITS.md) and are put together here: the window (zann_window.py), the man, his
viol and its bow (zann_man.py), on the bones of zann_rig.py; the strings and what comes over the sill are ribbons (zann_veils.py).
"""

from __future__ import annotations

import sys
from functools import lru_cache

import numpy as np

import tripo
import zann_rig as rig_
from shelled import Skin, Whole

ID, PLAN, KIND = 'zann_window_thing', 'jointed', 'horror'
HEIGHT, RADIUS = 2.80, 1.20
TRIS = (17000, 8200, 3500)
PAGE = 1024
MESHED = True
OWN_MATTER = True  # its page's own colour is what the game tones it from (2026-12-24)
VEIL_PAGE = 256
KEYED = ('life', 'blows', 'change', 'fall')  # the files its clips are in (zann_<name>.py)
_POSED, _CLIPS = {}, []


@lru_cache(maxsize=1)
def whole():
    import zann_man
    import zann_window
    return Whole([*zann_window.shells(), *zann_man.shells()])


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


PAGES = [f'page{k}' for k in range(rig_.PAGES)]
STRINGS = [f'str{k}{v}' for k in range(rig_.STRINGS) for v in ('', 'v')]
FUMES = [f'fume{j}{k}' for j in range(rig_.FUMES) for k in range(rig_.PUFFS)]


BUILT = {  # the window's own, about what each bone holds: two ends and a thickness (its leaves about their middles, for they turn on their hinges)
    'sill': ((-0.66, 0.08, 0.0), (0.66, 0.08, 0.0), 0.22), 'gable': ((-0.52, 2.16, 0.0), (0.52, 2.16, 0.0), 0.30),
    'postL': ((0.65, 0.32, 0.0), (0.65, 1.84, 0.0), 0.15), 'postR': ((-0.65, 0.32, 0.0), (-0.65, 1.84, 0.0), 0.15),
    'caseL': ((0.28, 0.38, 0.23), (0.28, 1.64, 0.23), 0.20), 'caseR': ((-0.28, 0.38, 0.23), (-0.28, 1.64, 0.23), 0.20), 'shut': ((-0.30, 0.38, -0.29), (-0.30, 1.64, -0.29), 0.20),
}


def clay():
    """A capsule about what each bone holds of the window and of him. What nothing can strike has none: paper, music, the dark."""
    sk = skeleton()
    c = tripo.clay(sk, sk.body, skip=('root', 'frame', 'deep', 'pane', 'bare', *BUILT, *PAGES, *STRINGS, *FUMES))
    for bone, (a, b, r) in BUILT.items():
        c.cone(bone, np.array(a), np.array(b), r, r)
    return c


def _at(p):
    return tuple(float(round(v, 4)) for v in p)


def _on(p):
    return _at(rig_.his(p))


ANCHORS = {
    'sill': ('sill', (0.0, rig_.SILL, 0.40)), 'gable': ('gable', (0.0, 2.45, 0.40)), 'dark': ('pane', (0.0, 1.05, rig_.PLANE + 0.05)), 'depth': ('pane', (0.0, 1.10, rig_.PLANE - 1.6)),
    'strings': ('pane', (0.0, 1.25, rig_.PLANE - 0.3)),
    **{'casement' + s: ('case' + s, (x * 0.06, 1.05, rig_.HINGE[2])) for s, x in rig_.SIDES.items()},
    **{'curtain' + s: (rig_.chain(s, 'a')[-1], (x * 0.40, 0.34, rig_.ROD[2])) for s, x in rig_.SIDES.items()},
    'shutter': ('shut', (-0.05, 1.05, rig_.SHUT[2] - 0.05)),
    'viol': ('viol', _at(rig_.SEAT + [0.0, 0.42 * rig_.VIOL, 0.38])), 'bow': ('bow', _at(rig_.SEAT + [0.30, 0.40, 0.42])), 'head': ('head', _on((0.0, 0.90, 0.09))),
    'crown': ('gable', (0.0, 2.79, 0.0)),
}
PARTS = {
    'frame': ['root', 'frame', 'sill', 'postL', 'postR', 'gable'], 'casementL': ['caseL'], 'casementR': ['caseR'], 'shutter': ['shut'],
    **{'curtain' + s: [*rig_.chain(s, 'a'), *rig_.chain(s, 'b')] for s in 'LR'}, 'pages': PAGES, 'dark': ['pane', 'deep'], 'boards': ['bare'],
    'strings': STRINGS, 'fumes': FUMES, 'chair': ['seat'], 'coat': ['hips', 'spine', 'chest', 'clavL', 'clavR'], 'head': ['neck', 'head'],
    **{'arm' + s: ['arm' + s, 'fore' + s, 'hand' + s, *(n + e for n in rig_.FINGERS if n[-1] == s for e in ('', '2'))] for s in 'LR'},
    'legs': [b + s for s in 'LR' for b in ('thigh', 'shin', 'foot')], 'viol': ['viol'], 'bow': ['bow'],
}
DENSITY = {  # texels where he is looked at: his face first, then his hands and the viol; the least on what is flat, or seen from far down the dark
    'head': 3.0, 'neck': 2.0, **{f + e: 2.2 for f in rig_.FINGERS for e in ('', '2')}, 'handL': 2.2, 'handR': 2.2, 'viol': 1.7, 'bow': 0.9, 'seat': 0.8,
    **{b: 1.35 for b in ('hips', 'spine', 'chest', *(n + s for n in ('clav', 'arm', 'fore', 'thigh', 'shin', 'foot') for s in 'LR'))},
    'pane': 0.05, 'bare': 0.6, 'shut': 0.7, **{b: 0.8 for s in 'LR' for e in 'ab' for b in rig_.chain(s, e)}, **{b: 3.2 for b in PAGES},  # (sixteen of them, and one place on the page)
}
BEYOND = {  # what its opening is, and what each part is to it (render/models/modelBeyond.ts)
    'frame': 'pane', 'deep': 'deep', 'at': rig_.PLANE, 'outline': [round(v, 4) for v in rig_.DARK], 'into': 'frame',
    'parts': {'dark': 'pane', 'boards': 'boards', 'curtainL': 'lit', 'curtainR': 'lit', 'shutter': 'outside', 'pages': 'outside',
              **{p: 'through' for p in ('strings', 'fumes', 'chair', 'coat', 'head', 'armL', 'armR', 'legs', 'viol', 'bow')}},
}
STRIKES = {'zann_gale': ()}  # (it is the wind that strikes, four metres round it: nothing it has reaches so far)
SEVER = {}  # (its fall is its own, data/bossDeathsWaking.ts, with no `gore`: no blade parts it, nor him)
STAGES = {'phase': (0, 1), 'zann_music': (1, 1), 'zann_frenzy': (1, 1), 'zann_bow': (1, 1), 'death': (1, 1)}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}
ADRIFT = {'clip': 'drift', 'rates': {'zann_gale': 2.6, 'zann_gale@1': 2.6, 'zann_shriek': 2.0, 'zann_shriek@1': 2.0, 'zann_music': 1.8, 'zann_frenzy': 3.0, 'phase': 2.6}}  # his music: how much faster the wind has it
LOOSE_PARTS = ('curtainL', 'curtainR', 'pages', 'strings', 'fumes', 'dark', 'boards')  # cloth, paper and smoke in a wind, and what is flat across the opening
LOOSE_LEFT = True  # (and so not looked for: selfhit.py `firm`)
SOFT_PARTS = ()
SCALES = [b for b in (*rig_.MEN, 'viol', 'bow', *PAGES, *STRINGS, *FUMES)]
CHAINS = []
FOLLOW = []
CADENCE = 2.4


def ribbons(sk):
    import zann_veils
    return zann_veils.ribbons(sk)


def veil_capsules(sk):
    return {}


FORM = {}


def poser(sk):
    if id(sk) not in _POSED:
        import zann_solve
        _POSED[id(sk)] = zann_solve.Poser(sk)
    return _POSED[id(sk)]


def solve(sk, ch):
    return poser(sk).solve(ch)


def base(sk=None, mod=None, hang=True):
    """The window as it stands with nobody in it (zann_kit.rest)."""
    import zann_kit
    return zann_kit.rest()


def paint(*a):
    import zann_window_thing_paint
    return zann_window_thing_paint.paint(*a)


def clips(sk):
    if not _CLIPS:
        import importlib
        for name in KEYED:
            _CLIPS.extend(importlib.import_module(f'zann_{name}').clips(sk, sys.modules[__name__]))
    return list(_CLIPS)
