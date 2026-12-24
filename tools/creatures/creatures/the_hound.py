"""
The Hound ("The Hound"; docs/creature_models/the_hound.md, docs/CREATURE_REVIEWS.md §2): "that dead, fleshless monstrosity", with
"phosphorescent sockets and sharp ensanguined fangs", "claws and teeth sharpened on centuries of corpses", the "web-wings" of its
churchyard. The painted frames are the authority (canonLooks false): a skeletal, bone-grey winged dog, the ribs bare, bat wings raised
from the shoulders, green lit eyes, a long thin tail, tall pointed ears. The jade amulet hangs at its throat on the painted dark band
(decided 2026-12-02).

Remade 2026-12-10: its body was generated with Tripo AI from the sheet's words (the sheet, "Remade with Tripo", has the prompt and the
task ids), grown and centred by hand and weighted here (the_hound_body.py); the skeleton is the Hound's own, fitted to it: a dog's legs
(the forelimb a scapula, an upper arm, a forearm and a paw on its toes; the hind a thigh, a shank, a cannon bone up to the hock and a
paw), the trunk, the neck, the skull and its hinged jaw (the jaws stand open as made), the ears, the amulet on its band, six of the tail,
and each wing an arm of two bones to the wrist and three fingers spreading the web. Tripo made the two wings a little unlike: each side's
are read where its own lie (`J`). Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import jointed
import tripo
from rig import Skeleton

import the_hound_body as made_by

ID = 'the_hound'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.32, 0.72  # data/bodies.ts: its capsule (head, wings, nose and tail stand outside it, as the painting's do)
OVER = 0.3  # the raised wings' tips above it, as its frames hold them (its entity's `model.over`)
TRIS = (14000, 6800, 3000)  # a horror's budget, its headroom used (docs/CREATURE_MODELS.md, Triangles: about 14,000, 2026-12-05)
PAGE = 1024  # a horror's page (docs/CREATURE_MODELS.md, Textures: 1024 px from 2026-12-05)
OWN_MATTER = True  # its page's own colour is what the game tones it from (2026-12-24)
SKINS = ['base']
VIEW = (2.6, (0.0, 0.85, 0.0))
DENSITY = {'head': 1.7, 'jaw': 1.5, 'earL': 1.2, 'earR': 1.2, 'amulet': 1.6}

J = {  # its joints at rest, read on the body as grown and centred (the_hound_body), metres; the legs' alike, the right the left mirrored
    'hips': (0.0, 0.92, -0.36), 'spine': (0.0, 0.97, -0.08), 'chest': (0.0, 0.99, 0.22), 'neck': (0.0, 1.04, 0.42),
    'head': (0.0, 1.2, 0.64), 'snout': (0.0, 1.2, 1.0), 'jaw': (0.0, 1.165, 0.72), 'chin': (0.0, 1.07, 0.93),
    'gape': ((0.74, 1.155), (0.95, 1.11)),  # (z, y) twice: the open mouth's corner, and the lower fangs' front
    'amulet': ((0.007, 0.985, 0.6), (0.007, 0.91, 0.605)),  # its bail at the band and the jade's foot
    'ear': (0.065, 1.31, 0.72), 'ear_tip': (0.12, 1.5, 0.73),
    'scap': (0.1, 1.0, 0.33), 'shoulder': (0.14, 0.82, 0.44), 'elbow': (0.165, 0.63, 0.32), 'wrist': (0.178, 0.215, 0.328), 'ftoe': (0.2, 0.0, 0.5),
    'thigh': (0.12, 0.88, -0.33), 'knee': (0.16, 0.615, -0.19), 'hock': (0.155, 0.4, -0.385), 'fetlock': (0.18, 0.1, -0.3), 'htoe': (0.22, 0.0, -0.15),
    'tail': [(0.0, 0.9, -0.4), (0.004, 0.79, -0.48), (0.007, 0.68, -0.575), (0.011, 0.59, -0.665), (0.017, 0.52, -0.76), (0.02, 0.48, -0.86),
             (0.023, 0.455, -0.975)],
    # each wing (mirrored to +x): its root at the shoulder, the elbow, the wrist with its hooked thumb, and the three fingers' tips
    'L': {'root': (0.14, 1.1, 0.15), 'elbow': (0.385, 1.4, 0.2), 'wrist': (0.56, 1.53, 0.39),
          'tips': ((0.849, 1.226, 0.167), (0.7, 1.12, -0.02), (0.613, 0.912, -0.126))},
    'R': {'root': (0.14, 1.1, 0.15), 'elbow': (0.335, 1.4, 0.18), 'wrist': (0.5, 1.585, 0.4),
          'tips': ((0.865, 1.122, 0.314), (0.7, 1.16, -0.02), (0.61, 0.988, -0.163))},
}


def mx(p):
    return (-p[0], p[1], p[2])


def side(s):
    """A point of the left side's, carried to side `s`."""
    return (lambda p: tuple(p)) if s == 'L' else mx


