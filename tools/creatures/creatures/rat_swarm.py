"""
The rat swarm ("The Rats in the Walls"): one rat, its skeleton and its clay, drawn as the swarm's members (docs/CREATURE_MODELS.md,
"The formats": `members`; docs/creature_models/rat_swarm.md). The tale's rats are "the lean, filthy, ravenous army", "ravenous, gigantic
rats", "scampering and milling", "stampeding": so each is a large rat, long in the body and lean, its tail naked and long; the painted
frames give what the tale leaves unsaid, black fur and the tails a dull flesh (their eyes lit red, and the scars, the torn ear and the
bite, were the painter's and the game's: gone, 2026-12-04, the author: "don't invent anything"). Its left is +x; it faces +z; metres.

The members fill the swarm's capsule (data/bodies.ts: 0.49 m high, 0.56 m round): `MEMBERS` says how many, where each rests in the
swarm's own frame, which ride on the heap, and each one's phase; render/models/modelSwarm.ts moves them in the game.
"""

from __future__ import annotations

import numpy as np

import jointed
from rig import Skeleton
from sdf import Clay

ID = 'rat_swarm'
PLAN = 'swarm'
HEIGHT, RADIUS = 0.49, 0.56  # data/bodies.ts: swarm, scale 1.4: the swarm's capsule, which the members fill
STEP = 0.003  # the clay's grid: a rat's legs are a centimetre across (a coarser grid bridges them to the body, and its far levels cannot lighten)
TRIS = (300, 170, 96)  # one rat; the swarm's budget is MEMBERS['count'] of it (2,500 to 6,000 for a standard enemy)
CADENCE = 6.0  # the most gait cycles a second: a rat's legs are 6 cm, and at the swarm's 4.5 m/s a planted foot would sweep its arc in a frame; past 6 its feet glide
RUN = (0.45, 0.9)  # m/s over which its trot becomes its run (a man's is 1.6 to 3)
ACROSS_SEAMS = (2,)  # the farthest level collapses across the page's seams: a rat there is a few pixels, and the seams leave the body nothing else to give
EXTRA_TRIS = 42  # the tail, made by hand (extras): too thin for the clay's grid
PAGE = 128
SKINS = ['base']
VIEW = (0.62, (0.0, 0.1, -0.05))  # how the tools' sheets frame one rat (check.py, build.py --sheet)
DENSITY = {'head': 1.6, 'jaw': 1.4, 'earL': 1.2, 'earR': 1.2}

# joints, left side (+x)
HIPS = (0.0, 0.085, -0.075)
SPINE = (0.0, 0.098, 0.0)
CHEST = (0.0, 0.088, 0.075)
NECK = (0.0, 0.084, 0.125)
HEAD = (0.0, 0.082, 0.158)
SNOUT = (0.0, 0.058, 0.252)
JAW = (0.0, 0.064, 0.172)
EAR = (0.021, 0.104, 0.162)
EAR_TIP = (0.037, 0.123, 0.151)
SCAP = (0.024, 0.088, 0.095)
SHOULDER = (0.034, 0.070, 0.098)
ELBOW = (0.036, 0.040, 0.078)
WRIST = (0.034, 0.012, 0.100)
FORETOE = (0.034, 0.0, 0.122)
THIGH = (0.038, 0.080, -0.080)
KNEE = (0.046, 0.048, -0.050)
ANKLE = (0.044, 0.016, -0.094)
TOE = (0.044, 0.0, -0.040)
TAIL = [(0.0, 0.074, -0.140), (0.0, 0.058, -0.205), (0.0, 0.040, -0.268), (0.0, 0.026, -0.330), (0.0, 0.016, -0.392), (0.0, 0.011, -0.452)]  # its root .. its tip

