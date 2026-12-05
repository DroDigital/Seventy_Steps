"""
The reanimated corpse ("Herbert West—Reanimator"): its skeleton, its clay and what the game reads of its body. The sheet is
docs/creature_models/reanimated_corpse.md. Its body is the tale's: Dr Allan Halsey's, brought back when "it wasn't quite fresh
enough" (II), "white and like a malformed ape or anthropomorphic fiend", and yet "it had been a man" (II); the "mad-eyed
monstrosity" that "seized on Herbert West" (VI). Its size and what it wears are read off its painted frames (64 px to 2.1 m: the
crown 1.74 m up as it would stand, 0.59 m across the shoulders, the smock to 0.62 m, the baggy trousers gathered at bare ankles);
its shape, its face and its carriage are the tale's. A plantigrade biped (biped.py) carried stooped (CARRY); its left is +x, it
faces +z; metres. The rest pose stands it upright, its arms out from its sides and its feet apart, so the skin has both ways to bend.
"""

from __future__ import annotations

import numpy as np

import biped
import biped_clay as anatomy
from sdf import Clay

ID = 'reanimated_corpse'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.89, 0.378  # data/bodies.ts: humanoid, scale 2.1
TRIS = (5000, 2500, 1150)  # a jointed standard enemy's budget, its headroom used (docs/CREATURE_MODELS.md, Triangles, 2026-12-05)
EXTRA_TRIS = 70  # of the first level's: the smock's two tails, made by hand (extras)
PAGE = 256
SKINS = ['base']  # (it has no eldritch variant: no `eldritchVariant` in its row, no frames of one)
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}  # its tubes opened down the back and the inner limbs (uv_seams.py)
DENSITY = {'head': 1.55, 'jaw': 1.45, 'handL': 1.25, 'handR': 1.25, 'f1L': 1.2, 'f1R': 1.2, 'f2L': 1.2, 'f2R': 1.2, 'thL': 1.2, 'thR': 1.2}

J = anatomy.digits({  # its joints at rest, the left side's
    'hips': (0.0, 0.96, -0.01), 'spine': (0.0, 1.1, -0.025), 'chest': (0.0, 1.262, -0.02), 'neck': (0.0, 1.465, -0.012),
    'head': (0.0, 1.575, 0.012), 'crown': (0.0, 1.762, 0.0), 'jaw': (0.0, 1.586, 0.046), 'chin': (0.0, 1.503, 0.11),
    'clav': (0.025, 1.445, 0.04), 'shoulder': (0.212, 1.425, -0.02), 'elbow': (0.33, 1.16, -0.04), 'wrist': (0.453, 0.898, -0.018),
    'knuckle': (0.495, 0.808, -0.01), 'palm': (-0.906, -0.423, 0.0),
    'thigh': (0.1, 0.9, 0.0), 'knee': (0.13, 0.49, 0.03), 'ankle': (0.15, 0.085, -0.03), 'heel': -0.088,
    'ball': (0.158, 0.028, 0.112), 'toe': (0.163, 0.016, 0.18),
}, length=0.102, breadth=0.046)
TAILS = [  # the smock's two tails, hung from the hips: the thighs push them (biped.Rig), their chains swing them
    ('tailF', 'hips', (0.0, 0.925, 0.13), (0.0, 0.655, 0.19)),
    ('tailB', 'hips', (0.0, 0.925, -0.15), (0.0, 0.655, -0.21)),
]
PUSHES = {'tailF': ('front', 1.05, 2.0), 'tailB': ('back', 0.85, 2.0)}


def skeleton():
    return biped.skeleton(J, cloth=TAILS)


