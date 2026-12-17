"""
The Hybrid Mummy ("Imprisoned with the Pharaohs" / "Under the Pyramids": "composite mummies made by the artificial union of human
trunks and limbs with the heads of animals in imitation of the elder gods" — "crocodiles"): its 38-bone composite mummy skeleton.
Sheet: docs/creature_models/hybrid_mummy.md (decided 2026-12-17, Phase 14a).
"""

from __future__ import annotations

import numpy as np

import jointed
import tripo
from rig import Skeleton

import hybrid_mummy_body as made_by
import hybrid_mummy_parts as parts

ID = 'hybrid_mummy'
PLAN = 'jointed'
KIND = 'standard'
HEIGHT, RADIUS = 1.980, 0.396  # data/bodies.ts: `humanoid` at scale 2.2
TRIS = (5000, 2500, 1150)
ACROSS_SEAMS = CLOSED = (1, 2)
WAYS = {'unwrap': 'smart66'}
PAGE = 256
OWN_MATTER = True
SKINS = ['base']
VIEW = (2.8, (0.0, 0.99, 0.05))
DENSITY = {'head': 1.5, 'jaw': 1.35, 'handL': 1.2, 'handR': 1.2}

J = {  # 38-bone skeleton joints measured on the squared Tripo body (hybrid_mummy_body.made), metres
    'hips': (0.0, 0.95, 0.05),
    'spine': (0.0, 1.10, 0.045),
    'belly': (0.0, 1.24, 0.042),
    'chest': (0.0, 1.38, 0.041),
    'neck': (0.0, 1.615, 0.045),
    'head': (0.0, 1.72, 0.04),
    'snout': (0.0, 1.80, 0.54),
    'jaw': (0.0, 1.76, 0.14),
    'chin': (0.0, 1.71, 0.52),
    # Exact left & right arm joints fitted to broader brute shoulders & Tripo's gaunt A-pose arms
    'armL': ((0.10, 1.49, 0.04), (0.245, 1.48, 0.02), (0.425, 1.45, -0.04), (0.635, 1.37, 0.05), (0.725, 1.34, 0.08), (0.675, 1.38, 0.00)),
    'armR': ((-0.10, 1.49, 0.04), (-0.245, 1.49, 0.05), (-0.425, 1.49, 0.18), (-0.545, 1.52, 0.36), (-0.595, 1.54, 0.44), (-0.545, 1.55, 0.31)),
    # Symmetric legs & wrapped feet grounded at y=0
    'legL': ((0.11, 0.90, 0.05), (0.18, 0.52, 0.08), (0.18, 0.115, 0.0), (0.18, 0.02, 0.17), (0.18, 0.02, -0.10)),
    'legR': ((-0.11, 0.90, 0.05), (-0.18, 0.52, 0.08), (-0.18, 0.115, 0.0), (-0.18, 0.02, 0.17), (-0.18, 0.02, -0.10)),
}


