"""
The winged hybrid ("The Festival"): its skeleton and what the game reads of it. The sheet is docs/creature_models/winged_hybrid.md (its
table docs/CREATURE_REVIEWS.md, "Phase 10 on paper: Providence"; decided 2026-12-07, Phase 10, points 24 and 25). The tale's one sight
of them: "a horde of tame, trained, hybrid winged things that no sound eye could ever wholly grasp, or sound brain ever wholly
remember. They were not altogether crows, nor moles, nor buzzards, nor ants, nor vampire bats, nor decomposed human beings"; "They
flopped limply along, half with their webbed feet and half with their membraneous wings".

Its body is Tripo AI's, turned square by hand and weighted here (winged_hybrid_body.py); the skeleton is ours, fitted to it: a bird's
two legs (the thigh, the feathered shank, the bare scaled cannon and the foot on its toes), the trunk, a long neck of two bones, the
head and its hooked bill, the lower bill hinged; and two bat's wings, each an arm of two bones to the wrist and three fingers spreading
the membrane down to the ground (the beast's wrists stand up beside its head, the fingers hanging, as it stands with its wings half
closed). The small hands at its breast (a mole's forelimbs, a dead man's fingers) are carried by it. Its left is +x, it faces +z;
metres.
"""

from __future__ import annotations

import numpy as np

import jointed
import tripo
from rig import Skeleton

import winged_hybrid_body as made_by

ID = 'winged_hybrid'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.68, 0.6  # data/bodies.ts: winged, scale 2.4
OVER = 0.12  # the crown of its head, as it stands (its entity's `model.over`)
HOVER = 0.0  # its archetype hovers 2.5 m, but its entry's `fliesIn: []` grounds it everywhere (systems/creatures.ts: `Brain.hover` 0), so it is drawn, and struck, on its feet; aloft only in its swoop's `aloft`, where a blade passes under it (2026-12-08)
TRIS = (5000, 2500, 1150)  # a standard enemy's budget (docs/CREATURE_MODELS.md, Triangles), as the Deep One's
PAGE = 256  # a standard enemy's page
OWN_MATTER = True  # its page's own colour measured into the meta (build.py), as the other Tripo bodies'
SKINS = ['base']  # (no eldritch variant in its row)
VIEW = (3.4, (0.0, 0.9, 0.0))
SEAMS = {'body': (0, 0, -1), 'hips': (0, 0, -1), 'neck': (0, 0, -1), 'legL': (-1, 0, 0), 'legR': (1, 0, 0)}  # (each part's charts opened along that side: behind, and the legs' outer sides)
DENSITY = {'head': 1.6, 'jaw': 1.4, 'neck2': 1.1, 'fingerL1': 0.8, 'fingerR1': 0.8, 'fingerL2': 0.8, 'fingerR2': 0.8, 'fingerL3': 0.8, 'fingerR3': 0.8}

J = {  # its joints at rest, read on the body as squared (winged_hybrid_body); the two sides each their own, as Tripo made them
    'hips': (0.03, 0.86, -0.04), 'spine': (0.03, 1.05, -0.02), 'chest': (0.03, 1.22, 0.05), 'neck': (0.03, 1.36, 0.07),
    'neck2': (0.03, 1.5, 0.07), 'head': (0.03, 1.64, 0.05), 'bill': (0.03, 1.6, 0.45),
    'jaw': (0.03, 1.665, 0.2), 'chin': (0.03, 1.62, 0.39),
    'L': {'hip': (0.11, 0.86, 0.0), 'knee': (0.17, 0.7, 0.1), 'hock': (0.2, 0.44, -0.06), 'ankle': (0.245, 0.11, -0.04), 'toe': (0.33, 0.0, 0.17),
          'shoulder': (0.28, 1.27, 0.02), 'elbow': (0.42, 1.36, 0.05), 'wrist': (0.59, 1.46, 0.12),
          'tips': ((0.96, 0.33, -0.04), (0.86, 1.04, -0.12), (0.68, 0.47, -0.2))},
    'R': {'hip': (-0.11, 0.86, 0.0), 'knee': (-0.15, 0.7, 0.12), 'hock': (-0.155, 0.44, 0.0), 'ankle': (-0.17, 0.11, 0.04), 'toe': (-0.21, 0.0, 0.3),
          'shoulder': (-0.28, 1.27, 0.02), 'elbow': (-0.4, 1.4, 0.06), 'wrist': (-0.52, 1.57, 0.15),
          'tips': ((-0.95, 0.32, -0.02), (-0.87, 1.08, -0.1), (-0.82, 0.4, -0.15))},
    # what the feet's gait reads (biped_gait.Footwork): the left foot's ankle, its heel's place along and its toes' pad
    'ankle': (0.245, 0.11, -0.04), 'heel': -0.15, 'ball': (0.3, 0.0, 0.12),
}


