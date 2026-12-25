"""
The Child of Yig ("The Curse of Yig"): one rattler, its skeleton and its clay, drawn as the brood's members (docs/CREATURE_MODELS.md,
"The formats": `members`; docs/creature_models/child_of_yig.md, Phase 15b). The tale's brood is "one convoluted expanse", at the fire a
"seething, brown-speckled mass of wriggling rattlesnakes": so each is a rattlesnake, laid in a loose S on the ground with its neck raised
in a second, smaller S and its broad head level, its rattle at the tail's tip. Built in code, a tapered body swept along a jawed spine
(the sheet); no legs, no feet, no prints. Its left is +x; it faces +z; metres.

The members fill the swarm's capsule (data/bodies.ts: 0.49 m high, 0.56 m round): `MEMBERS` says how many, where each rests in the
swarm's own frame and each one's phase; render/models/modelSwarm.ts moves them in the game, drawn SWARM.size larger than built.
"""

from __future__ import annotations

import numpy as np

import jointed
from rig import IDENT, Skeleton, qinv, qmul, quat
from sdf import Clay

ID = 'child_of_yig'
PLAN = 'swarm'
HEIGHT, RADIUS = 0.49, 0.56  # data/bodies.ts: swarm, scale 1.4: the brood's capsule, which the members fill
STEP = 0.003  # the clay's grid: the tail's tip is a centimetre across
TRIS = (1200, 600, 280)  # one snake; the brood's budget is MEMBERS['count'] of it (2,500 to 6,000 for a standard enemy)
CADENCE = 3.5  # the most cycles of its wave a second: past it the body glides
RUN = (0.45, 1.2)  # m/s over which its slide becomes its rush
PAGE = 128
OWN_MATTER = True  # its page's own colour measured into the meta (build.py): brown speckled over tan, not the frames' sand
SKINS = ['base']
VIEW = (0.62, (0.0, 0.09, -0.03))  # how the tools' sheets frame one snake (check.py, build.py --sheet)
DENSITY = {'head': 1.8, 'jaw': 1.5, 'neck': 1.2}

# the spine, from the rattle to the skull: the tail's tip out to its left behind, the body in a loose S on the ground, then the neck
# raised in a smaller S, the head held level above the front of the body
BODY = [(0.085, 0.010, -0.255), (0.135, 0.014, -0.17), (0.10, 0.019, -0.07), (0.0, 0.022, -0.017), (-0.10, 0.022, -0.034),
        (-0.136, 0.022, 0.05), (-0.07, 0.024, 0.12), (0.017, 0.04, 0.12), (0.034, 0.10, 0.085), (0.01, 0.16, 0.11)]
GIRTH = [0.005, 0.01, 0.015, 0.019, 0.021, 0.021, 0.019, 0.016, 0.012, 0.011]  # half thickness at each point
SNOUT = (0.0, 0.153, 0.19)
JAW, CHIN = (0.0, 0.149, 0.128), (0.0, 0.145, 0.182)  # (hinged under the back of the skull, its tip under the snout)
FRONT = ['hips', 'spine', 'chest', 'rise', 'neck']  # from the middle of the body forward, BODY[3] to BODY[9]
TAIL = ['tail1', 'tail2', 'tail3']  # from the middle back to the rattle, BODY[3] to BODY[0]


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    for i, name in enumerate(FRONT):
        sk.bone(name, 'root' if i == 0 else FRONT[i - 1], BODY[3 + i], BODY[4 + i])
    sk.bone('head', 'neck', BODY[9], SNOUT)
    sk.bone('jaw', 'head', JAW, CHIN)
    for i, name in enumerate(TAIL):
        sk.bone(name, 'hips' if i == 0 else TAIL[i - 1], BODY[3 - i], BODY[2 - i])
    return sk


def clay() -> Clay:
    c = Clay()
    for i, name in enumerate((*FRONT, 'neck')):  # the body, round and a little flat on the belly; the neck is its last two lengths, up to the skull (2026-12-25: the last was not laid, and the head stood clear of it)
        c.cone(name, BODY[3 + i], BODY[4 + i], GIRTH[3 + i], GIRTH[4 + i], k=0.012, squash=(1.0, 0.82), across=(0.0, 1.0, 0.0))
    for i, name in enumerate(TAIL):  # the tail, thinning to the rattle
        c.cone(name, BODY[3 - i], BODY[2 - i], GIRTH[3 - i], GIRTH[2 - i], k=0.01, squash=(1.0, 0.85), across=(0.0, 1.0, 0.0))
    for k in range(4):  # the rattle: four dry rings, each a little smaller, past the tail's tip
        t = 0.32 + 0.22 * k
        p = tuple(BODY[1][j] + (BODY[0][j] - BODY[1][j]) * t for j in range(3))
        c.ball('tail3', p, (0.0085 - 0.0012 * k, 0.0068 - 0.001 * k, 0.0085), k=0.003)
    # the head: a broad flat wedge, widest behind the eyes, the snout blunt; the narrow neck under it
    c.ball('head', (0.0, 0.158, 0.135), (0.021, 0.012, 0.03), k=0.008)
    c.cone('head', (0.0, 0.158, 0.145), (0.0, 0.154, 0.186), 0.015, 0.008, k=0.008, squash=(1.0, 0.7), across=(1.0, 0.0, 0.0))
    c.cone('jaw', JAW, CHIN, 0.011, 0.006, k=0.004, squash=(1.0, 0.55), across=(1.0, 0.0, 0.0))
    for s in (1, -1):  # the eyes' sockets, set high on the head's sides under a little brow
        c.ball('head', (0.0145 * s, 0.163, 0.158), 0.0042, k=0.002, cut=True)
    return c


