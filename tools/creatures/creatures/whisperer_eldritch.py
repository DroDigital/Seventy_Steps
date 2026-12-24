"""
The Whisperer in Akeley's Chair, its second body (the eldritch variant's own asset, `whisperer_eldritch`; the sheet:
docs/creature_models/whisperer.md, "Rework 3", 2026-12-19): the Mi-Go that wore the face and the gown, whole, no man left, as the
references show it ("pinkish things ... with crustaceous bodies bearing vast pairs of dorsal fins or membraneous wings and several sets
of articulated limbs, and with a sort of convoluted ellipsoid, covered with multitudes of very short antennae, where a head would
ordinarily be"). At the change of his fight's phase the first body tears open where it sits (whisperer_fall.phase) and this one unfolds
out of that same place (whisperer_eldritch_fall.unfold, the game's move `whisperer_unfold`), and from then on it flies: it is drawn
`HOVER` over the floor, its tail's point at a man's knee, so that a blade reaches its abdomen and its hanging limbs.

Its body is whisperer_eldritch_body.py (Tripo AI's, its wings grown and its limbs set on twice more by hand). Its skeleton is its own:
the thorax, the ellipsoid and three ropes of feelers hanging before it, the abdomen in four down to its spike, each wing an arm to the
wrist and three ribs spreading the web, and three pairs of limbs, each a thigh, a shank, the great claw and the nipper's lesser finger
(the first pair on the thorax, the others down the abdomen). No limb stands on anything, so every bone is keyed by its own turn.
Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import jointed
import tripo
from rig import Skeleton

import whisperer_eldritch_body as made_by

ID = 'whisperer_eldritch'
PLAN, KIND = 'jointed', 'horror'
HEIGHT, RADIUS = 2.1, 0.6  # its variant's capsule (data/entities/named.ts: the sprite's `body`, at a scale of 2)
OVER = 0.7  # its wings' raised wrists and ribs above its capsule, at the top of a beat (its variant's `model.over`)
HOVER = 0.4  # metres the game draws it above its ground (its variant's `hover`): check.py holds what strikes there
TRIS = (14000, 6800, 3000)  # a horror's budget (docs/CREATURE_MODELS.md, Triangles; the author: "Keep them")
PAGE = 1024
OWN_MATTER = True  # its page's own colour is what the game tones it from (2026-12-24)
SKINS = ['base']
VIEW = (4.6, (0.0, 1.1, 0.0))
DENSITY = {'head': 1.4, 'legAL3': 1.3, 'legAR3': 1.3, 'nipAL': 1.3, 'nipAR': 1.3}

_A = {  # the great limb as made (the left's): where it leaves the thorax, its elbow, the ball its nipper turns on, the great claw's point,
    # and the lesser finger's knuckle and point
    'shoulder': (0.19, 1.08, 0.09), 'elbow': (0.45, 1.0, 0.24), 'wrist': (0.615, 0.6, 0.34), 'claw': (0.57, 0.11, 0.29),
    'knuckle': (0.575, 0.5, 0.33), 'thumb': (0.5, 0.23, 0.31),
}
_WING = {'root': (0.14, 1.45, -0.1), 'wrist': (0.45, 1.76, 0.03), 'tips': ((1.11, 1.66, -0.38), (0.93, 1.36, -0.33), (0.63, 1.16, -0.31))}  # as made

J = {  # its joints at rest, read on the body as grown, metres; the left's, the right mirrored
    'thorax': (0.0, 1.05, 0.08), 'neck': (0.0, 1.5, 0.18), 'crown': (0.0, 2.08, 0.22),
    'tail': ((0.0, 1.0, 0.03), (0.0, 0.75, -0.14), (0.0, 0.5, -0.29), (0.0, 0.25, -0.39), (0.0, 0.0, -0.47)),  # the abdomen's four, and the spike's point
    'feelers': {'L': ((0.17, 1.72, 0.37), (0.17, 1.47, 0.42), (0.17, 1.22, 0.42)), 'M': ((0.0, 1.72, 0.4), (0.0, 1.47, 0.45), (0.0, 1.2, 0.44)),
                'R': ((-0.17, 1.72, 0.37), (-0.17, 1.47, 0.42), (-0.17, 1.22, 0.42))},
    'wing': {k: (tuple(made_by.grown(v)) if k != 'tips' else tuple(tuple(made_by.grown(t)) for t in v)) for k, v in _WING.items()},
    **{g: {k: tuple(made_by.carried(g, v)) for k, v in _A.items()} for g in made_by.LEGS},
}
HOST = {'A': 'thorax', 'B': 'abd1', 'C': 'abd2'}  # what each pair of limbs is set in


def mx(p):
    return (-p[0], p[1], p[2])


def side(s):
    """A point of the left side's, carried to side `s`."""
    return (lambda p: tuple(p)) if s == 'L' else mx


