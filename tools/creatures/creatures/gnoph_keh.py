"""
The Gnoph-keh ("Polaris": "the hairy, long-armed, cannibal Gnophkehs"; "The Horror in the Museum": "the sharp horn of Gnoph-keh, the
hairy myth-thing of the Greenland ice, that walked sometimes on two legs, sometimes on four, and sometimes on six"): its 44-bone
six-limbed skeleton and what the game reads of its body. Sheet: docs/creature_models/gnoph_keh.md (decided 2026-12-16, Phase 13a).

Its body was generated with Tripo AI (HD v3.5-20261108, unrigged, task 01a28011-9718-77b1-984a-7b9fdb82013b, gen a2) and brought via
tripo_body.py --ahead x; its horn and its middle limbs are that body's own too (gnoph_keh_body.py). Its 44-bone skeleton shifts among 4
limbs (walk), 6 limbs (run, gnoph_rush), and 2 hind legs (gnoph_sweep, gnoph_howl). Left +x, ahead +z; metres.
"""

from __future__ import annotations

import numpy as np

import jointed
import tripo
from rig import IDENT, Skeleton, qinv, qmul, qrot, quat, slerp

import gnoph_keh_body as made_by

ID = 'gnoph_keh'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.955, 0.506  # data/bodies.ts: `hunched` at scale 2.3
OVER = 0.34  # reared up its horn's point reaches 2.29 m (its entity's `model.over`)
TRIS = (14000, 6500, 2600)  # its tufts, and six limbs of them
ACROSS_SEAMS = CLOSED = (1, 2)  # shaggy fur tufts closed before lighter-LOD collapse
WAYS = {'unwrap': 'smart66'}  # smart 66-deg projection keeps shaggy polar fur texel density clean
PAGE = 256
OWN_MATTER = True
SKINS = ['base']
VIEW = (3.0, (0.0, 0.98, 0.0))
DENSITY = {'head': 1.35, 'jaw': 1.25, 'horn': 1.25}

