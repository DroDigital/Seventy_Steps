"""
The night-gaunt (The Dream-Quest of Unknown Kadath: "shocking and uncouth black beings with smooth, oily, whale-like surfaces, unpleasant
horns that curved inward toward each other, bat-wings whose beating made no sound, ugly prehensile paws, and barbed tails that lashed
needlessly and disquietingly ... no faces at all"): its skeleton and what the game reads of its body. The sheet is
docs/creature_models/night_gaunt.md (Phase 16, built in 16a, 2026-12-21).

Its body was generated with Tripo AI from the sheet's prompt (the sheet has the prompt and the task): a lean black flyer, the blank where
a face ought to be, two horns curving in toward each other, bat-wings half open on its back, long hanging arms on prehensile paws, the
legs in mid-stride and a long thin tail with a barb. tripo_body.py brought it unrigged to build/night_gaunt/body.npz (`--ahead x`);
night_gaunt_body.py grows it and weights it to this skeleton, its own: the trunk to the blank head and its two horns, each arm a
collar, an upper arm, a forearm, the paw and its fingers closing as one, each leg a thigh, a shin and the foot, each wing an arm and a
forearm to the wrist's knob and three fingers spreading the web, and the tail six bones to the barb. The game draws it `HOVER` up (its
archetype's hover, always: it has no `fliesIn`), and it hangs `HANG` lower than its rest in every clip, so that it looms over a man
with its feet a little under his chest. Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import jointed
import tripo
from rig import Skeleton, euler, qinv, qmul, qrot

import night_gaunt_body as made_by

ID = 'night_gaunt'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.96, 0.70  # data/bodies.ts: the horns' tips at 1.96 m
TRIS = (5000, 2500, 1150)  # a standard enemy's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 256
OWN_MATTER = True  # its page's own colour is what the game tones it from (2026-12-24)
VIEW = (3.6, (0.0, 1.0, 0.0))
DENSITY = {'head': 1.3, 'handL': 1.3, 'handR': 1.3, 'clawsL': 1.3, 'clawsR': 1.3}
HOVER = 2.5  # metres the game draws it above its ground (flyer_swoop's hover): check.py holds what strikes there
HANG = (0.0, -1.6, 0.0)  # every clip carries the whole body this far below its rest: drawn 2.5 m up, its feet hang 0.9 m off the ground

J = {  # its joints at rest, read on the body as grown (night_gaunt_body), metres
    'hips': (0.0, 0.98, 0.14), 'spine': (0.0, 1.15, 0.15), 'chest': (0.0, 1.32, 0.17), 'neck': (0.0, 1.47, 0.18),
    'head': (0.0, 1.6, 0.26), 'crown': (0.0, 1.8, 0.37), 'face': (0.0, 1.7, 0.46),
    'L': {'clav': (0.05, 1.43, 0.1), 'shoulder': (0.2, 1.42, 0.03), 'elbow': (0.235, 1.13, 0.11), 'wrist': (0.262, 0.92, 0.21),
          'knuckle': (0.255, 0.81, 0.23), 'tips': (0.235, 0.7, 0.235),
          'hip': (0.075, 0.97, 0.14), 'knee': (0.08, 0.58, 0.04), 'ankle': (0.04, 0.13, -0.12), 'toe': (0.075, 0.0, 0.12),
          'wroot': (0.12, 1.6, -0.02), 'welbow': (0.3, 1.75, 0.1), 'wwrist': (0.455, 1.89, 0.195),
          'webs': ((1.12, 1.515, -0.095), (0.819, 1.34, -0.152), (0.51, 1.218, -0.181)),
          'horn': ((0.075, 1.78, 0.31), (0.1, 1.955, 0.2))},
    'R': {'clav': (-0.05, 1.43, 0.1), 'shoulder': (-0.2, 1.42, 0.04), 'elbow': (-0.247, 1.13, 0.104), 'wrist': (-0.279, 0.92, 0.17),
          'knuckle': (-0.27, 0.81, 0.2), 'tips': (-0.24, 0.7, 0.18),
          'hip': (-0.075, 0.97, 0.14), 'knee': (-0.088, 0.64, 0.36), 'ankle': (-0.06, 0.15, 0.11), 'toe': (-0.09, 0.0, 0.33),
          'wroot': (-0.12, 1.6, -0.02), 'welbow': (-0.3, 1.75, 0.12), 'wwrist': (-0.457, 1.9, 0.193),
          'webs': ((-1.12, 1.509, -0.027), (-0.826, 1.344, -0.095), (-0.523, 1.21, -0.161)),
          'horn': ((-0.075, 1.78, 0.31), (-0.1, 1.955, 0.2))},
    # the tail's line from its root under the rump to the barb's point, as it curls behind and to its left
    'tail': ((0.0, 0.9, -0.02), (0.047, 0.755, -0.121), (0.121, 0.653, -0.171), (0.218, 0.561, -0.251), (0.34, 0.503, -0.332),
             (0.478, 0.492, -0.409), (0.594, 0.402, -0.46)),
}
TAIL = [f'tail{k}' for k in range(1, 7)]


class Gaunt(tripo.Fitted):
    """Its own skeleton, its skin the body's as weighted here (night_gaunt_body.weights)."""

    def dense(self):
        if getattr(self, '_w', None) is None:
            from scipy.spatial import cKDTree
            self._w = made_by.weights(self.names, self)
            self._near = cKDTree(made_by.made().P)
        return self._w

    @property
    def body(self):
        return made_by.made()


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    sk.bone('hips', 'root', J['hips'], J['spine'])
    sk.bone('spine', 'hips', J['spine'], J['chest'])
    sk.bone('chest', 'spine', J['chest'], J['neck'])
    sk.bone('neck', 'chest', J['neck'], J['head'])
    sk.bone('head', 'neck', J['head'], J['crown'])
    for s in 'LR':
        j = J[s]
        sk.bone('horn' + s, 'head', *j['horn'])
        sk.bone('clav' + s, 'chest', j['clav'], j['shoulder'])
        sk.bone('upper' + s, 'clav' + s, j['shoulder'], j['elbow'])
        sk.bone('fore' + s, 'upper' + s, j['elbow'], j['wrist'])
        sk.bone('hand' + s, 'fore' + s, j['wrist'], j['knuckle'])
        sk.bone('claws' + s, 'hand' + s, j['knuckle'], j['tips'])
        sk.bone('thigh' + s, 'hips', j['hip'], j['knee'])
        sk.bone('shin' + s, 'thigh' + s, j['knee'], j['ankle'])
        sk.bone('foot' + s, 'shin' + s, j['ankle'], j['toe'])
        sk.bone(f'wing{s}1', 'chest', j['wroot'], j['welbow'])
        sk.bone(f'wing{s}2', f'wing{s}1', j['welbow'], j['wwrist'])
        for k, tip in enumerate(j['webs']):
            sk.bone(f'web{s}{k + 1}', f'wing{s}2', j['wwrist'], tip)
    for k, name in enumerate(TAIL):
        sk.bone(name, 'hips' if k == 0 else TAIL[k - 1], J['tail'][k], J['tail'][k + 1])
    sk.__class__ = Gaunt
    return sk