# The members: how many, and each one's place at rest in the swarm's own frame (x to its left, z ahead, metres), whether it rides the heap
# (0 on the ground, 1 on others' backs), its own phase (0..1) and how it is turned from the swarm's facing (degrees). Laid in a loose
# oval a little longer than broad, the front two ahead of the rest and the three on top over the middle: the painted heap's six or
# seven piled, and the tale's army pouring round them.
MEMBERS = {
    'count': 18,  # (2026-12-04: ten read as a low dark patch past 8 m; eighteen, mounded, are the tale's "army" within a standard enemy's 6,000 triangles)
    'spread': 0.56,  # metres from the middle the members keep within, before a rat's length more (the capsule's radius)
    'length': 0.46,  # a rat's length, snout to tail's tip: how far past the capsule one may stray
    'lead': [0.0, 0.30],  # where the first to bite stands in a blow (check.py holds its mouth to the game's sphere from there)
    'slots': [
        # x, z, heap, phase, turned
        [0.03, 0.30, 0, 0.00, 0], [-0.20, 0.20, 0, 0.37, -34], [0.24, 0.13, 0, 0.71, 28], [-0.05, 0.02, 0, 0.18, -8],
        [0.18, -0.16, 0, 0.55, 40], [-0.24, -0.12, 0, 0.83, -52], [0.03, -0.30, 0, 0.29, 15],
        [0.10, 0.10, 1, 0.62, 62], [-0.11, -0.05, 1, 0.09, -75], [0.08, -0.16, 1, 0.46, 160],
        [0.37, -0.02, 0, 0.12, 95], [-0.38, 0.05, 0, 0.66, -110], [-0.17, -0.37, 0, 0.41, -20], [0.25, -0.33, 0, 0.93, 130],
        [0.11, 0.05, 2, 0.24, -150], [-0.24, 0.07, 1, 0.77, 48], [0.24, -0.03, 1, 0.35, -140], [-0.03, -0.09, 2, 0.58, 25],  # (2026-12-04: two ride two deep)
    ],
}


def mx(p):
    return (-p[0], p[1], p[2])


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    sk.bone('hips', 'root', HIPS, SPINE)
    sk.bone('spine', 'hips', SPINE, CHEST)
    sk.bone('chest', 'spine', CHEST, NECK)
    sk.bone('neck', 'chest', NECK, HEAD)
    sk.bone('head', 'neck', HEAD, SNOUT)
    sk.bone('jaw', 'head', JAW, (0.0, 0.050, 0.236))
    for side, f in (('L', lambda p: p), ('R', mx)):
        sk.bone('ear' + side, 'head', f(EAR), f(EAR_TIP))
        sk.bone('scap' + side, 'chest', f(SCAP), f(SHOULDER), kin=('spine',))
        sk.bone('arm' + side, 'scap' + side, f(SHOULDER), f(ELBOW))
        sk.bone('fore' + side, 'arm' + side, f(ELBOW), f(WRIST))
        sk.bone('paw' + side, 'fore' + side, f(WRIST), f(FORETOE))
        sk.bone('thigh' + side, 'hips', f(THIGH), f(KNEE))
        sk.bone('shin' + side, 'thigh' + side, f(KNEE), f(ANKLE))
        sk.bone('foot' + side, 'shin' + side, f(ANKLE), f(TOE))
    for i in range(5):
        sk.bone(f'tail{i + 1}', 'hips' if i == 0 else f'tail{i}', TAIL[i], TAIL[i + 1])
    return sk


