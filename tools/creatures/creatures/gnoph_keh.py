"""
The Gnoph-keh ("Polaris": "the hairy, long-armed, cannibal Gnophkehs"; "The Horror in the Museum": "the sharp horn of Gnoph-keh, the
hairy myth-thing of the Greenland ice, that walked sometimes on two legs, sometimes on four, and sometimes on six"): its 44-bone
six-limbed skeleton and what the game reads of its body. Sheet: docs/creature_models/gnoph_keh.md (decided 2026-12-16, Phase 13a).

Its base polar-horror body was generated with Tripo AI (HD v3.5-20261108, unrigged, task 01a28011-9718-77b1-984a-7b9fdb82013b, gen a2)
and brought via tripo_body.py --ahead x. Its stray asymmetrical brow horn is trimmed into the skull dome (gnoph_keh_body.py), and its
single sharp curved snout/brow horn and middle pair of shaggy clawed rib-limbs are added in code (gnoph_keh_parts.py). Its 44-bone
skeleton shifts among 4 limbs (walk), 6 limbs (run, gnoph_rush), and 2 hind legs (gnoph_sweep, gnoph_howl). Left +x, ahead +z; metres.
"""

from __future__ import annotations

import numpy as np

import jointed
import tripo
from rig import Skeleton

import gnoph_keh_body as made_by
import gnoph_keh_parts as parts

ID = 'gnoph_keh'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.955, 0.506  # data/bodies.ts: `hunched` at scale 2.3
OVER = 0.15  # reared horned crown reaches ~2.10 m (its entity's `model.over`)
TRIS = (5000, 2500, 1150)  # standard enemy budget
ACROSS_SEAMS = CLOSED = (1, 2)  # shaggy fur tufts closed before lighter-LOD collapse
WAYS = {'unwrap': 'smart66'}  # smart 66-deg projection keeps shaggy polar fur texel density clean
PAGE = 256
OWN_MATTER = True
SKINS = ['base']
VIEW = (3.0, (0.0, 0.98, 0.0))
DENSITY = {'head': 1.35, 'jaw': 1.25, 'horn': 1.25}

J = {  # joints at rest on the grown, squared body (gnoph_keh_body.made), metres; left side, right mirrored
    'hips': (0.0, 0.88, -0.22),
    'belly': (0.0, 1.12, -0.18),
    'chest': (0.0, 1.38, -0.06),
    'neck': (0.0, 1.50, 0.12),
    'head': (0.0, 1.50, 0.24),
    'snout': (0.0, 1.40, 0.54),
    'jaw': (0.0, 1.39, 0.34),
    'chin': (0.0, 1.24, 0.50),
    'horn': (0.0, 1.47, 0.48),
    'hornTip': (0.0, 1.60, 0.78),
    # Upper long arms: clav -> shoulder -> elbow -> wrist -> hand -> claw (+ thumb)
    'arm': ((0.18, 1.46, 0.00), (0.44, 1.40, -0.01), (0.68, 0.99, -0.12), (0.72, 0.55, 0.16), (0.71, 0.38, 0.15), (0.67, 0.24, 0.17)),
    'thumb': ((0.64, 0.46, 0.20), (0.58, 0.34, 0.24)),
    # Middle clawed rib-limbs: root on mid-lower ribs (clear of thighs) -> elbow -> wrist -> palm -> claws
    'mid': ((0.25, 1.15, 0.14), (0.43, 0.96, 0.24), (0.42, 0.72, 0.36), (0.39, 0.56, 0.42), (0.36, 0.42, 0.46)),
    # Stout plantigrade hind legs: thigh -> knee -> ankle -> foot -> toe (+ heel)
    'leg': ((0.24, 0.82, -0.18), (0.26, 0.48, -0.09), (0.25, 0.15, -0.18), (0.27, 0.05, -0.05), (0.28, 0.01, 0.10)),
    'heel': ((0.25, 0.10, -0.22), (0.25, 0.02, -0.34)),
    # Dorsal mane / shag strips over the hunched shoulders
    'shag': (((0.0, 1.56, -0.16), (0.0, 1.72, -0.28)),
             ((0.18, 1.54, -0.14), (0.28, 1.68, -0.26)),
             ((-0.18, 1.54, -0.14), (-0.28, 1.68, -0.26)),
             ((0.0, 1.38, -0.26), (0.0, 1.32, -0.44))),
}


def mx(p):
    return (-p[0], p[1], p[2])


def side(s):
    return (lambda p: tuple(p)) if s == 'L' else mx