def body():
    return made_by.made().welded()


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as its parts' capsules)."""
    return tripo.clay(skeleton(), made_by.made())


def spare(sk, points, owner):
    """More of the budget where the eye goes: the blank head and its horns, the paws, the barb; less on the webs' middles."""
    names = np.array(sk.names)[owner]
    return (0.2 * np.isin(names, ['head', 'hornL', 'hornR', 'handL', 'handR', 'clawsL', 'clawsR', 'tail6'])
            - 0.05 * np.isin(names, [f'web{s}{k}' for s in 'LR' for k in (2, 3)]))


ANCHORS = {
    'face': ('head', J['face']),  # the blank where a face ought to be: what it turns on you (gaunt_blank)
    'crown': ('head', (0.0, 1.82, 0.3)),
    'barb': ('tail6', J['tail'][-1]),  # the barb's point
    'tailMid': ('tail4', J['tail'][4]),
    'breast': ('chest', (0.0, 1.28, 0.3)),
}
for _s in 'LR':
    _j = J[_s]
    ANCHORS.update({
        'horn' + _s: ('horn' + _s, _j['horn'][1]),  # each horn's point
        'tips' + _s: ('claws' + _s, _j['tips']),  # the fingers' ends: what rakes and clutches
        'paw' + _s: ('hand' + _s, _j['knuckle']),
        'palm' + _s: ('hand' + _s, tuple(np.add(_j['knuckle'], (-0.03 if _s == 'L' else 0.03, 0.03, 0.0)))),  # the paw's inner face: the stone lies in it
        'wrist' + _s: ('wing' + _s + '2', _j['wwrist']),  # the knob at each wing's wrist
        'tip' + _s: ('web' + _s + '1', _j['webs'][0]),
        'toe' + _s: ('foot' + _s, _j['toe']),
    })