def _side() -> Clay:
    c = Clay()
    # the foreleg: a short arm under the chest, a narrow wrist, a hand of four fingers on the ground
    c.ball('scapL', (0.026, 0.080, 0.090), (0.020, 0.030, 0.032), k=0.012)
    c.cone('armL', SHOULDER, ELBOW, 0.0135, 0.0105, k=0.008)
    c.cone('foreL', ELBOW, WRIST, 0.0085, 0.0062, k=0.005)
    c.cone('pawL', WRIST, FORETOE, 0.0068, 0.0055, k=0.003, squash=(1.0, 0.55), across=(1, 0, 0))
    # the hind leg: a haunch, a lean shank, a long foot flat on the ground
    c.ball('thighL', (0.030, 0.072, -0.072), (0.026, 0.036, 0.038), k=0.012)
    c.cone('thighL', THIGH, KNEE, 0.016, 0.011, k=0.008)
    c.cone('shinL', KNEE, ANKLE, 0.0095, 0.0068, k=0.005)
    c.cone('footL', ANKLE, TOE, 0.0075, 0.006, k=0.003, squash=(1.0, 0.5), across=(1, 0, 0))
    # an ear: a round leaf of skin, thin
    c.cone('earL', EAR, EAR_TIP, 0.0115, 0.0088, k=0.004, squash=(1.0, 0.32), across=(0.7, 0, 0.7))
    # the face's side: a cheek
    c.ball('head', (0.018, 0.074, 0.180), (0.016, 0.017, 0.022), k=0.008)
    return c


def clay() -> Clay:
    c = Clay()
    # the body: lean, long, the back arched, the belly drawn up; a rat's rump wider than its shoulders
    c.ball('hips', (0.0, 0.082, -0.078), (0.044, 0.044, 0.064), k=0.02)
    c.ball('spine', (0.0, 0.091, 0.0), (0.040, 0.044, 0.066), k=0.02)
    c.ball('chest', (0.0, 0.080, 0.072), (0.034, 0.038, 0.050), k=0.02)
    c.cone('neck', (0.0, 0.082, 0.112), (0.0, 0.082, 0.155), 0.029, 0.025, k=0.012)
    # the head: a long wedge to a blunt snout, the nose a little over the mouth
    c.ball('head', (0.0, 0.084, 0.170), (0.024, 0.024, 0.030), k=0.012)
    c.cone('head', (0.0, 0.078, 0.185), (0.0, 0.060, 0.246), 0.020, 0.0085, k=0.012, squash=(1.0, 0.85), across=(1, 0, 0))
    c.ball('head', (0.0, 0.061, 0.251), (0.0085, 0.007, 0.006), k=0.003)  # the nose
    c.cone('jaw', (0.0, 0.060, 0.178), (0.0, 0.051, 0.232), 0.011, 0.0055, k=0.004, squash=(1.0, 0.6), across=(1, 0, 0))
    left = _side()
    c.extend(left).extend(left.mirrored())
    # a lean thing ("lean"): the hips' bones stand under the hide, the ribs lie close
    c.ball('hips', (0.024, 0.112, -0.10), 0.010, k=0.008)
    c.ball('hips', (-0.024, 0.112, -0.10), 0.010, k=0.008)
    for s in (1, -1):  # the eyes' sockets, small and set far forward
        c.ball('head', (0.0175 * s, 0.087, 0.197), 0.0058, k=0.002, cut=True)
    return c


ANCHORS = {
    'eyeL': ('head', (0.0170, 0.087, 0.197)),
    'eyeR': ('head', (-0.0170, 0.087, 0.197)),
    'muzzle': ('head', (0.0, 0.060, 0.254)),
    'mouth': ('jaw', (0.0, 0.054, 0.226)),
    'handL': ('pawL', (0.034, 0.0, 0.112)),  # its contacts: forefeet, and its hind feet (render/models/modelSteps.ts: 'hand' is a fore)
    'handR': ('pawR', (-0.034, 0.0, 0.112)),
    'footL': ('footL', (0.044, 0.0, -0.062)),
    'footR': ('footR', (-0.044, 0.0, -0.062)),
}