class GnophKeh(tripo.Fitted):
    """Our 44-bone six-limbed skeleton weighted to the Tripo body by region."""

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
    # Core and head (8 bones)
    sk.bone('root', None, (0, 0, 0))
    sk.bone('hips', 'root', J['hips'], J['belly'])
    sk.bone('belly', 'hips', J['belly'], J['chest'])
    sk.bone('chest', 'belly', J['chest'], J['neck'])
    sk.bone('neck', 'chest', J['neck'], J['head'])
    sk.bone('head', 'neck', J['head'], J['snout'])
    sk.bone('jaw', 'head', J['jaw'], J['chin'])
    sk.bone('horn', 'head', J['horn'], J['hornTip'])
    # Upper long arms (12 bones), middle rib-limbs (10 bones), hind legs (10 bones)
    for s in 'LR':
        f = side(s)
        cl, sh, el, wr, ha, tip = (f(q) for q in J['arm'])
        sk.bone('clavicle' + s, 'chest', cl, sh)
        sk.bone('upperArm' + s, 'clavicle' + s, sh, el)
        sk.bone('foreArm' + s, 'upperArm' + s, el, wr)
        sk.bone('hand' + s, 'foreArm' + s, wr, ha)
        sk.bone('claw' + s, 'hand' + s, ha, tip)
        ta, tb = (f(q) for q in J['thumb'])
        sk.bone('thumb' + s, 'hand' + s, ta, tb)
        ms, mu, mf, mh, mc = (f(q) for q in J['mid'])
        sk.bone('midShoulder' + s, 'belly', ms, mu, kin=('chest',))
        sk.bone('midUpper' + s, 'midShoulder' + s, mu, mf)
        sk.bone('midFore' + s, 'midUpper' + s, mf, mh)
        sk.bone('midHand' + s, 'midFore' + s, mh, mc)
        sk.bone('midClaw' + s, 'midHand' + s, mc, (mc[0], mc[1] - 0.08, mc[2] + 0.05))
        th, kn, an, fo, to = (f(q) for q in J['leg'])
        sk.bone('thigh' + s, 'hips', th, kn)
        sk.bone('shin' + s, 'thigh' + s, kn, an)
        sk.bone('foot' + s, 'shin' + s, an, fo)
        sk.bone('toe' + s, 'foot' + s, fo, to)
        ha0, ha1 = (f(q) for q in J['heel'])
        sk.bone('heel' + s, 'foot' + s, ha0, ha1)
    # Dorsal shag (4 bones) -> 8 + 12 + 10 + 10 + 4 = 44 bones total
    for k, (a, b) in enumerate(J['shag']):
        sk.bone(f'shag{k}', 'chest', a, b)
    sk.__class__ = GnophKeh
    return sk


def body():
    return made_by.made().welded()


def clay():
    c = tripo.clay(skeleton(), made_by.made())
    # Keep `head` capsule tight on the skull so a cut on the projecting horn hits `horn` cleanly
    for p in c.prims:
        if p.bone == 'head':
            p.b = np.array([0.0, 1.44, 0.42])
            p.ra, p.rb = 0.18, 0.17
    # Add hurt capsules for our code-built horn (clear of head snout) and middle clawed limbs
    c.cone('horn', (0.0, 1.56, 0.65), J['hornTip'], 0.036, 0.012)
    for s in 'LR':
        f = side(s)
        ms, mu, mf, mh, mc = (f(q) for q in J['mid'])
        c.cone('midUpper' + s, ms, mu, 0.06, 0.05)
        c.cone('midFore' + s, mu, mf, 0.05, 0.04)
        c.cone('midHand' + s, mf, mh, 0.045, 0.04)
        c.cone('midClaw' + s, mh, mc, 0.04, 0.025)
    return c


EXTRA_TRIS = parts.TRIS


def extras(sk, body_p, body_t):
    return parts.pieces(J)


def spare(sk, points, owner):
    names = np.array(sk.names)[owner]
    return 0.20 * np.isin(names, ['head', 'jaw', 'handL', 'handR', 'clawL', 'clawR'])


ANCHORS = {
    'hornTip': ('horn', J['hornTip']),
    'mouth': ('jaw', (0.0, 1.32, 0.50)),
    'crown': ('head', (0.0, 1.66, 0.24)),
    'clawL': ('clawL', J['arm'][5]),
    'clawR': ('clawR', mx(J['arm'][5])),
    'handL': ('handL', J['arm'][4]),
    'handR': ('handR', mx(J['arm'][4])),
    'midClawL': ('midClawL', J['mid'][4]),
    'midClawR': ('midClawR', mx(J['mid'][4])),
    'footL': ('footL', (0.27, 0.0, -0.04)),
    'footR': ('footR', (-0.27, 0.0, -0.04)),
}