class Hybrid(tripo.Fitted):
    """Its skeleton, its skin the body's own as weighted here (winged_hybrid_body.weights)."""

    def dense(self):
        if getattr(self, '_w', None) is None:
            from scipy.spatial import cKDTree
            self._w = made_by.weights(self.names, self)
            self._near = cKDTree(made_by.made().P)
        return self._w

    @property
    def body(self):
        return made_by.made()


def skeleton():
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    sk.bone('hips', 'root', J['hips'], J['spine'])
    sk.bone('spine', 'hips', J['spine'], J['chest'])
    sk.bone('chest', 'spine', J['chest'], J['neck'])
    sk.bone('neck1', 'chest', J['neck'], J['neck2'])
    sk.bone('neck2', 'neck1', J['neck2'], J['head'])
    sk.bone('head', 'neck2', J['head'], J['bill'])
    sk.bone('jaw', 'head', J['jaw'], J['chin'])
    for s in 'LR':
        j = J[s]
        sk.bone('thigh' + s, 'hips', j['hip'], j['knee'])
        sk.bone('shin' + s, 'thigh' + s, j['knee'], j['hock'])
        sk.bone('meta' + s, 'shin' + s, j['hock'], j['ankle'])
        sk.bone('foot' + s, 'meta' + s, j['ankle'], j['toe'])
        sk.bone(f'wing{s}1', 'chest', j['shoulder'], j['elbow'], kin=('spine',))
        sk.bone(f'wing{s}2', f'wing{s}1', j['elbow'], j['wrist'])
        for k, tip in enumerate(j['tips']):
            sk.bone(f'finger{s}{k + 1}', f'wing{s}2', j['wrist'], tip)
    sk.__class__ = Hybrid
    return sk


def body():
    return made_by.made().welded()


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as its parts' capsules)."""
    return tripo.clay(skeleton(), made_by.made())


def spare(sk, points, owner):
    """What the collapse keeps more of: the head (the eyes, the hooked bill), and the feet's talons; the membranes give way first."""
    names = np.array(sk.names)[owner]
    return 0.2 * np.isin(names, ['head', 'jaw', 'footL', 'footR']) - 0.05 * np.isin(names, [f'finger{s}{k}' for s in 'LR' for k in (1, 2, 3)])


_EYE = {'L': (0.103, 1.711, 0.221), 'R': (-0.041, 1.714, 0.21)}  # the eyes, dark in the feathered head
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _EYE['L']), 'eyeR': ('head', _EYE['R']),
    'muzzle': ('head', (0.03, 1.58, 0.45)),  # the hook of the bill
    'mouth': ('head', (0.03, 1.645, 0.33)),  # between the bills: where the retch leaves it and the shriek is heard
    'crown': ('head', (0.03, 1.8, 0.0)),
    'breast': ('chest', (0.03, 1.1, 0.3)),
    'saddle': ('chest', (0.03, 1.42, -0.12)),  # the rider's place over its shoulders, empty
}
for _s in 'LR':
    _j = J[_s]
    ANCHORS.update({
        'wrist' + _s: ('wing' + _s + '2', _j['wrist']),  # the claw at the wing's wrist
        'tip' + _s: ('finger' + _s + '1', _j['tips'][0]),
        'edge' + _s: ('finger' + _s + '1', tuple(np.asarray(_j['wrist']) + (np.asarray(_j['tips'][0]) - _j['wrist']) * 0.45)),  # the leading finger's middle
        'claw' + _s: ('foot' + _s, _j['toe']),  # the talons' tips
        'heel' + _s: ('foot' + _s, (_j['ankle'][0], 0.0, _j['ankle'][2] + J['heel'] - J['ankle'][2])),
        'ball' + _s: ('foot' + _s, (_j['ankle'][0] + (J['ball'][0] - J['ankle'][0]) * (1 if _s == 'L' else -1), 0.0, _j['ankle'][2] + J['ball'][2] - J['ankle'][2])),
        'foot' + _s: ('foot' + _s, (_j['ankle'][0], 0.0, _j['ankle'][2] + 0.05)),
    })