KIND = 'standard'
STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'gaunt_tickle': ('tipsR', 'pawR'),
    'gaunt_lash': ('barb', 'tailMid'),
    'gaunt_clutch': ('tipsL', 'tipsR', 'pawL', 'pawR'),
    'gaunt_knead': ('tipsL', 'tipsR', 'pawL', 'pawR'),
    'gaunt_swoop': ('hornL', 'hornR', 'crown'),
}
LOOSES = {'gaunt_drop': 'palmL'}  # the stone falls from its opening left paw
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'hips': ['hips'], 'body': ['spine', 'chest'], 'neck': ['neck'], 'head': ['head'], 'horns': ['hornL', 'hornR'],
    'armL': ['clavL', 'upperL', 'foreL'], 'armR': ['clavR', 'upperR', 'foreR'],
    'pawL': ['handL', 'clawsL'], 'pawR': ['handR', 'clawsR'],
    'legL': ['thighL', 'shinL', 'footL'], 'legR': ['thighR', 'shinR', 'footR'],
    'wingL': ['wingL1', 'wingL2', 'webL1', 'webL2', 'webL3'], 'wingR': ['wingR1', 'wingR2', 'webR1', 'webR2', 'webR3'],
    'tail': list(TAIL),
}
SEVER = {'neck': 'kill', 'head': 'kill', 'armL': 'kill', 'armR': 'kill', 'wingL': 'kill', 'wingR': 'kill'}  # the sheet's: the shoulders, the wings' roots and the neck (gore.ts: black)
CHAINS = []  # (the tail is keyed lashing in every clip: night_gaunt_kit.lash; a spring would carry the barb off the lash's sphere)
FOLLOW = [  # follow-through (motion.py): the head late behind the trunk's turn; the tail's lash running down it; each web behind its arm
    (('hips_rot', 'spine', 'chest', 'neck', 'head'), 3, 0.4),
    (tuple(TAIL), 2, 0.5),
    *[((f'wing{s}1', f'wing{s}2', f'web{s}2'), 2, 0.4) for s in 'LR'],
]
FOLLOW_SKIP = ('gaunt_lash',)  # (its barb is where the game wounds, on every active frame: check.py)

WINGS = [f'wing{s}{k}' for s in 'LR' for k in (1, 2)] + [f'web{s}{k}' for s in 'LR' for k in (1, 2, 3)]
_LIMBS = {}


def limbs(sk) -> jointed.Limbed:
    if id(sk) not in _LIMBS:
        _LIMBS[id(sk)] = jointed.Limbed(
            sk, trunk=['hips', 'spine', 'chest', 'neck', 'head'],
            arms={s: ('clav' + s, 'upper' + s, 'fore' + s, 'hand' + s) for s in 'LR'},
            legs={s: ('thigh' + s, 'shin' + s, 'foot' + s) for s in 'LR'},
            digits={s: ['claws' + s] for s in 'LR'},
            digit_axes={'L': ((0.0, 0.0, -1.0), (1.0, 0.0, 0.0)), 'R': ((0.0, 0.0, 1.0), (1.0, 0.0, 0.0))},  # (the paws hang palm in)
            free=['hornL', 'hornR', *WINGS, *TAIL])
    return _LIMBS[id(sk)]