class HybridMummy(tripo.Fitted):
    """Our 38-bone composite mummy skeleton weighted to the Tripo body."""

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
    # Core, crocodile head & hinged jaw (8 bones)
    sk.bone('root', None, (0.0, 0.0, 0.0))
    sk.bone('hips', 'root', J['hips'], J['spine'])
    sk.bone('spine', 'hips', J['spine'], J['belly'])
    sk.bone('belly', 'spine', J['belly'], J['chest'])
    sk.bone('chest', 'belly', J['chest'], J['neck'])
    sk.bone('neck', 'chest', J['neck'], J['head'])
    sk.bone('head', 'neck', J['head'], J['snout'])
    sk.bone('jaw', 'head', J['jaw'], J['chin'])
    # Arms (12 bones) & legs (10 bones)
    for s in 'LR':
        cl, sh, el, wr, ti, th = J['arm' + s]
        sk.bone('clavicle' + s, 'chest', cl, sh)
        sk.bone('upperArm' + s, 'clavicle' + s, sh, el)
        sk.bone('foreArm' + s, 'upperArm' + s, el, wr)
        sk.bone('hand' + s, 'foreArm' + s, wr, ti)
        sk.bone('claw' + s, 'hand' + s, ti, np.asarray(ti) + np.array([0.06 if s == 'L' else -0.06, -0.02, 0.03]))
        sk.bone('thumb' + s, 'hand' + s, th, np.asarray(th) + np.array([0.0, -0.04, 0.04]))
        hp, kn, an, to, he = J['leg' + s]
        sk.bone('thigh' + s, 'hips', hp, kn)
        sk.bone('shin' + s, 'thigh' + s, kn, an)
        sk.bone('foot' + s, 'shin' + s, an, to)
        sk.bone('toe' + s, 'foot' + s, (an[0], 0.02, 0.10), to)
        sk.bone('heel' + s, 'foot' + s, (an[0], 0.04, -0.03), he)
    # Gravity-hung loose trailing mummy wrappings (8 bones) + held clay offering jar (`urn`) -> 39 bones
    wa = parts.wrap_anchors(made_by.made().P, J)
    for s in 'LR':
        ap = wa['wrapArm' + s]
        sk.bone(f'wrapArm{s}0', 'foreArm' + s, ap[0], ap[2])
        sk.bone(f'wrapArm{s}1', f'wrapArm{s}0', ap[2], ap[-1])
        hp = wa['wrapHip' + s]
        sk.bone(f'wrapHip{s}0', 'hips', hp[0], hp[2])
        sk.bone(f'wrapHip{s}1', f'wrapHip{s}0', hp[2], hp[-1])
    hr = J['armR'][3]
    sk.bone('urn', 'handR', hr, (hr[0], hr[1] + 0.10, hr[2] + 0.01))
    sk.__class__ = HybridMummy
    return sk


def body():
    return made_by.made().welded()


def clay():
    c = tripo.clay(skeleton(), made_by.made())
    tight = {
        'hips': (0.155, 0.155),
        'spine': (0.155, 0.165),
        'belly': (0.165, 0.172),
        'chest': (0.180, 0.165),
        'neck': (0.120, 0.112),
        'head': (0.105, 0.068),
        'jaw': (0.075, 0.052),
    }
    for s in 'LR':
        tight.update({
            'clavicle' + s: (0.065, 0.045),
            'upperArm' + s: (0.068, 0.055),
            'foreArm' + s: (0.055, 0.045),
            'hand' + s: (0.042, 0.036),
            'claw' + s: (0.032, 0.022),
            'thumb' + s: (0.024, 0.016),
            'thigh' + s: (0.088, 0.068),
            'shin' + s: (0.062, 0.048),
            'foot' + s: (0.045, 0.038),
            'toe' + s: (0.036, 0.025),
            'heel' + s: (0.036, 0.025),
        })
    for p in c.prims:
        if p.bone in tight:
            p.ra, p.rb = tight[p.bone]
        if p.bone == 'head':
            p.a, p.b = np.array([0.0, 1.84, 0.04]), np.array([0.0, 1.82, 0.52])
        elif p.bone == 'jaw':
            p.a, p.b = np.array([0.0, 1.74, 0.14]), np.array([0.0, 1.71, 0.50])
    return c


EXTRA_TRIS = parts.TRIS


def extras(sk, body_p, body_t):
    return parts.pieces(J, body_p)


def spare(sk, points, owner):
    names = np.array(sk.names)[owner]
    return 0.20 * np.isin(names, ['head', 'jaw', 'handL', 'handR', 'clawL', 'clawR'])


ANCHORS = {
    'mouth': ('jaw', (0.0, 1.72, 0.48)),
    'crown': ('head', (0.0, 1.96, 0.02)),
    'handL': ('handL', J['armL'][3]),
    'handR': ('handR', J['armR'][3]),
    'footL': ('footL', (0.18, 0.002, 0.04)),
    'footR': ('footR', (-0.18, 0.002, 0.04)),
}