def _arm(c, s, sleeve, bandage):
    """A shoulder in the smock's short sleeve and the long bare arm below it: `sleeve` how far down the upper arm the cloth comes;
    `bandage` the dressing on its wound ("They dressed its wound", II)."""
    f = lambda p: np.array(p, float) * biped.SIDES[s]  # noqa: E731
    sh, el, wr = f(J['shoulder']), f(J['elbow']), f(J['wrist'])
    c.cone('clav' + s, f((0.06, 1.44, -0.032)), f((0.2, 1.41, -0.026)), 0.056, 0.066, k=0.04)  # the slope from the neck to the shoulder
    c.ball('arm' + s, sh + f((0.008, -0.03, 0.0)), 0.075, k=0.04)  # the deltoid in its sleeve
    c.cone('arm' + s, sh + f((0.0, -0.02, 0.0)), sh + (el - sh) * sleeve, 0.074, 0.07, k=0.018)  # the sleeve, its hem standing off the arm
    anatomy.limb(c, 'arm' + s, sh, el, 0.069, 0.052, bulge=(0.46, 1.14, f((0.0, 0.0, 0.012))), k=0.025)
    c.ball('fore' + s, el + f((0.004, 0.0, -0.016)), 0.05, k=0.016)  # the elbow's point
    anatomy.limb(c, 'fore' + s, el, wr, 0.058, 0.039, bulge=(0.28, 1.16, f((0.007, 0.0, 0.007))), k=0.024)
    if bandage:  # the dressing about the bullet's wound, standing off the arm
        c.cone('arm' + s, sh + (el - sh) * 0.3, sh + (el - sh) * 0.55, 0.075, 0.066, k=0.006)
    anatomy.hand(c, J, s, breadth=0.05, thick=0.025, finger=0.0135)


def _leg(c, s, cuff):
    """A leg in baggy trousers gathered at `cuff` metres up, a bare ankle and a bare foot below."""
    f = lambda p: np.array(p, float) * biped.SIDES[s]  # noqa: E731
    hip, kn, an = f(J['thigh']), f(J['knee']), f(J['ankle'])
    c.ball('thigh' + s, f((0.1, 0.85, -0.062)), (0.118, 0.105, 0.106), k=0.04)  # the seat
    anatomy.limb(c, 'thigh' + s, hip, kn, 0.12, 0.098, bulge=(0.38, 1.04, f((0.008, 0.0, 0.006))), k=0.035)
    c.ball('shin' + s, kn + f((0.0, 0.0, 0.006)), 0.096, k=0.03)  # the knee, cloth bagging over it
    hem = an + (kn - an) * ((cuff - an[1]) / (kn[1] - an[1]))
    c.cone('shin' + s, kn, hem, 0.094, 0.085, k=0.03)
    c.ball('shin' + s, hem + f((0.0, 0.006, 0.004)), (0.08, 0.03, 0.082), k=0.016)  # the trousers gathered and rolled
    c.cone('shin' + s, hem, an + f((0.0, 0.03, 0.0)), 0.05, 0.042, k=0.02)  # the bare shin below them
    anatomy.foot(c, J, s, breadth=0.05, high=0.04, toes=0.045)


def clay() -> Clay:
    c = Clay()
    # the trunk under a loose smock: a sack from the yoke to the hips, broad and deep
    c.cone('hips', (0.0, 0.925, -0.022), (0.0, 1.02, -0.014), 0.2, 0.206, k=0.05, squash=(1.0, 0.72), across=(1, 0, 0))
    c.cone('spine', (0.0, 1.02, -0.014), (0.0, 1.18, -0.006), 0.206, 0.214, k=0.05, squash=(1.0, 0.76), across=(1, 0, 0))
    c.ball('spine', (0.0, 1.07, 0.04), (0.14, 0.1, 0.075), k=0.05)  # the belly
    c.cone('chest', (0.0, 1.18, -0.006), (0.0, 1.365, -0.03), 0.214, 0.2, k=0.05, squash=(1.0, 0.74), across=(1, 0, 0))
    c.ball('chest', (0.0, 1.28, 0.07), (0.17, 0.1, 0.075), k=0.05)  # the breast, the cloth hanging off it
    c.ball('chest', (0.0, 1.385, -0.045), (0.19, 0.068, 0.11), k=0.05)  # the yoke of the shoulders
    c.ball('chest', (0.03, 1.3, -0.1), (0.15, 0.105, 0.072), k=0.05)  # the hump, risen to its left
    c.ball('hips', (0.0, 0.89, -0.04), (0.17, 0.084, 0.124), k=0.04)  # the trousers' seat
    c.cone('neck', (0.0, 1.42, -0.014), (0.0, 1.59, 0.004), 0.07, 0.062, k=0.035)  # a thick neck
    # an old scholar's long, gaunt face ("a learned and self-sacrificing martyr", II): a high brow, hollow cheeks, thin lips
    anatomy.head(c, J, width=0.092, high=0.122, deep=0.112, brow=1.1, nose=1.12, jaw=1.0, ears=1.25, full=0.78, lip=0.75, cheek=1.15)
    # its sides, unlike (§3): the left sleeve torn short and the dressing on that upper arm; the left trouser leg rolled to the calf
    _arm(c, 'L', 0.2, True)
    _arm(c, 'R', 0.5, False)
    _leg(c, 'L', 0.24)
    _leg(c, 'R', 0.115)
    return c