KIND = 'standard'
STRIKES = {
    'gnoph_gore': ('hornTip', 'mouth'),
    'gnoph_sweep': ('clawR', 'handR'),
    'gnoph_maul': ('clawL', 'handL'),
    'gnoph_maul_2': ('midClawR',),
    'gnoph_maul_3': ('clawL', 'clawR', 'handL', 'handR'),
    'gnoph_rush': ('hornTip', 'mouth'),
}
LOOSES = {'gnoph_ice': 'clawR'}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'hips': ['hips'],
    'body': ['belly', 'chest', 'neck', 'shag0', 'shag1', 'shag2', 'shag3'],
    'head': ['head'],
    'jaw': ['jaw'],
    'horn': ['horn'],
    'armL': ['clavicleL', 'upperArmL', 'foreArmL', 'handL', 'clawL', 'thumbL'],
    'armR': ['clavicleR', 'upperArmR', 'foreArmR', 'handR', 'clawR', 'thumbR'],
    'midArmL': ['midShoulderL', 'midUpperL', 'midForeL', 'midHandL', 'midClawL'],
    'midArmR': ['midShoulderR', 'midUpperR', 'midForeR', 'midHandR', 'midClawR'],
    'legL': ['thighL', 'shinL', 'footL', 'toeL', 'heelL'],
    'legR': ['thighR', 'shinR', 'footR', 'toeR', 'heelR'],
}
SEVER = {'head': 'kill', 'horn': 'kill', 'armL': 'kill', 'armR': 'kill', 'midArmL': 'kill', 'midArmR': 'kill', 'legL': 'kill', 'legR': 'kill'}

CHAINS = [
    {'bones': ['shag0'], 'stiff': 120.0, 'damp': 8.0, 'weight': 0.14, 'sway': [5.0, 0.6]},
    {'bones': ['shag1'], 'stiff': 115.0, 'damp': 8.0, 'weight': 0.14, 'sway': [5.5, 0.75]},
    {'bones': ['shag2'], 'stiff': 115.0, 'damp': 8.0, 'weight': 0.14, 'sway': [5.5, 0.85]},
    {'bones': ['shag3'], 'stiff': 105.0, 'damp': 7.5, 'weight': 0.16, 'sway': [4.5, 0.5]},
]
FOLLOW = [
    (('belly', 'chest', 'neck', 'head'), 3, 0.35),
]
FOLLOW_SKIP = ('gnoph_gore', 'gnoph_sweep', 'gnoph_maul', 'gnoph_maul_2', 'gnoph_maul_3', 'gnoph_rush', 'gnoph_ice')

SHAG = [f'shag{k}' for k in range(4)]
MIDS = [f'mid{k}{s}' for s in 'LR' for k in ('Shoulder', 'Upper', 'Fore', 'Hand', 'Claw')]
_LIMBS = {}


def limbs(sk) -> jointed.Limbed:
    if id(sk) not in _LIMBS:
        _LIMBS[id(sk)] = jointed.Limbed(
            sk,
            trunk=['hips', 'belly', 'chest', 'neck', 'head'],
            arms={
                'L': ('clavicleL', 'upperArmL', 'foreArmL', 'handL'),
                'R': ('clavicleR', 'upperArmR', 'foreArmR', 'handR'),
            },
            legs={s: ('thigh' + s, 'shin' + s, 'foot' + s) for s in 'LR'},
            digits={s: ['claw' + s, 'thumb' + s] for s in 'LR'},
            free=['jaw', 'horn', *MIDS, 'toeL', 'toeR', 'heelL', 'heelR', *SHAG],
        )
    return _LIMBS[id(sk)]


def base(sk, mod=None, hang=True):
    """Carried hunched polar stance: stout hind feet planted, long upper arms hanging clear near the snow, middle rib-limbs coiled ready."""
    b = limbs(sk).rest()
    b['hips'] = np.array([0.0, -0.02, 0.0])
    for s, m in (('L', 1.0), ('R', -1.0)):
        b['elbow' + s] = (0.75 * m, 0.2, -0.65)
        b['knee' + s] = (0.2 * m, 0.1, 1.0)
        b['hand' + s] = np.array([0.66 * m, 0.48, 0.16])
        b['foot' + s] = np.array([0.27 * m, 0.15, -0.14])
        b['foot' + s + '_rot'] = (0.0, m * 5.0, 0.0)
    return b


def solve(sk, ch):
    return limbs(sk).solve(sk, ch)


def clips(sk):
    import sys
    import gnoph_keh_clips
    return gnoph_keh_clips.clips(sk, sys.modules[__name__])
