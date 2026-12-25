"""
The Yithian of the Great Race (docs/creature_models/yithian.md; "The Shadow out of Time"; first built in Phase 14a, remodelled 2026-12-24 at the
author's word, who found it crude): "immense rugose cones ten feet high, and with head and other organs attached to foot-thick, distensible
limbs spreading from the apexes". Four of them: two end in "enormous claws or nippers", the third in "four red, trumpetlike appendages", the
fourth in "an irregular yellowish globe some two feet in diameter and having three great dark eyes"; on it "four slender grey stalks bearing
flower-like appendages", under it "eight greenish antennae or tentacles". Clamped on its right limb is one of their "camera-like weapons".

Its pieces were made with Tripo AI (public/creatures/models/CREDITS.md) and are put together in yithian_whole.py on the bones of
yithian_rig.py; yithian_limbs.py poses it, drawing the limbs out and in as the tale has them.
"""

from __future__ import annotations

import sys
from functools import lru_cache

import numpy as np

import tripo
import yithian_limbs
import yithian_rig as rig_
from shelled import Skin, Whole

ID, PLAN, KIND = 'yithian', 'soft', 'standard'
HEIGHT, RADIUS = 3.230, 0.884  # data/bodies.ts: `cone` at scale 3.4
TRIS = (10920, 4900, 2000)  # four members and twenty organs on them: more than a man's five thousand, which are a floor (docs/CREATURE_MODELS.md)
PAGE = 512
OWN_MATTER = True
MESHED = True
SKINS = ['base']
VIEW = (4.8, (0.0, 1.62, 0.0))
KEYED = ('clips', 'gait', 'blows', 'far', 'fall')  # the files its clips are in (yithian_<name>.py)
_POSED, _CLIPS = {}, []


@lru_cache(maxsize=1)
def whole():
    import yithian_whole
    return Whole(yithian_whole.shells())


def skeleton() -> Skin:
    sk = rig_.bones(Skin())
    sk.whole = whole
    return sk


def body():
    return whole().body()


def few(n):
    """The mesh as it was brought down piece by piece (yithian_whole.py `TRIS`)."""
    return whole().P, whole().T


def twins(points, tris):
    return whole().twins(points, tris)


def lighter(level, points, tris, corner_uv, target):
    return whole().lighter(level, points, tris, corner_uv, target)


def clay():
    """A capsule about what each bone holds (build.py reads them as its parts' capsules)."""
    sk = skeleton()
    return tripo.clay(sk, sk.body, skip=('root', *(f'tendEnd{k}' for k in range(8))))


def _at(p):
    return tuple(float(round(v, 4)) for v in p)


ANCHORS = {
    'crown': ('headGlobe', _at(rig_.GLOBE + [0.0, 0.26, 0.0])), 'eye': ('headGlobe', _at(rig_.GLOBE + [0.0, -0.03, 0.29])),
    **{'claw' + s: ('wrist' + s, _at(rig_.claw_place(s, yithian_limbs.BITE))) for s in 'LR'},
    'muzzle': ('weapon', _at(rig_.weapon_place([0.0, 0.45, 0.56]))),
    'trumpets': ('hornHub', _at(rig_.HUB + 0.10 * rig_.HUB_WAY)),
}
STRIKES = {'yith_nip': ('clawR',), 'yith_nip_2': ('clawL',), 'yith_clamp': ('clawL', 'clawR'), 'yith_arc': ('muzzle', 'clawL', 'clawR')}
LOOSES = {'yith_bolt': 'muzzle'}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}
PARTS = {
    'base': ['base', 'root', *rig_.SKIRTS], 'cone': ['coneMid', 'coneLo', 'coneHi', 'apex'],
    **{'claw' + s: [f'arm{s}2', *(f'arm{s}{k}' for k in (0, 1, 3, 4)), 'wrist' + s, 'pincerA' + s, 'pincerB' + s] for s in 'LR'},
    'weapon': ['weapon'], 'trumpets': ['hornHub', *(f'horn{k}' for k in range(4)), *(f'{n}{k}' for k in range(4) for n in ('trumpet', 'bell'))],
    'head': ['headGlobe', *(f'neck{k}' for k in range(4))], 'flowers': [f'{n}{k}' for k in range(4) for n in ('flower', 'bloom')],
    'tendrils': [f'{n}{k}' for k in range(8) for n in ('tendril', 'tendTip', 'tendEnd')],
}
SOFT_PARTS = ('base', 'cone', 'tendrils')
LOOSE_PARTS = ('tendrils', 'flowers')  # thin feelers and petals that brush what they hang by
SEVER = {'head': 'kill', 'clawL': 'kill', 'clawR': 'kill', 'trumpets': 'kill', 'weapon': 'kill'}
DENSITY = {'headGlobe': 1.7, 'weapon': 1.5, **{n + s: 1.5 for n in ('pincerA', 'pincerB') for s in 'LR'}, 'base': 0.8, **{n: 0.8 for n in rig_.SKIRTS}}
SCALES = [b for line in rig_.LINES.values() for b in line.bones[1:-1]] + ['apex', *(f'{n}{k}' for k in range(4) for n in ('bell', 'bloom'))]
CHAINS = [
    *({'bones': [f'tendril{k}', f'tendTip{k}', f'tendEnd{k}'], 'stiff': 80.0 + 4.0 * (k % 3), 'damp': 6.5, 'weight': 0.16, 'sway': [4.6, 0.23 * k]} for k in range(8)),
    *({'bones': [f'flower{k}', f'bloom{k}'], 'stiff': 120.0, 'damp': 8.0, 'weight': 0.08, 'sway': [3.6, 0.4 * k]} for k in range(4)),
]


