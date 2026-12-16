"""
The Blind Albino Penguin ("At the Mountains of Madness": "This white, waddling thing was fully six feet high", "only a penguin—albeit
of a huge, unknown species larger than the greatest of the known king penguins, and monstrous in its combined albinism and virtual
eyelessness", "perpetual blackness had destroyed their pigmentation and atrophied their eyes to mere useless slits"): its 24-bone
skeleton and what the game reads of its body. Sheet: docs/creature_models/albino_penguin.md (decided 2026-12-16, Phase 13a).

Its body was generated with Tripo AI (HD v3.5-20261108, unrigged, task 01a2800b-022d-7142-aaaa-200991568ae1) and brought via
tripo_body.py --ahead x. Harmless (`attacks: []`): carries idle, waddling walk, frantic flipper-flapping panic run, turn, four hurts,
stagger and a heavy side-tumble death. Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import jointed
import tripo
from rig import Skeleton

import albino_penguin_body as made_by

ID = 'albino_penguin'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.805, 0.494  # data/bodies.ts: `cone` at scale 1.9 ("fully six feet high")
TRIS = (5000, 2500, 1150)  # standard enemy budget
PAGE = 256
OWN_MATTER = True
SKINS = ['base']
VIEW = (2.6, (0.0, 0.90, 0.0))
DENSITY = {'head': 1.35, 'jaw': 1.25}

J = {  # joints at rest on the grown, centred body (albino_penguin_body.made), metres; left side, right mirrored
    'hips': (0.0, 0.39, -0.02),
    'belly': (0.0, 0.64, 0.02),
    'spine': (0.0, 0.91, 0.05),
    'chest': (0.0, 1.18, 0.06),
    'neck': (0.0, 1.42, 0.04),
    'head': (0.0, 1.56, 0.05),
    'beak': (0.0, 1.63, 0.41),
    'jaw': (0.0, 1.59, 0.19),
    'chin': (0.0, 1.58, 0.39),
    'tail0': (0.0, 0.36, -0.18),
    'tail1': (0.0, 0.22, -0.38),
    'tailTip': (0.0, 0.09, -0.64),
    'flipper': ((0.29, 1.08, 0.04), (0.38, 0.85, 0.04), (0.43, 0.60, 0.03), (0.43, 0.35, -0.03)),
    'leg': ((0.16, 0.38, 0.00), (0.18, 0.22, 0.02), (0.19, 0.08, 0.02), (0.20, 0.02, 0.14), (0.20, 0.00, 0.22)),
}


def mx(p):
    return (-p[0], p[1], p[2])


def side(s):
    return (lambda p: tuple(p)) if s == 'L' else mx


class AlbinoPenguin(tripo.Fitted):
    """Our own 24-bone penguin skeleton, weighted to the Tripo body by region."""

    def dense(self):
        if getattr(self, '_w', None) is None:
            from scipy.spatial import cKDTree
            self._w = made_by.weights(self.names, self, J)
            self._near = cKDTree(made_by.made().P)
        return self._w

    @property
    def body(self):
        return made_by.made()


def skeleton() -> Skeleton:
    sk = Skeleton()
    # Core and head (10 bones)
    sk.bone('root', None, (0, 0, 0))
    sk.bone('hips', 'root', J['hips'], J['belly'])
    sk.bone('belly', 'hips', J['belly'], J['spine'])
    sk.bone('spine', 'belly', J['spine'], J['chest'])
    sk.bone('chest', 'spine', J['chest'], J['neck'])
    sk.bone('neck', 'chest', J['neck'], J['head'])
    sk.bone('head', 'neck', J['head'], J['beak'])
    sk.bone('jaw', 'head', J['jaw'], J['chin'])
    sk.bone('tail0', 'hips', J['tail0'], J['tail1'])
    sk.bone('tail1', 'tail0', J['tail1'], J['tailTip'])
    # Flippers (6 bones) + short legs & webbed feet (8 bones) = 24 bones total
    for s in 'LR':
        f = side(s)
        fu, fm, ft, fe = (f(q) for q in J['flipper'])
        sk.bone('flipperUpper' + s, 'chest', fu, fm, kin=('spine',))
        sk.bone('flipperMid' + s, 'flipperUpper' + s, fm, ft)
        sk.bone('flipperTip' + s, 'flipperMid' + s, ft, fe)
        th, sh, fo, to, te = (f(q) for q in J['leg'])
        sk.bone('thigh' + s, 'hips', th, sh)
        sk.bone('shin' + s, 'thigh' + s, sh, fo)
        sk.bone('foot' + s, 'shin' + s, fo, to)
        sk.bone('toe' + s, 'foot' + s, to, te)
    sk.__class__ = AlbinoPenguin
    return sk


def body():
    return made_by.made().welded()


def clay():
    return tripo.clay(skeleton(), made_by.made())


def spare(sk, points, owner):
    """Keep more triangles on the blind head, beak, eye-slits and broad webbed feet."""
    names = np.array(sk.names)[owner]
    return 0.22 * np.isin(names, ['head', 'jaw', 'footL', 'footR', 'toeL', 'toeR'])


ANCHORS = {
    'beak': ('head', J['beak']),
    'crown': ('head', (0.0, 1.80, 0.05)),
    'footL': ('footL', (0.20, 0.0, 0.08)),
    'footR': ('footR', (-0.20, 0.0, 0.08)),
    'toeL': ('toeL', (0.20, 0.0, 0.20)),
    'toeR': ('toeR', (-0.20, 0.0, 0.20)),
    'flipL': ('flipperTipL', J['flipper'][3]),
    'flipR': ('flipperTipR', mx(J['flipper'][3])),
}

KIND = 'standard'
STRIKES = {}  # harmless (`attacks: []`)
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger', 'evade': 'run'}

PARTS = {
    'body': ['hips', 'belly', 'spine', 'chest', 'neck', 'tail0', 'tail1'],
    'head': ['head'],
    'jaw': ['jaw'],
    'flipperL': ['flipperUpperL', 'flipperMidL', 'flipperTipL'],
    'flipperR': ['flipperUpperR', 'flipperMidR', 'flipperTipR'],
    'footL': ['thighL', 'shinL', 'footL', 'toeL'],
    'footR': ['thighR', 'shinR', 'footR', 'toeR'],
}
SEVER = {'head': 'kill', 'flipperL': 'kill', 'flipperR': 'kill', 'footL': 'kill', 'footR': 'kill'}

CHAINS = []
FOLLOW = [
    (('belly', 'spine', 'chest', 'neck', 'head'), 3, 0.35),
    (('tail0', 'tail1'), 2, 0.4),
]

FLIPPERS = [f'flipper{k}{s}' for s in 'LR' for k in ('Upper', 'Mid', 'Tip')]
_LIMBS = {}


def limbs(sk) -> jointed.Limbed:
    if id(sk) not in _LIMBS:
        _LIMBS[id(sk)] = jointed.Limbed(
            sk,
            trunk=['hips', 'belly', 'spine', 'chest', 'neck', 'head'],
            arms={},
            legs={s: ('thigh' + s, 'shin' + s, 'foot' + s) for s in 'LR'},
            free=['jaw', 'tail0', 'tail1', *FLIPPERS, 'toeL', 'toeR'],
        )
    return _LIMBS[id(sk)]


def base(sk, mod=None, hang=True):
    """Carried upright penguin stance: broad webbed feet planted flat, flippers angled slightly clear of the barrel flanks."""
    b = limbs(sk).rest()
    b['hips'] = np.array([0.0, -0.01, 0.0])  # 1 cm knee slack at rest so IK never locks straight
    for s, m in (('L', 1.0), ('R', -1.0)):
        b['knee' + s] = (0.15 * m, 0.05, 1.0)
        b['foot' + s + '_rot'] = (0.0, 0.0, 0.0)
        b['flipperUpper' + s] = (0.0, 0.0, m * 6.0)
        b['flipperMid' + s] = (0.0, 0.0, -m * 2.0)
        b['flipperTip' + s] = (0.0, 0.0, 0.0)
    return b


def solve(sk, ch):
    return limbs(sk).solve(sk, ch)


def clips(sk):
    import sys
    import albino_penguin_clips
    return albino_penguin_clips.clips(sk, sys.modules[__name__])
