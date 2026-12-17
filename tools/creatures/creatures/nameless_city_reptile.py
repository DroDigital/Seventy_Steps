"""
The Nameless City Reptile ("The Nameless City": "body lines suggesting sometimes the crocodile, sometimes the seal",
"fore legs bore delicate and evidently flexible feet curiously like human hands and fingers", "colossal and protuberant a forehead,
yet the horns and the noselessness and the alligator-like jaw", "gorgeously enrobed in the costliest of fabrics"): its 42-bone
quadruped-with-human-forehands skeleton. Sheet: docs/creature_models/nameless_city_reptile.md (decided 2026-12-17, Phase 14a).
"""

from __future__ import annotations

import numpy as np

import jointed
import tripo
from rig import Skeleton

import nameless_city_reptile_body as made_by
import nameless_city_reptile_parts as parts

ID = 'nameless_city_reptile'
PLAN = 'jointed'
KIND = 'standard'
HEIGHT, RADIUS = 0.990, 0.540  # data/bodies.ts: `quadruped` at scale 1.8
CADENCE = 2.8  # fast low scuttle cap so short limbs never snap across frames at 3.8 m/s
TRIS = (5000, 2500, 1150)  # standard enemy budget
ACROSS_SEAMS = CLOSED = (1, 2)
WAYS = {'unwrap': 'smart66'}
PAGE = 256
OWN_MATTER = True
SKINS = ['base']
VIEW = (2.1, (0.0, 0.36, 0.02))
DENSITY = {'head': 1.45, 'jaw': 1.30, 'handL': 1.25, 'handR': 1.25}

J = {  # 42-bone skeleton joints on the shaped Tripo body, metres
    'hips': (0.0, 0.25, -0.28),
    'spine': (0.0, 0.28, -0.06),
    'chest': (0.0, 0.36, 0.18),
    'neck': (0.0, 0.44, 0.36),
    'head': (0.0, 0.54, 0.50),
    'snout': (0.0, 0.52, 0.84),
    'jaw': (0.0, 0.42, 0.48),
    'chin': (0.0, 0.39, 0.82),
    # 5-bone curled tail following nameless_city_reptile_body.tail_arc
    'tail': (
        (0.0, 0.24, -0.44),
        (0.029, 0.20, -0.60),
        (0.116, 0.16, -0.74),
        (0.247, 0.13, -0.83),
        (0.399, 0.11, -0.87),
        (0.460, 0.10, -0.79),
    ),
    # Forelegs ending in delicate 5-fingered human-like forehands
    'arm': (
        (0.14, 0.38, 0.22),
        (0.24, 0.34, 0.25),
        (0.34, 0.19, 0.31),
        (0.34, 0.068, 0.44),
        (0.33, 0.042, 0.54),
    ),
    'fingers': ((0.33, 0.028, 0.59), (0.33, 0.012, 0.68)),
    'thumb': ((0.27, 0.036, 0.52), (0.21, 0.018, 0.59)),
    # Splayed hind croc-seal legs
    'leg': (
        (0.18, 0.28, -0.26),
        (0.31, 0.16, -0.32),
        (0.35, 0.055, -0.35),
        (0.37, 0.015, -0.23),
    ),
    'heel': ((0.35, 0.045, -0.38), (0.36, 0.015, -0.46)),
}


def mx(p):
    return (-p[0], p[1], p[2])


def side(s):
    return (lambda p: tuple(p)) if s == 'L' else mx