class Hound(tripo.Fitted):
    """Its own skeleton, its skin the body's as weighted here (the_hound_body.weights)."""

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
    sk.bone('root', None, (0, 0, 0))
    sk.bone('hips', 'root', J['hips'], J['spine'])
    sk.bone('spine', 'hips', J['spine'], J['chest'])
    sk.bone('chest', 'spine', J['chest'], J['neck'])
    sk.bone('neck', 'chest', J['neck'], J['head'])
    sk.bone('head', 'neck', J['head'], J['snout'])
    sk.bone('jaw', 'head', J['jaw'], J['chin'])
    sk.bone('amulet', 'neck', *J['amulet'], kin=('jaw', 'chest'))
    for s in 'LR':
        f, w = side(s), J[s]
        sk.bone('ear' + s, 'head', f(J['ear']), f(J['ear_tip']))
        sk.bone('scap' + s, 'chest', f(J['scap']), f(J['shoulder']), kin=('spine',))
        sk.bone('arm' + s, 'scap' + s, f(J['shoulder']), f(J['elbow']))
        sk.bone('fore' + s, 'arm' + s, f(J['elbow']), f(J['wrist']))
        sk.bone('paw' + s, 'fore' + s, f(J['wrist']), f(J['ftoe']))
        sk.bone('thigh' + s, 'hips', f(J['thigh']), f(J['knee']))
        sk.bone('shin' + s, 'thigh' + s, f(J['knee']), f(J['hock']))
        sk.bone('meta' + s, 'shin' + s, f(J['hock']), f(J['fetlock']))
        sk.bone('foot' + s, 'meta' + s, f(J['fetlock']), f(J['htoe']))
        sk.bone(f'wing{s}1', 'chest', f(w['root']), f(w['elbow']), kin=('spine', 'scap' + s))
        sk.bone(f'wing{s}2', f'wing{s}1', f(w['elbow']), f(w['wrist']))
        for k, tip in enumerate(w['tips']):
            sk.bone(f'wing{s}{3 + k}', f'wing{s}2', f(w['wrist']), f(tip))
    tail = J['tail']
    for i in range(6):
        sk.bone(f'tail{i + 1}', 'hips' if i == 0 else f'tail{i}', tail[i], tail[i + 1])
    sk.__class__ = Hound
    return sk


def body():
    return made_by.made().welded()


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as its parts' capsules)."""
    return tripo.clay(skeleton(), made_by.made())


def spare(sk, points, owner):
    """More of the budget where the eye goes: the skull, its sockets and fangs, the ears and the amulet; the web gives way first."""
    names = np.array(sk.names)[owner]
    return 0.2 * np.isin(names, ['head', 'jaw', 'amulet', 'earL', 'earR']) - 0.05 * np.isin(names, [f'wing{s}{k}' for s in 'LR' for k in (3, 4, 5)])


_EYE = (0.064, 1.245, 0.875)  # the sockets, black and deep in the skull
ANCHORS = {
    'eyeL': ('head', _EYE), 'eyeR': ('head', mx(_EYE)),
    'muzzle': ('head', (0.0, 1.205, 1.0)),
    'mouth': ('jaw', (0.0, 1.13, 0.93)),  # where the fangs close: what bites (STRIKES)
    'brow': ('head', (0.0, 1.3, 0.8)),
    'amulet': ('amulet', (0.007, 0.935, 0.62)),
    'clawL': ('pawL', (0.2, 0.01, 0.5)), 'clawR': ('pawR', (-0.2, 0.01, 0.5)),
    'handL': ('pawL', (0.2, 0.0, 0.44)), 'handR': ('pawR', (-0.2, 0.0, 0.44)),  # its contacts (render/models/modelSteps.ts: 'hand' is a fore)
    'footL': ('footL', (0.22, 0.0, -0.21)), 'footR': ('footR', (-0.22, 0.0, -0.21)),
    'tailTip': ('tail6', J['tail'][6]),
}
for _s in 'LR':
    ANCHORS['wrist' + _s] = ('wing' + _s + '2', side(_s)(J[_s]['wrist']))
    ANCHORS['tip' + _s] = ('wing' + _s + '3', side(_s)(J[_s]['tips'][0]))

