"""
The Mi-Go, the Fungi from Yuggoth ("The Whisperer in Darkness": "pinkish things about five feet long; with crustaceous bodies bearing vast
pairs of dorsal fins or membraneous wings and several sets of articulated limbs, and with a sort of convoluted ellipsoid, covered with
multitudes of very short antennae, where a head would ordinarily be"): its skeleton and what the game reads of its body. The sheet is
docs/creature_models/mi_go.md (decided 2026-12-08, Phase 11; built 2026-12-11).

Its body was generated with Tripo AI from the sheet's prompt (the sheet has it and the task ids): a pinkish-mauve crustaceous under-body
on three pairs of jointed legs, a spike at its hind end; above it, where a head would be, an eyeless egg-shaped ellipsoid of ropy knots
with short feelers curling from its sides. Its wings are the first generation's (the author's choice, 2026-12-11), two great bat-like
webs on four long ribs with scalloped edges, set on its back in place of its own (mi_go_body). tripo_body.py brought the
download to build/mi_go/body.npz unrigged (`--ahead x`); mi_go_body.py grows it and weights it to this skeleton, its own: the under-body
(the thorax) with the hind end, the ellipsoid and six tufts of its feelers, each wing an arm and a forearm to the wrist and four ribs
spreading the web, and each leg three bones (a thigh up and out to the knee, a shank down to the pad, the claw), the front pair its
nipper-limbs, a pair of saw-toothed nippers on each pad (mi_go_nippers). Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import jointed
import tripo
from rig import Skeleton

import mi_go_body as made_by
import mi_go_nippers as nippers

ID = 'mi_go'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.82, 0.728  # data/bodies.ts: `crustacean` at a sprite scale of 2.6 (its raised wings' upper edge at 1.82 m, inside it)
OVER = 0.25  # what its spread wings show above it, in the buzz and in Yuggoth's flight (its entity's `model.over`)
TRIS = (5000, 2500, 1150)  # a standard enemy's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 256
OWN_MATTER = True  # its page's own colour is what the game tones it from (2026-12-24)
SKINS = ['base', 'eldritch']
VIEW = (3.4, (0.0, 0.95, 0.0))
DENSITY = {'head': 1.5, 'legN1L': 1.3, 'legN1R': 1.3}

J = {  # its joints at rest, read on the body as grown (mi_go_body), metres; the left's, the right mirrored
    'thorax': (0.0, 0.55, 0.0), 'neck': (0.0, 0.8, 0.02), 'crown': (0.0, 1.42, 0.02),
    'abdomen': (0.0, 0.54, -0.16), 'spike': (0.0, 0.5, -0.5),
    # each leg: the hip in the under-body, the knee at its arch's top, the pad where the shank meets the claw, the claw's point
    'N': ((0.12, 0.6, 0.17), (0.32, 0.64, 0.39), (0.385, 0.22, 0.43), (0.33, 0.07, 0.31)),
    'M': ((0.17, 0.62, 0.08), (0.47, 0.66, 0.12), (0.69, 0.22, 0.24), (0.715, 0.0, 0.285)),
    'H': ((0.17, 0.62, -0.07), (0.5, 0.67, -0.19), (0.8, 0.22, -0.33), (0.835, 0.08, -0.34)),
    # each wing (the first generation's, set on this body's back: mi_go_body): its root in the ellipsoid's side, the elbow up the web's
    # inner edge, the wrist's knob held forward, and the four ribs' ends, from the upper corner round to the lowest scallop's point
    'wing': {'root': (0.19, 1.15, -0.03), 'elbow': (0.27, 1.42, 0.02), 'wrist': (0.36, 1.58, 0.18),
             'tips': ((0.88, 1.78, -0.22), (0.99, 1.49, -0.335), (0.82, 1.08, -0.355), (0.5, 0.84, -0.355))},
    # the six tufts of short feelers about the ellipsoid: (root, end), the left's
    'feelers': (((0.15, 1.3, 0.06), (0.25, 1.36, 0.06)), ((0.17, 1.05, 0.06), (0.27, 1.08, 0.06)), ((0.12, 1.12, -0.18), (0.18, 1.14, -0.28))),
}


def mx(p):
    return (-p[0], p[1], p[2])


def side(s):
    """A point of the left side's, carried to side `s`."""
    return (lambda p: tuple(p)) if s == 'L' else mx