CARRY = {'neck': (4.0, 0.0, 0.0), 'head': (12.0, 0.0, 0.0)}  # the blank turned a little down on what is below it, as it hangs over a man


def _frames(sk, ch):
    """The trunk's world turns and places as the channels set them (the root's turn, the hips' move and turn, the spine, the chest)."""
    q = euler(*ch.v('root_rot'))
    p = np.zeros(3)
    out = {}
    for name, off, turn in (('hips', ch.v('hips'), 'hips_rot'), ('spine', 0.0, 'spine'), ('chest', 0.0, 'chest')):
        i = sk.index(name)
        p = p + qrot(q, sk.offset(i) + off)
        q = qmul(q, euler(*ch.v(turn)))
        out[name] = (q, p)
    return out


def _within(target, origin, most):
    d = target - origin
    n = float(np.linalg.norm(d))
    return target if n <= most else origin + d * (most / n)


def solve(sk, ch):
    """The limbs' channels are the body's own: where a paw is (`hand<side>`), its turn and its elbow's way ride the chest as it turns
    and moves, a foot's the hips', so a key says where a paw is held from the body, not in the air; a target past a limb's reach is
    met at its full length. The whole is then hung `HANG` below its rest."""
    for name, v in CARRY.items():
        ch.add(name, v)
    lim = limbs(sk)
    fr = _frames(sk, ch)
    rest = lim.rest()
    qc, pc = fr['chest']
    hc = sk.head[sk.index('chest')]
    qh, ph = fr['hips']
    hh = sk.head[sk.index('hips')]
    for s in 'LR':
        m = 1.0 if s == 'L' else -1.0
        qv = qmul(qc, euler(*ch.v('clav' + s)))
        shoulder = pc + qrot(qc, sk.head[sk.index('clav' + s)] - hc) + qrot(qv, sk.offset(sk.index('upper' + s)))
        hand = pc + qrot(qc, ch.v('hand' + s, rest['hand' + s]) - hc)
        ch['hand' + s] = _within(hand, shoulder, (lim.length['upper' + s] + lim.length['fore' + s]) * 0.998)
        ch['elbow' + s] = qrot(qc, ch.v('elbow' + s, (0.6 * m, 0.1, -0.8)))
        ch[f'hand{s}_rot'] = yxz(qmul(qc, euler(*ch.v(f'hand{s}_rot'))))
        hip = ph + qrot(qh, sk.head[sk.index('thigh' + s)] - hh)
        foot = ph + qrot(qh, ch.v('foot' + s, rest['foot' + s]) - hh)
        ch['foot' + s] = _within(foot, hip, (lim.length['thigh' + s] + lim.length['shin' + s]) * 0.998)
        ch['knee' + s] = qrot(qh, ch.v('knee' + s, (0.35 * m, 0.1, 1.0)))
        ch[f'foot{s}_rot'] = yxz(qmul(qh, euler(*ch.v(f'foot{s}_rot'))))
    rot, pos, said = lim.solve(sk, ch)
    pos['root'] = np.asarray(pos.get('root', (0.0, 0.0, 0.0)), float) + HANG
    return rot, pos, said


def yxz(q):
    """The 'YXZ' angles (rig.euler) of the turn `q`, in degrees: (pitch, yaw, roll)."""
    from rig import qmat
    m = qmat(q)
    x = np.degrees(np.arcsin(np.clip(-m[1, 2], -1.0, 1.0)))
    return np.array([x, float(np.degrees(np.arctan2(m[0, 2], m[2, 2]))), float(np.degrees(np.arctan2(m[1, 0], m[1, 1])))])


def base(sk, mod=None, hang=True):
    """The carried pose: hanging in the air, the legs let down from the stride Tripo made them in, the toes pointed; the arms a little
    forward, the paws half closed; the wings as made, half open."""
    import night_gaunt_kit
    return night_gaunt_kit.carried(sk)


def clips(sk):
    import sys
    import night_gaunt_clips
    return night_gaunt_clips.clips(sk, sys.modules[__name__])