J = {  # joints at rest on the grown, squared body (gnoph_keh_body.made), metres: its limbs each where it was made (`side`), but the middle pair, mirrored
    'hips': (0.0, 0.88, -0.22),
    'belly': (0.0, 1.12, -0.18),
    'chest': (0.0, 1.38, -0.06),
    'neck': (0.0, 1.50, 0.12),
    'head': (0.04, 1.50, 0.24),
    'snout': (0.10, 1.40, 0.54),
    'jaw': (0.08, 1.39, 0.34),
    'chin': (0.11, 1.24, 0.50),
    # Upper long arms: clav -> shoulder -> elbow -> wrist -> knuckles -> claws (+ thumb)
    'clavicle': (0.18, 1.46, 0.00),
    'arm': made_by.ARM,
    'thumb': made_by.THUMB,
    # Middle clawed rib-limbs: root on mid-lower ribs (clear of thighs) -> elbow -> wrist -> knuckles -> claws
    'mid': made_by.MID,
    # Hind legs: hip -> knee -> ankle -> ball -> claws (+ heel)
    'leg': made_by.LEG,
    'heel': made_by.HEEL,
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
    sk.bone('horn', 'head', made_by.HORN_ROOT, made_by.HORN_TIP)
    # Upper long arms (12 bones), middle rib-limbs (10 bones), hind legs (10 bones)
    for s in 'LR':
        f = side(s)
        sh, el, wr, ha, tip = J['arm'][s]
        sk.bone('clavicle' + s, 'chest', f(J['clavicle']), sh)
        sk.bone('upperArm' + s, 'clavicle' + s, sh, el)
        sk.bone('foreArm' + s, 'upperArm' + s, el, wr)
        sk.bone('hand' + s, 'foreArm' + s, wr, ha)
        sk.bone('claw' + s, 'hand' + s, ha, tip)
        sk.bone('thumb' + s, 'hand' + s, *J['thumb'][s])
        ms, mu, mf, mh, mc = (f(q) for q in J['mid'])
        sk.bone('midShoulder' + s, 'belly', ms, mu, kin=('chest',))
        sk.bone('midUpper' + s, 'midShoulder' + s, mu, mf)
        sk.bone('midFore' + s, 'midUpper' + s, mf, mh)
        sk.bone('midHand' + s, 'midFore' + s, mh, mc)
        sk.bone('midClaw' + s, 'midHand' + s, mc, (mc[0], mc[1] - 0.08, mc[2] + 0.05))
        th, kn, an, fo, to = J['leg'][s]
        sk.bone('thigh' + s, 'hips', th, kn)
        sk.bone('shin' + s, 'thigh' + s, kn, an)
        sk.bone('foot' + s, 'shin' + s, an, fo)
        sk.bone('toe' + s, 'foot' + s, fo, to)
        sk.bone('heel' + s, 'foot' + s, *J['heel'][s])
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
            p.b = np.array([0.08, 1.44, 0.44])
            p.ra, p.rb = 0.18, 0.16
    return c


def spare(sk, points, owner):
    names = np.array(sk.names)[owner]
    return 0.20 * np.isin(names, ['head', 'jaw', 'horn', *(b + s for b in ('hand', 'claw', 'thumb', 'midHand', 'midClaw') for s in 'LR')])


ANCHORS = {
    'hornTip': ('horn', made_by.HORN_TIP),
    'mouth': ('jaw', (0.10, 1.30, 0.50)),
    'crown': ('head', (0.02, 1.68, 0.24)),
    'clawL': ('clawL', J['arm']['L'][4]),
    'clawR': ('clawR', J['arm']['R'][4]),
    'handL': ('handL', J['arm']['L'][3]),
    'handR': ('handR', J['arm']['R'][3]),
    'midClawL': ('midClawL', J['mid'][4]),
    'midClawR': ('midClawR', mx(J['mid'][4])),
    'footL': ('footL', (J['leg']['L'][3][0], 0.0, J['leg']['L'][3][2])),
    'footR': ('footR', (J['leg']['R'][3][0], 0.0, J['leg']['R'][3][2])),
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
            digit_axes={s: (CLOSES[s], INWARD[s]) for s in 'LR'},  # (its hands hang, and close toward its body)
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


WRIST = 30.0, 50.0  # degrees a long arm's hand turns on its forearm from how it grew there: freely up to the first, never past the second
ROLL = 60.0, 100.0  # and how far it turns over, about its forearm, with half of that turn the forearm's own
INWARD = {'L': (-1.0, 0.0, 0.0), 'R': (1.0, 0.0, 0.0)}  # where a long hand's palm looks as it hangs at rest, its thumb ahead
CLOSES = {'L': (0.0, 0.0, -1.0), 'R': (0.0, 0.0, 1.0)}  # and the way about which it closes on its palm


def _held(turned, freely, most):
    """A turn (degrees) as far as a joint takes it: freely up to the one, never past the other."""
    room = most - freely
    return turned if abs(turned) <= freely else np.sign(turned) * (freely + room * np.tanh((abs(turned) - freely) / room))


def solve(sk, ch):
    """As its channels have it, but no hand is held where its wrist could not bring it. A long hand is keyed by its own turn in the model (`hand<S>_rot`); or it
    goes on from its forearm, as far as `wrist<S>` says (0 to 1), closed on its palm by `hook<S>` degrees. `face<S>` is the way its palm is to look, as near as
    turning it over about the forearm brings it (nothing: as it comes)."""
    rot, pos, said = limbs(sk).solve(sk, ch)
    turned = {}
    for name in sk.names:  # (each bone's turn in the model, for the palms)
        up = sk.parent[sk.index(name)]
        own = rot.get(name, IDENT)
        turned[name] = own if up < 0 else qmul(turned[sk.names[up]], own)
    for s in 'LR':
        q = rot.get('hand' + s, IDENT)
        q = q if q[3] >= 0.0 else -q
        by = float(np.degrees(2.0 * np.arccos(min(q[3], 1.0))))
        if by > WRIST[0]:
            q = slerp(IDENT, q, _held(by, *WRIST) / by)
        q = slerp(q, quat(CLOSES[s], float(ch.v('hook' + s, (0.0,))[0])), float(np.clip(ch.v('wrist' + s, (0.0,))[0], 0.0, 1.0)))
        along = sk.head[sk.index('hand' + s)] - sk.head[sk.index('foreArm' + s)]
        along = along / np.linalg.norm(along)
        looks = np.asarray(INWARD[s]) - along * (np.asarray(INWARD[s]) @ along)
        looks = looks / np.linalg.norm(looks)
        want = qrot(qinv(turned['foreArm' + s]), np.asarray(ch.v('face' + s), float))
        want = want - along * (want @ along)
        size = float(np.linalg.norm(want))
        if size > 1e-6:
            over = float(np.degrees(np.arctan2(np.cross(looks, want) @ along, looks @ want)))
            half = quat(along, 0.5 * _held(over, *ROLL) * min(size / 0.5, 1.0))
            rot['foreArm' + s] = qmul(rot.get('foreArm' + s, IDENT), half)
            q = qmul(half, q)
        rot['hand' + s] = q
    return rot, pos, said


def clips(sk):
    import sys
    import gnoph_keh_clips
    return gnoph_keh_clips.clips(sk, sys.modules[__name__])