STRIKES = {
    'mummy_snap': ('mouth',),
    'mummy_slam': ('handL', 'handR'),
    'mummy_grab': ('handL', 'handR'),
    'mummy_swipe': ('handR',),
    'mummy_swipe_2': ('handL',),
}
LOOSES = {'mummy_urn': 'handR'}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'hips': ['hips'],
    'body': ['spine', 'belly', 'chest', 'neck', 'clavicleL', 'clavicleR'],
    'head': ['head'],
    'jaw': ['jaw'],
    'armL': ['upperArmL', 'foreArmL', 'handL', 'clawL', 'thumbL'],
    'armR': ['upperArmR', 'foreArmR', 'handR', 'clawR', 'thumbR', 'urn'],
    'legL': ['thighL', 'shinL', 'footL', 'toeL', 'heelL'],
    'legR': ['thighR', 'shinR', 'footR', 'toeR', 'heelR'],
    'wraps': ['wrapArmL0', 'wrapArmL1', 'wrapArmR0', 'wrapArmR1', 'wrapHipL0', 'wrapHipL1', 'wrapHipR0', 'wrapHipR1'],
}
SCALES = ['urn']
CLOTH = ('wraps',)
SEVER = {'head': 'kill', 'armL': 'kill', 'armR': 'kill', 'legL': 'kill', 'legR': 'kill'}

CHAINS = [
    {'bones': ['wrapArmL0', 'wrapArmL1'], 'stiff': 115.0, 'damp': 8.5, 'weight': 0.08, 'sway': [4.8, 0.3]},
    {'bones': ['wrapArmR0', 'wrapArmR1'], 'stiff': 115.0, 'damp': 8.5, 'weight': 0.08, 'sway': [4.8, 0.8]},
    {'bones': ['wrapHipL0', 'wrapHipL1'], 'stiff': 120.0, 'damp': 9.0, 'weight': 0.08, 'sway': [4.2, 0.5]},
    {'bones': ['wrapHipR0', 'wrapHipR1'], 'stiff': 120.0, 'damp': 9.0, 'weight': 0.08, 'sway': [4.2, 1.1]},
]
FOLLOW = [
    (('spine', 'belly', 'chest', 'neck', 'head'), 3, 0.35),
]
FOLLOW_SKIP = ('mummy_snap', 'mummy_slam', 'mummy_grab', 'mummy_swipe', 'mummy_swipe_2', 'mummy_urn')

_LIMBS = {}


def limbs(sk) -> jointed.Limbed:
    if id(sk) not in _LIMBS:
        _LIMBS[id(sk)] = jointed.Limbed(
            sk,
            trunk=['hips', 'spine', 'belly', 'chest', 'neck', 'head'],
            arms={s: ('clavicle' + s, 'upperArm' + s, 'foreArm' + s, 'hand' + s) for s in 'LR'},
            legs={s: ('thigh' + s, 'shin' + s, 'foot' + s) for s in 'LR'},
            digits={s: ['claw' + s, 'thumb' + s] for s in 'LR'},
            free=['jaw', 'toeL', 'toeR', 'heelL', 'heelR', 'urn',
                  'wrapArmL0', 'wrapArmL1', 'wrapArmR0', 'wrapArmR1',
                  'wrapHipL0', 'wrapHipL1', 'wrapHipR0', 'wrapHipR1'],
        )
    return _LIMBS[id(sk)]


def base(sk, mod=None, hang=True):
    """Stiff processional carried stance: rigid elbows slightly forward, flat-wrapped feet planted squarely."""
    b = limbs(sk).rest()
    b['hips'] = np.array([0.0, 0.0, 0.0])
    for s, m in (('L', 1.0), ('R', -1.0)):
        b['elbow' + s] = (0.60 * m, 0.20, -0.55)
        b['knee' + s] = (0.20 * m, 0.15, 0.90)
        b['hand' + s] = np.array([0.525 * m, 1.24, 0.26])
        b['foot' + s] = np.array([0.18 * m, 0.115, 0.0])
        b['hand' + s + '_rot'] = (0.0, 0.0, 0.0)
        b['foot' + s + '_rot'] = (0.0, 0.0, 0.0)
    return b


def solve(sk, ch):
    return limbs(sk).solve(sk, ch)


def clips(sk):
    import sys
    import hybrid_mummy_clips
    return hybrid_mummy_clips.clips(sk, sys.modules[__name__])