class MiGo(tripo.Fitted):
    """Its own skeleton, its skin the body's as weighted here (mi_go_body.weights)."""

    def dense(self):
        if getattr(self, '_w', None) is None:
            from scipy.spatial import cKDTree
            self._w = made_by.weights(self.names, self, J)
            self._near = cKDTree(made_by.made().P)
        return self._w

    @property
    def body(self):
        return made_by.made()


WING = ('Arm', 'Fore', 'F1', 'F2', 'F3', 'F4')


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    sk.bone('thorax', 'root', J['thorax'], J['neck'])
    sk.bone('head', 'thorax', J['neck'], J['crown'])
    sk.bone('abdomen', 'thorax', J['abdomen'], J['spike'])
    for k, (a, e) in enumerate(J['feelers']):
        for s in 'LR':
            sk.bone(f'feeler{2 * k + (s == "R")}', 'head', side(s)(a), side(s)(e))
    for s in 'LR':
        f, w = side(s), J['wing']
        sk.bone(f'wingArm{s}', 'thorax', f(w['root']), f(w['elbow']))
        sk.bone(f'wingFore{s}', f'wingArm{s}', f(w['elbow']), f(w['wrist']))
        for k, tip in enumerate(w['tips']):
            sk.bone(f'wingF{k + 1}{s}', f'wingFore{s}', f(w['wrist']), f(tip))
        for g in made_by.LEGS:
            hip, knee, pad, claw = (f(q) for q in J[g])
            sk.bone(f'leg{g}{s}1', 'thorax', hip, knee)
            sk.bone(f'leg{g}{s}2', f'leg{g}{s}1', knee, pad)
            sk.bone(f'leg{g}{s}3', f'leg{g}{s}2', pad, claw)
    sk.__class__ = MiGo
    return sk


def body():
    return made_by.made().welded()


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as its parts' capsules); the head's laid along the
    ellipsoid itself, not from the neck, where the under-body's would take a blow at the joint, to the crown, which it overreached."""
    c = tripo.clay(skeleton(), made_by.made())
    (cx, cy, cz), (_, ry, _) = made_by.EGG
    for p in c.prims:
        if p.bone == 'head':
            p.a, p.b = np.array([cx, cy - ry + p.ra, cz]), np.array([cx, cy + ry - p.ra, cz])
    return c


EXTRA_TRIS = nippers.TRIS  # of every level's: the saw-toothed nippers on the front pads (mi_go_nippers)


def extras(sk, body_p, body_t):
    return nippers.pieces()


def spare(sk, points, owner):
    """More of the budget where the eye goes: the ellipsoid's knots and its feelers, the nipper-limbs; less on the web's middle."""
    names = np.array(sk.names)[owner]
    return (0.2 * np.isin(names, ['head'] + [f'feeler{k}' for k in range(6)]) + 0.1 * np.isin(names, ['legNL2', 'legNL3', 'legNR2', 'legNR3'])
            - 0.05 * np.isin(names, [f'wingF{k}{s}' for s in 'LR' for k in (2, 3)]))


ANCHORS = {
    'vocal': ('head', (0.0, 1.12, 0.29)),  # the ellipsoid's front, where its buzzing comes from (its head changes colour as it speaks)
    'crownTop': ('head', (0.0, 1.4, 0.04)),
    'sporeSac': ('thorax', (-0.24, 0.8, -0.04)),  # the fungoid ridges of its back, by the right wing's root: where a nipper plucks the pod
}
for _s in 'LR':
    _f = side(_s)
    ANCHORS['nipper' + _s] = ('legN' + _s + '3', _f(nippers.EDGE))  # the inward nipper's toothed edge: what shears and claps
    ANCHORS['pad' + _s] = ('legN' + _s + '3', _f(J['N'][2]))
    ANCHORS['fore' + _s] = ('legN' + _s + '3', _f(J['N'][3]))  # its contacts, each claw's point (render/models/modelSteps.ts: a 'fore'); set
    ANCHORS['foot' + _s] = ('legM' + _s + '3', _f(J['M'][3]))  # down on the ground by the carried pose (mi_go_kit.base)
    ANCHORS['hind' + _s] = ('legH' + _s + '3', _f(J['H'][3]))
    ANCHORS['shank' + _s] = ('legM' + _s + '2', _f(tuple(0.5 * (np.array(J['M'][1]) + np.array(J['M'][2])))))  # (the clatter's)
    ANCHORS['wrist' + _s] = ('wingFore' + _s, _f(J['wing']['wrist']))
    ANCHORS['tip' + _s] = ('wingF3' + _s, _f(J['wing']['tips'][2]))