class Whole(tripo.Fitted):
    """Its own skeleton, its skin the body's as weighted there (whisperer_eldritch_body.weights)."""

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
    sk.bone('thorax', 'root', J['thorax'], J['neck'])
    sk.bone('head', 'thorax', J['neck'], J['crown'])
    for c, (a, b, e) in J['feelers'].items():
        sk.bone(f'feel{c}0', 'head', a, b)
        sk.bone(f'feel{c}1', f'feel{c}0', b, e)
    tail = J['tail']
    for k in range(4):
        sk.bone(f'abd{k + 1}', 'thorax' if k == 0 else f'abd{k}', tail[k], tail[k + 1])
    for s in 'LR':
        f, w = side(s), J['wing']
        sk.bone(f'wingArm{s}', 'thorax', f(w['root']), f(w['wrist']))
        for k, tip in enumerate(w['tips']):
            sk.bone(f'wingF{k + 1}{s}', f'wingArm{s}', f(w['wrist']), f(tip))
    for g in made_by.LEGS:
        for s in 'LR':
            f, at = side(s), J[g]
            sk.bone(f'leg{g}{s}1', HOST[g], f(at['shoulder']), f(at['elbow']))
            sk.bone(f'leg{g}{s}2', f'leg{g}{s}1', f(at['elbow']), f(at['wrist']))
            sk.bone(f'leg{g}{s}3', f'leg{g}{s}2', f(at['wrist']), f(at['claw']))
            sk.bone(f'nip{g}{s}', f'leg{g}{s}3', f(at['knuckle']), f(at['thumb']))
    sk.__class__ = Whole
    return sk


def body():
    return made_by.made().welded()


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as its parts' capsules)."""
    return tripo.clay(skeleton(), made_by.made())


def spare(sk, points, owner):
    """More of the budget where the eye goes: the ellipsoid's knots and its ropes, the great nippers; less on the webs' middles."""
    names = np.array(sk.names)[owner]
    return (0.2 * np.isin(names, ['head', *FEELERS]) + 0.1 * np.isin(names, [f'{b}A{s}{k}' for b, k in (('leg', '3'), ('nip', '')) for s in 'LR'])
            - 0.05 * np.isin(names, [f'wingF{k}{s}' for s in 'LR' for k in (1, 2, 3)]))


FEELERS = made_by.FEELERS
TAIL = made_by.TAIL
WING = made_by.WING
WINGS = [f'wing{n}{s}' for s in 'LR' for n in WING]
LIMBS = [f'{b}{g}{s}{k}' for g in made_by.LEGS for s in 'LR' for b, k in (('leg', '1'), ('leg', '2'), ('leg', '3'), ('nip', ''))]

ANCHORS = {
    'mouth': ('head', (0.0, 1.78, 0.46)),  # the ellipsoid's front, over the ropes: where its buzzing comes from
    'crownTop': ('head', (0.0, 2.06, 0.22)),
    'spike': ('abd4', J['tail'][4]),
    'belly': ('abd1', (0.0, 0.88, 0.1)),
}
for _s in 'LR':
    _f = side(_s)
    ANCHORS['nipper' + _s] = ('legA' + _s + '3', _f(tuple(0.5 * (np.array(J['A']['wrist']) + np.array(J['A']['claw'])))))  # the great claw's toothed edge, midway
    ANCHORS['claw' + _s] = ('legA' + _s + '3', _f(J['A']['claw']))
    ANCHORS['pad' + _s] = ('legA' + _s + '3', _f(J['A']['wrist']))
    ANCHORS['wrist' + _s] = ('wingArm' + _s, _f(J['wing']['wrist']))
    ANCHORS['tip' + _s] = ('wingF1' + _s, _f(J['wing']['tips'][0]))

STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'whisperer_shear': ('nipperR', 'clawR', 'padR'),
    'whisperer_seize': ('nipperL', 'nipperR', 'clawL', 'clawR'),
    'whisperer_stoop': ('nipperL', 'nipperR', 'clawL', 'clawR', 'spike'),
}
LOOSES = {}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'body': ['thorax'],
    'head': ['head'],
    'feelers': FEELERS,  # the ropes of feelers that hang from the ellipsoid down the thorax's front
    'tail': TAIL,
    'wingL': [f'wing{n}L' for n in WING], 'wingR': [f'wing{n}R' for n in WING],
    'nipperL': ['legAL1', 'legAL2', 'legAL3', 'nipAL'], 'nipperR': ['legAR1', 'legAR2', 'legAR3', 'nipAR'],
    'limbL': ['legBL1', 'legBL2', 'legBL3', 'nipBL'], 'limbR': ['legBR1', 'legBR2', 'legBR3', 'nipBR'],
    'hindL': ['legCL1', 'legCL2', 'legCL3', 'nipCL'], 'hindR': ['legCR1', 'legCR2', 'legCR3', 'nipCR'],
}
SEVER = {}
KEEPS = []  # nothing of it stays: it goes up on its wings (data/bossDeathsWaking.ts); what stays in the chair is the first body's
LOOSE_PARTS = ('feelers',)  # they lie against the thorax and brush the wings' arms as it tosses: not seen in play (the author, 2026-12-19)

CHAINS = [  # what never rests: the ropes of feelers before it, each its own; the spike's end
    *[{'bones': [f'feel{c}0', f'feel{c}1'], 'stiff': 60.0 + 8.0 * k, 'damp': 5.0, 'weight': 0.3, 'sway': [5.0 + k, 0.4 + 0.1 * k]} for k, c in enumerate('LMR')],
]
FOLLOW = [  # follow-through (motion.py): the ellipsoid a little behind the thorax's turn, the abdomen trailing, each wing's ribs behind its arm
    (('thorax', 'head'), 3, 0.4),
    (('abd1', 'abd2', 'abd3', 'abd4'), 2, 0.5),
    *[((f'wingArm{s}', f'wingF2{s}'), 2, 0.5) for s in 'LR'],
]
FOLLOW_SKIP = ('whisperer_shear', 'whisperer_seize', 'whisperer_stoop', 'whisperer_unfold')  # (their nippers are where the game wounds: check.py; the unfolding is keyed whole)

SCALES = ['thorax', 'head', *FEELERS, *TAIL, *WINGS, *LIMBS]  # every bone swells out of nothing as it unfolds (whisperer_eldritch_fall.unfold)


def _stowed(p, n, bones, w):
    """Folded away under the gown: each web's skin drawn in to its bones (crumpled wet about its ribs), nothing else moved."""
    sk = skeleton()
    out = np.zeros_like(p)
    for s in 'LR':
        share = (w * np.isin(bones, [f'wing{k}{s}' for k in WING])).sum(1)  # (`bones`: each point's bones by name, beside their weights)
        near = np.full(len(p), 1e9)
        to = np.zeros_like(p)
        for k in WING:
            i = sk.index(f'wing{k}{s}')
            a, b = sk.head[i], sk.tail[f'wing{k}{s}']
            d = b - a
            t = np.clip(((p - a) @ d) / (d @ d), 0.0, 1.0)
            q = a + t[:, None] * d
            dist = np.linalg.norm(p - q, axis=1)
            closer = dist < near
            near[closer], to[closer] = dist[closer], q[closer]
        out += (to - p) * (0.8 * np.clip(share, 0.0, 1.0))[:, None]
    return out


MORPHS = {'stowed': _stowed}
HIDES = {'stowed': (tuple(PARTS), 'body')}  # folded under the gown it is struck nowhere, and nothing of it is measured against itself

_LIMBS = {}


def limbs(sk) -> jointed.Limbed:
    if id(sk) not in _LIMBS:
        _LIMBS[id(sk)] = jointed.Limbed(sk, trunk=['thorax', 'head'], arms={}, legs={}, free=[*FEELERS, *TAIL, *WINGS, *LIMBS])
    return _LIMBS[id(sk)]


def base(sk, mod=None, hang=True):
    """The carried pose: hung in the air as it was made, its limbs hanging, its wings spread (whisperer_eldritch_kit.base)."""
    import whisperer_eldritch_kit
    return whisperer_eldritch_kit.base(sk, None)


DRAWN = [*FEELERS, 'abd2', 'abd3', 'abd4', *[f'wingF{k}{s}' for s in 'LR' for k in (1, 2, 3)], *[n for n in LIMBS if not n.endswith('1')]]
# the bones that are drawn out of the joint before them as it unfolds (`draw_<bone>`: 0 its joint on its parent's, 1 where it belongs)


def solve(sk, ch):
    rot, pos, said = limbs(sk).solve(sk, ch)
    for n in DRAWN:
        v = ch.get('draw_' + n)
        if v is not None:
            pos[n] = -(1.0 - float(np.ravel(v)[0])) * sk.offset(sk.index(n))
    return rot, pos, said


def clips(sk):
    import sys
    import whisperer_eldritch_clips
    return whisperer_eldritch_clips.clips(sk, sys.modules[__name__])
