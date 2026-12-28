"""
The Elder Thing ("At the Mountains of Madness", ch. II, III, VII, X, XI; docs/creature_models/elder_thing.md): its 78-bone, five-fold skeleton (Phase 13a,
2026-12-16) and what the game reads of its body.

Eight feet tall (2.38 m in its 2.38 m barrel capsule, 0.672 m radius, `over: 0.25`). Since 2026-12-27 the body is the generator's own: the parts of two bodies
Tripo AI made of it, each cut out once (elder_thing_pieces.py) and laid five times round (elder_thing_whole.py), wearing the pictures they were made with.
Its device and the cilia of its head are the repository's (elder_thing_parts.py). The bones:
- the barrel and the starfish head on it (14): `root`, `base`, `belly`, `chest`, `neck`, `head`, `eyeStalk0..4`, `mouthRing`, `ciliaL/R`;
- five branching arms (15): `armStalk0..4` -> `armBranch0..4` -> `armTips0..4`;
- five folding wings, five bones each (25): `wingRoot0..4`, `wingMid0..4`, `wingTip0..4`, `wingRibA0..4`, `wingRibB0..4`;
- five legs (20): `footHip0..4` -> `footKnee0..4` -> `footAnkle0..4` -> `footPaddle0..4`;
- its device (4), in the hand of the front arm: `emitterBase`, `emitter`, `emitterRing`, `emitterTip`.
Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import elder_thing_parts as parts
import elder_thing_ways as ways
import elder_thing_whole as whole
import jointed
import shells
import tripo
from rig import Skeleton

ID = 'elder_thing'
PLAN = 'jointed'
KIND = 'standard'
HEIGHT, RADIUS = 2.38, 0.672  # data/bodies.ts: `barrel` [0.85, 0.24] at scale 2.8 (8 feet tall)
OVER = 0.25  # fanned wings / raised crown above capsule (entities/greater.ts `model.over`)
TRIS = tuple(sum(whole.PIECES.of[s.kind].share[level] for s in whole.SHELLS) + parts.TRIS for level in range(3))
PAGE = 256
SKINS = ['base']
VIEW = (3.8, (0.0, 1.18, 0.0))
DENSITY = {'head': 1.5, 'emitter': 1.4}
WAYS = {'unwrap': 'smart66'}
ACROSS_SEAMS = (1, 2)
CLOSED = (1, 2)
EXTRA_TRIS = parts.TRIS


def skeleton() -> Skeleton:
    sk = Skeleton()
    # Core and horizontal starfish head (14 bones)
    sk.bone('root', None, (0.0, 0.0, 0.0))
    sk.bone('base', 'root', (0.0, 0.62, 0.0), (0.0, 0.94, 0.0))
    sk.bone('belly', 'base', (0.0, 0.94, 0.0), (0.0, 1.38, 0.0))
    sk.bone('chest', 'belly', (0.0, 1.38, 0.0), (0.0, 1.84, 0.0))
    sk.bone('neck', 'chest', (0.0, 1.84, 0.0), (0.0, 2.08, 0.0))
    sk.bone('head', 'neck', (0.0, 2.08, 0.0), (0.0, 2.26, 0.0))
    for k, ang in enumerate(ways.RIDGES):
        sk.bone(f'eyeStalk{k}', 'head', tuple(ways.pt_cyl(ang, 0.25, 2.18)), tuple(ways.pt_cyl(ang, 0.40, 2.34)))
    sk.bone('mouthRing', 'head', (0.0, 2.18, 0.0), (0.0, 2.28, 0.0))
    sk.bone('ciliaL', 'head', (0.14, 2.21, 0.0), (0.28, 2.22, 0.0))
    sk.bone('ciliaR', 'head', (-0.14, 2.21, 0.0), (-0.28, 2.22, 0.0))

    # Five branching light-grey crinoid arms at 72 deg ridges (15 bones)
    for k, ang in enumerate(ways.RIDGES):
        sk.bone(f'armStalk{k}', 'chest', tuple(ways.pt_cyl(ang, 0.34, 1.44)), tuple(ways.pt_cyl(ang, 0.56, 1.45)), kin=('belly',))
        sk.bone(f'armBranch{k}', f'armStalk{k}', tuple(ways.pt_cyl(ang, 0.56, 1.45)), tuple(ways.pt_cyl(ang, 0.78, 1.42)))
        sk.bone(f'armTips{k}', f'armBranch{k}', tuple(ways.pt_cyl(ang, 0.78, 1.42)), tuple(ways.pt_cyl(ang, 1.13, 1.31)))

    # Five folding serrated wings in the 36+72*k furrows, 5 bones per wing (25 wing bones total)
    for k, ang in enumerate(ways.FURROWS):
        wr = f'wingRoot{k}'
        sk.bone(wr, 'chest', tuple(ways.pt_cyl(ang, 0.27, 1.66)), tuple(ways.pt_cyl(ang, 0.50, 1.84)), kin=('belly',))
        sk.bone(f'wingMid{k}', wr, tuple(ways.pt_cyl(ang, 0.50, 1.84)), tuple(ways.pt_cyl(ang, 0.72, 1.90)))
        sk.bone(f'wingTip{k}', f'wingMid{k}', tuple(ways.pt_cyl(ang, 0.72, 1.90)), tuple(ways.pt_cyl(ang, 0.90, 1.94)))
        sk.bone(f'wingRibA{k}', wr, tuple(ways.pt_cyl(ang, 0.29, 1.54)), tuple(ways.pt_cyl(ang, 0.84, 1.50)), kin=('belly',))
        sk.bone(f'wingRibB{k}', wr, tuple(ways.pt_cyl(ang, 0.28, 1.40)), tuple(ways.pt_cyl(ang, 0.68, 1.06)), kin=('belly',))

    # Five muscular dark sea-green lower starfish limbs ending in triangular webbed paddles (20 bones)
    for k, ang in enumerate(ways.RIDGES):
        sk.bone(f'footHip{k}', 'base', tuple(ways.pt_cyl(ang, 0.16, 0.64)), tuple(ways.pt_cyl(ang, 0.36, 0.44)))
        sk.bone(f'footKnee{k}', f'footHip{k}', tuple(ways.pt_cyl(ang, 0.36, 0.44)), tuple(ways.pt_cyl(ang, 0.48, 0.16)))
        sk.bone(f'footAnkle{k}', f'footKnee{k}', tuple(ways.pt_cyl(ang, 0.48, 0.16)), tuple(ways.pt_cyl(ang, 0.53, 0.045)))
        sk.bone(f'footPaddle{k}', f'footAnkle{k}', tuple(ways.pt_cyl(ang, 0.53, 0.045)), tuple(ways.pt_cyl(ang, 0.71, 0.015)))

    # Its device (4 bones) in the hand of the front arm, whose tendrils are about it
    near, ring, far = (tuple(parts.in_hand((0.0, 1.10, z))) for z in (0.45, 0.59, 0.72))
    hand = ('armTips0', 'armBranch0')
    sk.bone('emitterBase', 'armTips0', tuple(ways.pt_cyl(0.0, 0.62, 1.41)), near, kin=hand)
    sk.bone('emitter', 'emitterBase', near, ring, kin=hand)
    sk.bone('emitterRing', 'emitter', ring, tuple(parts.in_hand((0.0, 1.10, 0.65))), kin=hand)
    sk.bone('emitterTip', 'emitter', ring, far, kin=hand)

    return shells.skin(sk, whole.LAID)


body, few, lighter = whole.LAID.body, whole.LAID.few, whole.LAID.lighter


def twins(points, tris):
    """What is laid five times is on the page once (shells.Laid.twins); its device, which comes after the body, has its own place there."""
    n = len(whole.LAID.joined()[1])
    which, corner = whole.LAID.twins(points, tris[:n])
    more = np.arange(n, len(tris))
    return np.concatenate([which, more]), np.concatenate([corner, np.tile(np.arange(3), (len(more), 1))])


def clay():
    """A capsule about what each bone holds of the body; `head` is kept above `neck`, so that a cut on the starfish crown never falls into the neck."""
    sk = skeleton()
    c = tripo.clay(sk, sk.body)
    for p in c.prims:
        if p.bone == 'neck':
            p.b = np.array([p.b[0], min(float(p.b[1]), 2.02), p.b[2]])
            p.ra, p.rb = min(float(p.ra), 0.16), min(float(p.rb), 0.16)
        elif p.bone == 'head':
            p.a, p.b = np.array([0.0, 2.16, 0.0]), np.array([0.0, 2.26, 0.0])
    return c


def extras(sk, body_p, body_t):
    return parts.pieces()


ANCHORS = {
    'breathe': ('head', (0.0, 2.24, 0.0)),  # central breathing aperture atop the starfish crown (`elder_pipe`)
    'mouths': ('mouthRing', (0.0, 2.14, 0.24)),  # the ring of red mouths between the points of the star
    'emitter': ('emitterTip', tuple(float(round(v, 4)) for v in parts.in_hand((0.0, 1.10, 0.72)))),  # the mouth of its device (`elder_disturb`)
}
for _k, _ang in enumerate(ways.RIDGES):
    ANCHORS[f'tendril{_k}'] = (f'armTips{_k}', tuple(float(round(v, 4)) for v in whole.tip(_k)))
    ANCHORS[f'paddle{_k}'] = (f'footPaddle{_k}', tuple(ways.pt_cyl(_ang, 0.68, 0.02)))

STRIKES = {
    'elder_whip': ('tendril4', 'tendril3'),
    'elder_radiate': ('tendril0', 'tendril1', 'tendril2', 'tendril3', 'tendril4'),
    'elder_stride': ('tendril1', 'tendril2'),
    'elder_stride_2': ('paddle0',),
}
LOOSES = {'elder_disturb': 'emitter'}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger', 'evade': 'run'}

PARTS = {
    'torso': ['root', 'base', 'belly', 'chest', 'neck'],
    'head': ['head', 'mouthRing', 'ciliaL', 'ciliaR'] + [f'eyeStalk{k}' for k in range(5)],
    'emitter': ['emitterBase', 'emitter', 'emitterRing', 'emitterTip'],
    **{f'arm{k}': [f'armStalk{k}', f'armBranch{k}', f'armTips{k}'] for k in range(5)},
    **{f'wing{k}': [f'wingRoot{k}', f'wingMid{k}', f'wingTip{k}', f'wingRibA{k}', f'wingRibB{k}'] for k in range(5)},
    **{f'foot{k}': [f'footHip{k}', f'footKnee{k}', f'footAnkle{k}', f'footPaddle{k}'] for k in range(5)},
}

SEVER = {
    'head': 'kill',
    'emitter': 'kill',
    **{f'arm{k}': 'kill' for k in range(5)},
    **{f'wing{k}': 'kill' for k in range(5)},
    **{f'foot{k}': 'kill' for k in range(5)},
}


_LIMBS = {}


def limbs(sk) -> jointed.Limbed:
    """Pentaradial FK rig: `base -> belly -> chest -> neck -> head` as trunk, all remaining 72 radial/emitter bones `free`."""
    if id(sk) not in _LIMBS:
        trunk = ['base', 'belly', 'chest', 'neck', 'head']
        free = [n for n in sk.names if n not in ('root', *trunk)]
        _LIMBS[id(sk)] = jointed.Limbed(sk, trunk=trunk, arms={}, legs={}, digits={}, free=free)
    return _LIMBS[id(sk)]


def solve(sk, ch):
    return limbs(sk).solve(sk, ch)


def base(sk):
    """Default channel values for clips: `base` at rest, all free bones zeroed (carried fold applied by `carried()`)."""
    return limbs(sk).rest()


def clips(sk):
    import elder_thing_clips as mod
    return mod.clips(sk, __import__(__name__))