KIND = 'standard'
STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'migo_nipper': ('nipperR', 'padR'),
    'migo_seize': ('nipperL', 'nipperR', 'padL', 'padR'),
    'migo_clatter': ('footL', 'footR', 'shankL', 'shankR'),  # the middle pair's claws and shanks: its "upper limbs"
    'migo_clatter_2': ('nipperL', 'nipperR', 'padL', 'padR'),
}
LOOSES = {'migo_spore': 'nipperR'}  # the pod, plucked from the fungoid ridges of its back, leaves the right nipper that flings it
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'thorax': ['thorax'],
    'abdomen': ['abdomen'],
    'head': ['head'] + [f'feeler{k}' for k in range(6)],
    'wingL': [f'wing{n}L' for n in WING], 'wingR': [f'wing{n}R' for n in WING],
    'nipperL': ['legNL1', 'legNL2', 'legNL3'], 'nipperR': ['legNR1', 'legNR2', 'legNR3'],
    'limbL': ['legML1', 'legML2', 'legML3'], 'limbR': ['legMR1', 'legMR2', 'legMR3'],
    'hindL': ['legHL1', 'legHL2', 'legHL3'], 'hindR': ['legHR1', 'legHR2', 'legHR3'],
}
SEVER = {'head': 'kill', 'wingL': 'kill', 'wingR': 'kill', 'nipperL': 'kill', 'nipperR': 'kill',
         'limbL': 'kill', 'limbR': 'kill', 'hindL': 'kill', 'hindR': 'kill'}  # (the sheet's: a wing, a leg, a nipper-limb at its pad, the head)

CHAINS = [  # what never rests: the feelers, each tuft its own
    {'bones': [f'feeler{k}'], 'stiff': 110.0 + 9.0 * k, 'damp': 6.0, 'weight': 0.12, 'sway': [9.0 + k if k < 4 else 4.0, 0.5 + 0.1 * k]} for k in range(6)  # (the rear two, by the wings' roots, least)
]
FOLLOW = [  # follow-through (motion.py): the ellipsoid a little behind the under-body's turn, each wing's ribs behind its arm
    (('thorax', 'head'), 3, 0.4),
    *[((f'wingArm{s}', f'wingFore{s}', f'wingF2{s}'), 2, 0.5) for s in 'LR'],
]
FOLLOW_SKIP = ('migo_nipper', 'migo_seize', 'migo_clatter', 'migo_clatter_2')  # (their nippers are where the game wounds: check.py)

FEELERS = [f'feeler{k}' for k in range(6)]
WINGS = [f'wing{n}{s}' for s in 'LR' for n in WING]
SIDES = [g + s for g in made_by.LEGS for s in 'LR']  # the legs' channels' sides: footNL is the left nipper-limb's pad, kneeHR the right hind knee
_LIMBS = {}


def limbs(sk) -> jointed.Limbed:
    if id(sk) not in _LIMBS:
        _LIMBS[id(sk)] = jointed.Limbed(
            sk, trunk=['thorax', 'head'], arms={},
            legs={g + s: (f'leg{g}{s}1', f'leg{g}{s}2', f'leg{g}{s}3') for g in made_by.LEGS for s in 'LR'},
            free=['abdomen', *FEELERS, *WINGS])
    return _LIMBS[id(sk)]


def base(sk, mod=None, hang=True):
    """The carried pose: six claws on the ground about it (Tripo stood the hindmost and the nipper-limbs a little off it), each knee
    up and out as a crab's, the wings raised as made (the rest pose's)."""
    import mi_go_kit
    return mi_go_kit.base(sk, None)


def solve(sk, ch):
    return limbs(sk).solve(sk, ch)


def clips(sk):
    import sys
    import mi_go_clips
    return mi_go_clips.clips(sk, sys.modules[__name__])