def spare(sk, points, owner):
    """What the collapse keeps more of (mesh_ops.decimate): the face, before the skull. Any weight at all spares a point hard
    (Blender's collapse is not proportional to it), so only the face is named: measured, it about doubles its triangles, taken from
    the trunk and the trousers, whose broad cloth needs fewest."""
    names = np.array(sk.names)[owner]
    return 0.03 * (np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.035))


def mx(p):
    return (-p[0], p[1], p[2])


_EYE = (0.033, 1.632, 0.089)
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _EYE),
    'eyeR': ('head', mx(_EYE)),
    'muzzle': ('head', (0.0, 1.605, 0.134)),  # the face's foremost point, the nose (the name the game's halo and turn read)
    'mouth': ('jaw', (0.0, 1.548, 0.108)),
    'brow': ('head', (0.0, 1.681, 0.107)),
    'palmL': ('handL', (0.465, 0.848, -0.014)),
    'palmR': ('handR', mx((0.465, 0.848, -0.014))),
    'heelL': ('footL', (0.15, 0.0, -0.088)),
    'heelR': ('footR', mx((0.15, 0.0, -0.088))),
    'ballL': ('footL', (0.158, 0.0, 0.112)),
    'ballR': ('footR', mx((0.158, 0.0, 0.112))),
    'footL': ('footL', (0.154, 0.0, 0.03)),
    'footR': ('footR', mx((0.154, 0.0, 0.03))),
}

STRIKES = {'corpse_claw': ('palmR',), 'corpse_seize': ('palmR', 'palmL'), 'corpse_batter': ('palmL', 'palmR'), 'corpse_batter_2': ('brow',)}  # what delivers each
# blow: one of them inside the game's hit sphere on every active frame, as the sphere goes round its arc (check.py)
LOOSES = {'corpse_stone': 'palmR'}  # what a thing thrown leaves: the simulation looses its bolt there, on that frame (check.py)
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {  # a part hangs from its parent by the joint at its first bone's head: where it is severed
    'hips': ['hips'],
    'smock': ['tailF', 'tailB'],
    'chest': ['spine', 'chest', 'clavL', 'clavR'],
    'head': ['neck', 'head'],
    'jaw': ['jaw'],
    'armL': ['armL'], 'armR': ['armR'],
    'foreL': ['foreL'], 'foreR': ['foreR'],
    'handL': ['handL', 'thL', 'f1L', 'f2L'], 'handR': ['handR', 'thR', 'f1R', 'f2R'],
    'thighL': ['thighL'], 'thighR': ['thighR'],
    'shinL': ['shinL'], 'shinR': ['shinR'],
    'footL': ['footL', 'toeL'], 'footR': ['footR', 'toeR'],
}

# where it comes apart (§11): its head at the neck, its limbs at their joints, its trunk at the waist; its smock is never cut, nor its jaw alone (it sits inside the head, so a blade's cut there is read as the head's)
SEVER = {'chest': 'kill', 'head': 'kill', 'armL': 'kill', 'armR': 'kill', 'foreL': 'kill', 'foreR': 'kill', 'handL': 'kill', 'handR': 'kill',
         'thighL': 'kill', 'thighR': 'kill', 'shinL': 'kill', 'shinR': 'kill', 'footL': 'kill', 'footR': 'kill'}

CHAINS = [  # what never rests
    {'bones': ['tailF'], 'stiff': 34.0, 'damp': 5.0, 'weight': 1.0, 'sway': [1.6, 0.29]},
    {'bones': ['tailB'], 'stiff': 30.0, 'damp': 4.6, 'weight': 1.0, 'sway': [2.0, 0.23]},
    {'bones': ['jaw'], 'stiff': 64.0, 'damp': 5.5, 'weight': 0.45, 'sway': [1.3, 1.1]},  # the slack jaw, never quite still
]
FOLLOW = [  # follow-through (motion.py): the neck a little behind the chest's turn, the head behind the neck
    (('chest', 'neck', 'head'), 3, 0.5),
]