class NamelessReptile(tripo.Fitted):
    """Our 42-bone skeleton weighted to the Tripo desert reptile body."""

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
    # Core, head, jaw & tail (12 bones)
    sk.bone('root', None, (0.0, 0.0, 0.0))
    sk.bone('hips', 'root', J['hips'], J['spine'])
    sk.bone('spine', 'hips', J['spine'], J['chest'])
    sk.bone('chest', 'spine', J['chest'], J['neck'])
    sk.bone('neck', 'chest', J['neck'], J['head'])
    sk.bone('head', 'neck', J['head'], J['snout'])
    sk.bone('jaw', 'head', J['jaw'], J['chin'])
    t = J['tail']
    sk.bone('tail0', 'hips', t[0], t[1])
    sk.bone('tail1', 'tail0', t[1], t[2])
    sk.bone('tail2', 'tail1', t[2], t[3])
    sk.bone('tail3', 'tail2', t[3], t[4])
    sk.bone('tail4', 'tail3', t[4], t[5])
    # Forelegs & human-like hands (14 bones) + Hind legs (10 bones)
    for s in 'LR':
        f = side(s)
        sh, up, fo, wr, ha = (f(q) for q in J['arm'])
        sk.bone('shoulder' + s, 'chest', sh, up)
        sk.bone('upperArm' + s, 'shoulder' + s, up, fo)
        sk.bone('foreArm' + s, 'upperArm' + s, fo, wr)
        sk.bone('wrist' + s, 'foreArm' + s, wr, ha)
        fa, fb = (f(q) for q in J['fingers'])
        ta, tb = (f(q) for q in J['thumb'])
        sk.bone('hand' + s, 'wrist' + s, ha, fa)
        sk.bone('fingers' + s, 'hand' + s, fa, fb)
        sk.bone('thumb' + s, 'hand' + s, ta, tb)
        th, kn, fo_p, to = (f(q) for q in J['leg'])
        sk.bone('thigh' + s, 'hips', th, kn)
        sk.bone('shin' + s, 'thigh' + s, kn, fo_p)
        sk.bone('foot' + s, 'shin' + s, fo_p, to)
        sk.bone('toe' + s, 'foot' + s, f((0.36, 0.03, -0.29)), to)
        ha0, ha1 = (f(q) for q in J['heel'])
        sk.bone('heel' + s, 'foot' + s, ha0, ha1)
    # Flush surface-contoured tattered royal desert strips (6 bones) + held sandstone shard bone -> 43 bones
    anch = parts.cloth_anchors(made_by.made().P)
    for s in 'LR':
        rp = anch['robe' + s]
        sk.bone('robe' + s, 'chest', rp[0], rp[-1])
    hp = anch['hem']
    sk.bone('hemB0', 'chest', hp[0], hp[2])
    sk.bone('hemB1', 'hemB0', hp[2], hp[-1])
    for s in 'LR':
        sp = anch['sash' + s]
        sk.bone('sash' + s, 'spine', sp[0], sp[-1])
    hr = J['arm'][4]
    sk.bone('shard', 'handR', (-hr[0], hr[1], hr[2]), (-hr[0], hr[1], hr[2] + 0.08))
    sk.__class__ = NamelessReptile
    return sk


def body():
    return made_by.made().welded()


def clay():
    c = tripo.clay(skeleton(), made_by.made())
    tight = {
        'hips': (0.120, 0.130),
        'spine': (0.145, 0.145),
        'chest': (0.150, 0.140),
        'neck': (0.115, 0.100),
        'head': (0.100, 0.064),
        'jaw': (0.052, 0.038),
        'tail0': (0.100, 0.082),
        'tail1': (0.088, 0.070),
        'tail2': (0.070, 0.052),
        'tail3': (0.052, 0.036),
        'tail4': (0.036, 0.022),
    }
    for s in 'LR':
        tight.update({
            'shoulder' + s: (0.072, 0.072),
            'upperArm' + s: (0.062, 0.050),
            'foreArm' + s: (0.048, 0.040),
            'wrist' + s: (0.036, 0.034),
            'hand' + s: (0.035, 0.032),
            'fingers' + s: (0.030, 0.020),
            'thumb' + s: (0.022, 0.015),
            'thigh' + s: (0.082, 0.062),
            'shin' + s: (0.058, 0.042),
            'foot' + s: (0.038, 0.034),
            'toe' + s: (0.028, 0.020),
            'heel' + s: (0.028, 0.020),
        })
    for p in c.prims:
        if p.bone in tight:
            p.ra, p.rb = tight[p.bone]
        if p.bone == 'head':
            p.a, p.b = np.array([0.0, 0.56, 0.50]), np.array([0.0, 0.54, 0.82])
        elif p.bone == 'jaw':
            p.a, p.b = np.array([0.0, 0.42, 0.50]), np.array([0.0, 0.41, 0.82])
    return c


EXTRA_TRIS = parts.TRIS


def extras(sk, body_p, body_t):
    return parts.pieces(J, body_p)


def spare(sk, points, owner):
    names = np.array(sk.names)[owner]
    return 0.22 * np.isin(names, ['head', 'jaw', 'handL', 'handR', 'fingersL', 'fingersR'])


ANCHORS = {
    'mouth': ('jaw', (0.0, 0.43, 0.78)),
    'crown': ('head', (0.0, 0.78, 0.50)),
    'handL': ('handL', J['arm'][4]),
    'handR': ('handR', mx(J['arm'][4])),
    'footL': ('footL', (0.36, 0.004, -0.31)),
    'footR': ('footR', (-0.36, 0.004, -0.31)),
    'tailTip': ('tail4', J['tail'][5]),
}