KIND = 'standard'
STRIKES = {  # what delivers each blow (check.py)
    'festival_beak': ('muzzle', 'mouth'),
    'festival_flop': ('breast', 'wristL', 'wristR', 'edgeL', 'edgeR'),  # its whole weight down, the wings over
    'festival_claw': ('clawL', 'clawR'),
    'festival_claw_2': ('wristR', 'edgeR', 'tipR'),  # the right wing round, the claw at its wrist
    'festival_swoop': ('clawL', 'clawR', 'breast'),
}
LOOSES = {'festival_retch': 'mouth'}  # the foul mess leaves its open bill
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'hips': ['hips'], 'body': ['spine', 'chest'], 'neck': ['neck1', 'neck2'], 'head': ['head'], 'beak': ['jaw'],
    'wingL': ['wingL1', 'wingL2', 'fingerL1', 'fingerL2', 'fingerL3'], 'wingR': ['wingR1', 'wingR2', 'fingerR1', 'fingerR2', 'fingerR3'],
    'legL': ['thighL', 'shinL', 'metaL'], 'legR': ['thighR', 'shinR', 'metaR'],
    'footL': ['footL'], 'footR': ['footR'],
}
SEVER = {'neck': 'kill', 'head': 'kill', 'wingL': 'kill', 'wingR': 'kill', 'legL': 'kill', 'legR': 'kill', 'footL': 'kill', 'footR': 'kill'}  # a standard enemy's killing cut: the long bare neck, a wing, a leg or a webbed foot (no death of its own in data/bossDeaths*.ts; its gore black, data/gore.ts)
CHAINS = []
FOLLOW = [  # follow-through (motion.py): the long neck behind the trunk's turn, the head behind the neck; the fingers behind the arm
    (('chest', 'neck1', 'neck2', 'head'), 3, 0.5),
]

WINGS = [f'wing{s}{k}' for s in 'LR' for k in (1, 2)] + [f'finger{s}{k}' for s in 'LR' for k in (1, 2, 3)]
_LIMBS = {}


def limbs(sk) -> jointed.Limbed:
    if id(sk) not in _LIMBS:
        _LIMBS[id(sk)] = jointed.Limbed(sk, trunk=['hips', 'spine', 'chest', 'neck1', 'neck2', 'head'], arms={},
                                        legs={s: ('thigh' + s, 'shin' + s, 'meta' + s, 'foot' + s) for s in 'LR'}, free=['jaw', *WINGS])
    return _LIMBS[id(sk)]


CARRY = {'spine': (6.0, 0.0, 0.0), 'chest': (8.0, 0.0, 0.0), 'neck1': (14.0, 0.0, 0.0), 'neck2': (-8.0, 0.0, 0.0), 'head': (-12.0, 0.0, 0.0)}
# the head carried forward and low on the long neck, the bill level ("the head carried forward low": the sheet)


def solve(sk, ch):
    for name, v in CARRY.items():
        ch.add(name, v)
    return limbs(sk).solve(sk, ch)


def base(sk, mod=None, hang=True):
    """The carried pose: on its two feet a little apart, the wings half closed and hanging, their fingers' ends by its feet."""
    b = limbs(sk).rest()
    b['footL'], b['footR'] = np.array([0.21, 0.11, 0.0]), np.array([-0.21, 0.11, 0.0])
    for s, k in (('L', 1.0), ('R', -1.0)):
        b['knee' + s] = (0.25 * k, 0.1, 1.0)
        b['foot' + s + '_rot'] = (0.0, -8.0 * k, 0.0)
    return b


def clips(sk):
    import sys
    import winged_hybrid_clips
    return winged_hybrid_clips.clips(sk, sys.modules[__name__])