STRIKES = {'rats_devour': ('mouth',)}  # each member's mouth, from where the first to bite stands (MEMBERS['lead']): within the game's sphere on every active frame
LOOSES = {}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {  # a part hangs from its parent by the joint at its first bone (nothing is severed: data/gore.ts gives it 'none')
    'hips': ['hips'],
    'body': ['spine', 'chest', 'scapL', 'scapR'],
    'head': ['neck', 'head', 'earL', 'earR'],
    'jaw': ['jaw'],
    'foreL': ['armL', 'foreL', 'pawL'], 'foreR': ['armR', 'foreR', 'pawR'],
    'hindL': ['thighL', 'shinL', 'footL'], 'hindR': ['thighR', 'shinR', 'footR'],
    'tail': ['tail1', 'tail2', 'tail3', 'tail4', 'tail5'],
}
SEVER = {}

CHAINS = [  # what never rests: the tail, lashing late behind every turn; the ears
    {'bones': ['tail2', 'tail3', 'tail4', 'tail5'], 'stiff': 70.0, 'damp': 7.5, 'weight': 0.15, 'sway': [9.0, 0.9]},
    {'bones': ['earL'], 'stiff': 220.0, 'damp': 12.0, 'weight': 0.0, 'sway': [4.0, 1.7]},
    {'bones': ['earR'], 'stiff': 200.0, 'damp': 11.0, 'weight': 0.0, 'sway': [4.0, 1.3]},
]
FOLLOW = [  # follow-through (motion.py): the neck a little behind the chest's turn, the head behind the neck, the tail behind itself
    (('chest', 'neck', 'head'), 3, 0.5),
    (('tail1', 'tail2', 'tail3', 'tail4', 'tail5'), 2, 0.6),
]

_LIMBS = {}


def limbs(sk) -> jointed.Limbed:
    if id(sk) not in _LIMBS:
        _LIMBS[id(sk)] = jointed.Limbed(
            sk, trunk=['hips', 'spine', 'chest', 'neck', 'head'],
            arms={s: ('scap' + s, 'arm' + s, 'fore' + s, 'paw' + s) for s in 'LR'},
            legs={s: ('thigh' + s, 'shin' + s, 'foot' + s) for s in 'LR'},
            free=['jaw', 'earL', 'earR', 'tail1', 'tail2', 'tail3', 'tail4', 'tail5'])
    return _LIMBS[id(sk)]


CARRY = {}


def solve(sk, ch):
    for name, v in CARRY.items():
        ch.add(name, v)
    return limbs(sk).solve(sk, ch)


def _tail_tube():
    """The naked tail: a three-sided tube down its bones, tapering to a point, each ring riding the bone it rests at."""
    rings, names = [], []
    radii = [0.0085, 0.0072, 0.0058, 0.0044, 0.0031, 0.0016]
    for i, (p, r) in enumerate(zip(TAIL, radii)):
        p = np.asarray(p)
        ahead = np.asarray(TAIL[min(i + 1, 5)]) - np.asarray(TAIL[max(i - 1, 0)])
        ahead /= np.linalg.norm(ahead)
        side = np.cross([0.0, 1.0, 0.0], ahead)
        side /= np.linalg.norm(side)
        up = np.cross(ahead, side)
        for k in range(3):
            a = 2 * np.pi * k / 3 + np.pi / 2
            rings.append(p + r * (np.cos(a) * up + np.sin(a) * side))
            names.append(f'tail{min(i + 1, 5)}' if i < 5 else 'tail5')
    tris = []
    for i in range(5):
        for k in range(3):
            a, b = i * 3 + k, i * 3 + (k + 1) % 3
            c, d = a + 3, b + 3
            tris += [(a, b, c), (b, d, c)]
    tip = len(rings)
    rings.append(np.asarray(TAIL[5]) + [0.0, 0.0, -0.012])
    names.append('tail5')
    last = 5 * 3
    tris += [(last + k, last + (k + 1) % 3, tip) for k in range(3)]
    return {'points': np.array(rings), 'tris': np.array(tris)[:, ::-1], 'bones': names}


def extras(sk, body_p, body_t):
    return [_tail_tube()]


def clips(sk):
    import sys
    import rat_swarm_clips
    return rat_swarm_clips.clips(sk, sys.modules[__name__])