STRIKES = {
    'nameless_snap': ('mouth',),
    'nameless_tail': ('tailTip',),
    'nameless_rush': ('mouth', 'handL', 'handR'),
    'nameless_rend': ('handL',),
    'nameless_rend_2': ('handR',),
    'nameless_rend_3': ('mouth', 'handL', 'handR'),
}
LOOSES = {'nameless_shard': 'handR'}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'hips': ['hips'],
    'body': ['spine'],
    'chest': ['chest', 'neck'],
    'head': ['head'],
    'jaw': ['jaw'],
    'tail': ['tail0', 'tail1', 'tail2', 'tail3', 'tail4'],
    'armL': ['shoulderL', 'upperArmL', 'foreArmL', 'wristL', 'handL', 'fingersL', 'thumbL'],
    'armR': ['shoulderR', 'upperArmR', 'foreArmR', 'wristR', 'handR', 'fingersR', 'thumbR', 'shard'],
    'legL': ['thighL', 'shinL', 'footL', 'toeL', 'heelL'],
    'legR': ['thighR', 'shinR', 'footR', 'toeR', 'heelR'],
    'robe': ['robeL', 'robeR', 'hemB0', 'hemB1', 'sashL', 'sashR'],
}
SCALES = ['shard']
CLOTH = ('robe',)
SEVER = {'head': 'kill', 'armL': 'kill', 'armR': 'kill', 'legL': 'kill', 'legR': 'kill', 'tail': 'kill'}

CHAINS = [
    {'bones': ['robeL'], 'stiff': 115.0, 'damp': 8.5, 'weight': 0.08, 'sway': [5.0, 0.4]},
    {'bones': ['robeR'], 'stiff': 115.0, 'damp': 8.5, 'weight': 0.08, 'sway': [5.0, 0.9]},
    {'bones': ['hemB0', 'hemB1'], 'stiff': 110.0, 'damp': 8.0, 'weight': 0.09, 'sway': [5.5, 0.6]},
    {'bones': ['sashL'], 'stiff': 120.0, 'damp': 9.0, 'weight': 0.07, 'sway': [4.8, 0.2]},
    {'bones': ['sashR'], 'stiff': 120.0, 'damp': 9.0, 'weight': 0.07, 'sway': [4.8, 0.7]},
]
FOLLOW = [
    (('spine', 'chest', 'neck', 'head'), 3, 0.35),
]
FOLLOW_SKIP = ('nameless_snap', 'nameless_tail', 'nameless_rush', 'nameless_rend', 'nameless_rend_2', 'nameless_rend_3', 'nameless_shard')

_LIMBS = {}


def limbs(sk) -> jointed.Limbed:
    if id(sk) not in _LIMBS:
        _LIMBS[id(sk)] = jointed.Limbed(
            sk,
            trunk=['hips', 'spine', 'chest', 'neck', 'head'],
            arms={s: ('shoulder' + s, 'upperArm' + s, 'foreArm' + s, 'wrist' + s) for s in 'LR'},
            legs={s: ('thigh' + s, 'shin' + s, 'foot' + s) for s in 'LR'},
            digits={},
            free=['jaw', 'tail0', 'tail1', 'tail2', 'tail3', 'tail4',
                  'handL', 'handR', 'fingersL', 'fingersR', 'thumbL', 'thumbR', 'shard',
                  'toeL', 'toeR', 'heelL', 'heelR',
                  'robeL', 'robeR', 'hemB0', 'hemB1', 'sashL', 'sashR'],
        )
    return _LIMBS[id(sk)]


def base(sk, mod=None, hang=True):
    """Low croc-seal crawling carried stance: human-like forehands and hind feet planted squarely."""
    b = limbs(sk).rest()
    b['hips'] = np.array([0.0, 0.0, 0.0])
    for s, m in (('L', 1.0), ('R', -1.0)):
        b['elbow' + s] = (0.70 * m, 0.25, -0.35)
        b['knee' + s] = (0.65 * m, 0.20, 0.20)
        b['hand' + s] = np.array([0.34 * m, 0.068, 0.44])
        b['foot' + s] = np.array([0.35 * m, 0.055, -0.35])
        b['hand' + s + '_rot'] = (0.0, 0.0, 0.0)
        b['foot' + s + '_rot'] = (0.0, 0.0, 0.0)
    return b


def solve(sk, ch):
    return limbs(sk).solve(sk, ch)


def clips(sk):
    import sys
    import nameless_city_reptile_clips
    return nameless_city_reptile_clips.clips(sk, sys.modules[__name__])