# -- what no bone can do ---------------------------------------------------------------------------------------------------------------------------


def _out(p):
    r = np.hypot(p[:, 0], p[:, 2])
    return r, np.stack([p[:, 0], np.zeros(len(p)), p[:, 2]], 1) / np.maximum(r, 1e-6)[:, None]


def _of(names, bones, w):
    """How much of each point the named bones carry."""
    return (w * np.isin(bones, list(names))).sum(1)


CONE_BONES = ('base', 'coneLo', 'coneMid', 'coneHi', 'apex')


def _morph_breathe(p, n, bones, w):
    """The cone filling: its wall out, its ridges apart."""
    r, way = _out(p)
    y = p[:, 1]
    band = rig_.smooth(0.10, 0.55, y) * rig_.smooth(1.75, 1.15, y) * _of(CONE_BONES, bones, w)
    return way * (0.034 * band * (0.8 + 0.2 * np.sin(y * 34.0)))[:, None]


def _morph_quiver(p, n, bones, w):
    """A shudder run over all its hide."""
    skin = 1.0 - _of(['weapon', 'headGlobe', *(f'pincer{j}{s}' for j in 'AB' for s in 'LR')], bones, w)
    return n * (0.011 * skin * rig_.smooth(0.15, 0.5, p[:, 1]) * np.sin(p[:, 1] * 23.0 + p[:, 0] * 13.0 - p[:, 2] * 11.0))[:, None]


def _wave(p, bones, w, off):
    """The foot's muscle: rings of it swelling, one behind another, from the back to the front."""
    r, way = _out(p)
    y = p[:, 1]
    foot = rig_.smooth(0.62, 0.10, y) * rig_.smooth(0.30, 0.55, r) * _of([*CONE_BONES, *rig_.SKIRTS], bones, w)
    phase = np.sin(p[:, 2] * 5.0 + off)
    return way * (0.050 * foot * phase)[:, None] + np.array([0.0, 1.0, 0.0]) * (0.030 * foot * np.maximum(phase, 0.0) * rig_.smooth(0.02, 0.10, y))[:, None]


def _morph_deflate(p, n, bones, w):
    """Emptied: its lower wall folds out over its foot in rolls."""
    r, way = _out(p)
    y = p[:, 1]
    band = _of(CONE_BONES, bones, w) * rig_.smooth(0.05, 0.25, y) * rig_.smooth(1.5, 0.7, y)
    fold = 0.15 + 0.07 * np.sin(y * 19.0 + 1.3 * np.sin(2.0 * np.arctan2(p[:, 0], p[:, 2])))
    return way * (band * fold)[:, None] - np.array([0.0, 1.0, 0.0]) * (0.10 * band * np.minimum(1.0, y))[:, None]


MORPHS = {
    'breathe': _morph_breathe, 'quiver': _morph_quiver,
    'ripple': lambda p, n, b, w: _wave(p, b, w, 0.0), 'ripple2': lambda p, n, b, w: _wave(p, b, w, np.pi / 2),
    'deflate': _morph_deflate,
}


# -- posing -------------------------------------------------------------------------------------------------------------------------------------------


def poser(sk) -> yithian_limbs.Poser:
    if id(sk) not in _POSED:
        _POSED[id(sk)] = yithian_limbs.Poser(sk)
    return _POSED[id(sk)]


def solve(sk, ch):
    return poser(sk).solve(ch)


def base(sk=None, mod=None, hang=True):
    """The carried pose (yithian_life.rest)."""
    import yithian_life
    return yithian_life.rest()


def paint(*a):
    import yithian_paint
    return yithian_paint.paint(*a)


def clips(sk):
    if not _CLIPS:
        import importlib
        for name in KEYED:
            _CLIPS.extend(importlib.import_module(f'yithian_{name}').clips(sk, sys.modules[__name__]))
    return list(_CLIPS)