ANCHORS = {
    'eyeL': ('head', (0.0142, 0.163, 0.158)),
    'eyeR': ('head', (-0.0142, 0.163, 0.158)),
    'muzzle': ('head', (0.0, 0.154, 0.19)),
    'mouth': ('jaw', (0.0, 0.147, 0.17)),
    'rattle': ('tail3', BODY[0]),
}

STRIKES = {'brood_prick': ('mouth', 'muzzle')}  # each member's mouth, from where the first to bite stands (MEMBERS['lead'])
LOOSES = {}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {  # a part hangs from its parent by the joint at its first bone (nothing is severed: data/gore.ts gives a swarm 'none')
    'body': ['root', 'hips', 'spine', 'chest'],
    'neck': ['rise', 'neck'],
    'head': ['head'],
    'jaw': ['jaw'],
    'tail': TAIL,
}
SEVER = {}

CHAINS = []
FOLLOW = [  # follow-through (motion.py): the neck a little behind the body's turn, the head behind the neck, the tail behind itself
    (('chest', 'rise', 'neck', 'head'), 3, 0.5),
    (tuple(TAIL), 2, 0.6),
]

# The members: four, as the earlier brood's "three or four separate units" (the sheet); each one's place at rest in the swarm's own frame
# (x to its left, z ahead, metres), on the ground (heap 0: a snake does not ride another's back), its own phase (0..1) and how it is turned
# from the swarm's facing (degrees). The lead ahead with its head free to rise, the others laid round it on separate arcs, heads outward.
MEMBERS = {
    'count': 4,
    'spread': 0.56,  # metres from the middle the members keep within, before a snake's length more (the capsule's radius)
    'length': 0.42,  # a snake's length laid in its S, rattle to snout: how far past the capsule one may stray
    'lead': [0.0, 0.18],  # where the first to bite stands in a blow (check.py holds its mouth to the game's sphere from there)
    'slots': [
        # x, z, heap, phase, turned
        [0.0, 0.16, 0, 0.0, 0], [-0.17, -0.03, 0, 0.37, -64], [0.18, -0.06, 0, 0.71, 72], [0.02, -0.2, 0, 0.18, 168],
    ],
}

_LIMBS = {}


def limbs(sk) -> jointed.Limbed:
    if id(sk) not in _LIMBS:
        _LIMBS[id(sk)] = jointed.Limbed(sk, trunk=['hips', 'spine', 'chest', 'rise', 'neck', 'head'], arms={}, legs={},
                                        free=['jaw', *TAIL])
    return _LIMBS[id(sk)]


CARRY = {}
NECK_LIES = -1.64  # of `side`, how far the neck is turned about its own line: 56 degrees at a death's 34, its bend from upright to flat


def solve(sk, ch):
    """The body's turns; and over them `side`, degrees each length of the body and the tail is rolled about itself where it lies: a snake
    rolled whole about its hips would put half its S under the ground (2026-12-24). The neck, bent as it is raised, is turned the other way
    about the line from its foot to the skull, till its bend lies flat (2026-12-25); the head keeps its own."""
    rot, pos, said = limbs(sk).solve(sk, ch)
    side = float(ch.v('side', (0.0,))[0])
    if side:
        lies = {n: quat(limbs(sk).rest_dir[n], -side if n in TAIL else side) for n in (*FRONT[:-1], *TAIL)}  # (the tail runs the other way)
        lies['neck'] = quat(np.subtract(BODY[9], BODY[7]), NECK_LIES * side)
        for n in (*FRONT, 'head', *TAIL):
            above, own = lies.get(sk.names[sk.parent[sk.index(n)]], IDENT), lies.get(n, IDENT)
            rot[n] = qmul(qmul(qinv(above), rot.get(n, IDENT)), own)
    return rot, pos, said


def base(sk, mod=None):
    """The carried pose: the rest pose, laid in its S, the neck raised."""
    return limbs(sk).rest()


def clips(sk):
    import sys
    import child_of_yig_clips
    return child_of_yig_clips.clips(sk, sys.modules[__name__])