CARRY = {'hips': (0.0, -0.08, 0.035), 'hips_rot': (12.0, 0.0, 0.0), 'spine': (9.0, 0.0, 2.0), 'chest': (15.0, -4.0, -3.0), 'neck': (8.0, 0.0, 4.0),
         'head': (-38.0, 0.0, 9.0), 'jaw': (3.0, 0.0, 0.0), 'clavL': (0.0, 0.0, 9.0), 'clavR': (0.0, 0.0, 2.0)}  # how it is carried: stooped from
# the hips, the back hunched, the head thrust forward and turned up to look out from between its shoulders, the left one hitched

_RIGS = {}


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J, PUSHES)
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


HANG = {'L': (0.07, -0.515, 0.08), 'R': (-0.085, -0.525, 0.1)}  # each wrist from its shoulder as the long arms hang before it: the right lower and further forward


def base(sk, mod=None, hang=True):
    """The carried pose: arms hanging from the shoulders, the fingers hooked; the feet apart under it, the knees bowed out, the left foot
    turned out and the right in. `hang` False: the
    same pose with the hands set where they hang (a blow, a fall: clips that place the hands themselves)."""
    from keykit import Channels
    b = rig(sk).rest()
    b['elbowL'], b['elbowR'] = (0.7, 0.0, -0.8), (-0.7, 0.0, -0.8)
    b['wristL'], b['wristR'] = (0.0, 0.0, 0.0), (6.0, 0.0, 0.0)
    b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (30.0,), (36.0,), (14.0,), (18.0,)
    b['footL'], b['footR'] = np.array([0.15, 0.085, -0.02]), np.array([-0.14, 0.085, -0.045])
    b['kneeL'], b['kneeR'] = (0.35, 0.0, 1.0), (-0.3, 0.0, 1.0)
    b['footL_rot'], b['footR_rot'] = (0.0, 6.0, 0.0), (0.0, 12.0, 0.0)
    carried = Channels(b)
    for name, v in CARRY.items():
        carried.add(name, v)
    for s in 'LR':
        b['hand' + s] = rig(sk).shoulder(sk, carried, s) + HANG[s]
        if hang:
            b['hang' + s] = np.array(HANG[s])
    return b


def solve(sk, ch):
    return rig(sk).solve(sk, ch, CARRY)


def _flap(rows, around, bones, back=False):
    """A tail of the smock: rows of points round the hips (each a height, its half breadths across and along, and the bone it rides),
    `around` the angles across it (0 is straight ahead), two-sided, each side on points of its own."""
    pts, names = [], []
    for (y, ax, az), bone in zip(rows, bones):
        for a in around:
            t = np.radians(a + (180.0 if back else 0.0))
            pts.append((ax * np.sin(t), y, az * np.cos(t)))
            names.append(bone)
    pts = np.array(pts)
    n = len(around)
    tris = []
    for r in range(len(rows) - 1):
        for i in range(n - 1):
            a, b, c, d = r * n + i, r * n + i + 1, (r + 1) * n + i, (r + 1) * n + i + 1
            tris += [(a, c, b), (b, c, d)]  # (facing out: round the back the angles run the other way, and so does the cross)
    tris = np.array(tris)
    inward = pts * [0.97, 1.0, 0.97]  # its inner face a little within the outer
    return {'points': np.concatenate([pts, inward]), 'tris': np.concatenate([tris, tris[:, ::-1] + len(pts)]), 'bones': names + names}


def extras(sk, body_p, body_t):
    """What is added by hand to the finished body: the smock's two tails, hanging free of the thighs from under its gathered hips."""
    around = (-66.0, -33.0, 0.0, 33.0, 66.0)  # (the front one narrower and fuller, its edges before the thighs and not about their sides)
    front = _flap([(0.925, 0.182, 0.13), (0.795, 0.27, 0.2), (0.65, 0.285, 0.215)], (-52.0, -26.0, 0.0, 26.0, 52.0), ['hips', 'tailF', 'tailF'])
    back = _flap([(0.925, 0.186, 0.152), (0.795, 0.254, 0.2), (0.65, 0.266, 0.212)], around, ['hips', 'tailB', 'tailB'], back=True)
    return [front, back]


def poses(sk):
    """The rig at its extremes, before its clips are keyed (biped.extremes): `check.py reanimated_corpse --clip extremes`."""
    import sys
    return biped.extremes(sys.modules[__name__], sk)


def clips(sk):
    import sys
    import reanimated_corpse_clips
    return reanimated_corpse_clips.clips(sk, sys.modules[__name__])