KIND = 'horror'  # (check.py's budget: a horror's, 8,000 to 20,000 triangles on a 512 px page)
STRIKES = {  # what delivers each blow (check.py): the jaws four, the foreclaws two and the pounce's landing, the stoop led by head and wrists
    'hound_snap': ('mouth',), 'hound_snap_2': ('mouth',), 'hound_worry': ('mouth',), 'hound_maul_3': ('mouth',),
    'hound_pounce': ('clawL', 'clawR', 'mouth'), 'hound_wings': ('mouth', 'wristL', 'wristR'), 'hound_dive': ('clawL', 'clawR', 'mouth'),
    'hound_maul': ('clawR',), 'hound_maul_2': ('clawL',),
}
LOOSES = {}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'hips': ['hips'],
    'body': ['spine', 'chest', 'scapL', 'scapR'],
    'neck': ['neck', 'amulet'],
    'head': ['head', 'earL', 'earR'],
    'jaw': ['jaw'],
    'foreL': ['armL', 'foreL', 'pawL'], 'foreR': ['armR', 'foreR', 'pawR'],
    'hindL': ['thighL', 'shinL', 'metaL', 'footL'], 'hindR': ['thighR', 'shinR', 'metaR', 'footR'],
    'wingL': ['wingL1', 'wingL2', 'wingL3', 'wingL4', 'wingL5'], 'wingR': ['wingR1', 'wingR2', 'wingR3', 'wingR4', 'wingR5'],
    'tail': [f'tail{i}' for i in range(1, 7)],
}
SEVER = {}  # (its death is its own, data/bossDeathsWaking.ts: it goes up as bats; no blade parts it)

CHAINS = [  # what never rests: the tail, late behind every turn; the amulet on its band; the ears a little
    {'bones': ['tail2', 'tail3', 'tail4', 'tail5', 'tail6'], 'stiff': 60.0, 'damp': 7.0, 'weight': 0.2, 'sway': [6.0, 0.6]},
    {'bones': ['amulet'], 'stiff': 140.0, 'damp': 6.0, 'weight': 0.4, 'sway': [3.0, 1.1]},
    {'bones': ['earL'], 'stiff': 260.0, 'damp': 14.0, 'weight': 0.0, 'sway': [2.0, 1.4]},
    {'bones': ['earR'], 'stiff': 240.0, 'damp': 13.0, 'weight': 0.0, 'sway': [2.0, 1.1]},
]
FOLLOW = [  # follow-through (motion.py): the neck a little behind the chest's turn, the head behind the neck, the tail behind itself
    (('chest', 'neck', 'head'), 3, 0.5),
    (('tail1', 'tail2', 'tail3', 'tail4', 'tail5', 'tail6'), 2, 0.6),
]

WINGS = [f'wing{s}{k}' for s in 'LR' for k in range(1, 6)]
_LIMBS = {}


def limbs(sk) -> jointed.Limbed:
    if id(sk) not in _LIMBS:
        _LIMBS[id(sk)] = jointed.Limbed(
            sk, trunk=['hips', 'spine', 'chest', 'neck', 'head'],
            arms={s: ('scap' + s, 'arm' + s, 'fore' + s, 'paw' + s) for s in 'LR'},
            legs={s: ('thigh' + s, 'shin' + s, 'meta' + s, 'foot' + s) for s in 'LR'},
            free=['jaw', 'amulet', 'earL', 'earR', *WINGS, *[f'tail{i}' for i in range(1, 7)]])
    return _LIMBS[id(sk)]


CARRY = {}


def solve(sk, ch):
    for name, v in CARRY.items():
        ch.add(name, v)
    return limbs(sk).solve(sk, ch)


def base(sk, mod=None, hang=True):
    """The carried pose: four feet on the ground under it, the wings raised as the painting has them (the rest pose's)."""
    return limbs(sk).rest()


def clips(sk):
    import sys
    import the_hound_clips
    return the_hound_clips.clips(sk, sys.modules[__name__])
