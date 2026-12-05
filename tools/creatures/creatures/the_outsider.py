"""
The Outsider ("The Outsider"): its skeleton, its clay and what the game reads of its body. The sheet is docs/creature_models/the_outsider.md,
its table docs/CREATURE_REVIEWS.md §4 (decided 2026-12-04). The tale's thing, seen in the glass: "in its eaten-away and bone-revealing
outlines a leering, abhorrent travesty on the human shape; and in its moldy, disintegrating apparel an unspeakable quality", "the
rotting outstretched paw", "the glassy orbs", "something mockingly like myself, yet distorted, shriveled, and decaying like the
castle". Its painted frames agree and fill in what the tale leaves open: a man's frame in grey-green rot, a jacket open over a torn
shirt and the ribs, trousers to the ankles, dark shoes, the head bare, pale glassy eyes, the fingers hooked to claws; 1.78 m to the
crown. Nothing else is on it. A plantigrade biped (biped.py) carried stooped a little (CARRY); its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import biped
import biped_clay as anatomy
from sdf import Clay

ID = 'the_outsider'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.8, 0.36  # data/bodies.ts: humanoid, scale 2
TRIS = (14000, 6800, 3000)  # a horror's budget, its headroom used (docs/CREATURE_MODELS.md, Triangles: about 14,000, 2026-12-05)
EXTRA_TRIS = 144  # of the first level's: the jacket's torn skirts, made by hand (extras)
PAGE = 1024  # a horror's page (docs/CREATURE_MODELS.md, Textures: 1024 px from 2026-12-05)
SKINS = ['base']  # (no eldritch variant in its row)
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}
DENSITY = {'head': 1.7, 'jaw': 1.5, 'handL': 1.3, 'handR': 1.3, 'f1L': 1.25, 'f1R': 1.25, 'f2L': 1.25, 'f2R': 1.25, 'thL': 1.2, 'thR': 1.2}

S = 1.01  # its frame against a man of 1.75 m: 1.78 m to the crown, standing straight (its frames' height)


def _s(p):
    return tuple(np.array(p, float) * S)


J = anatomy.digits({  # its joints at rest, the left side's: a man's frame, shrivelled thin
    'hips': _s((0.0, 0.96, -0.01)), 'spine': _s((0.0, 1.1, -0.02)), 'chest': _s((0.0, 1.26, -0.018)), 'neck': _s((0.0, 1.462, -0.012)),
    'head': _s((0.0, 1.568, 0.012)), 'crown': _s((0.0, 1.752, 0.0)), 'jaw': _s((0.0, 1.58, 0.044)), 'chin': _s((0.0, 1.5, 0.104)),
    'clav': _s((0.024, 1.44, 0.034)), 'shoulder': _s((0.2, 1.418, -0.02)), 'elbow': _s((0.31, 1.15, -0.036)), 'wrist': _s((0.42, 0.896, -0.016)),
    'knuckle': _s((0.458, 0.806, -0.008)), 'palm': (-0.906, -0.423, 0.0),
    'thigh': _s((0.092, 0.895, 0.0)), 'knee': _s((0.112, 0.49, 0.028)), 'ankle': _s((0.122, 0.085, -0.03)), 'heel': -0.085 * S,
    'ball': _s((0.128, 0.028, 0.112)), 'toe': _s((0.132, 0.017, 0.182)),
}, length=0.1, breadth=0.044)  # (long hooked fingers: its frames' claws)

TAILS = [  # the jacket's skirts, hung from the hips, torn: the thighs push them (biped.Rig), their chains swing them
    ('tailL', _s((0.14, 0.93, 0.07)), _s((0.16, 0.72, 0.09))),
    ('tailR', _s((-0.14, 0.93, 0.07)), _s((-0.16, 0.72, 0.09))),
    ('tailB', _s((0.0, 0.93, -0.15)), _s((0.0, 0.7, -0.18))),
]
PUSHES = {'tailL': ('front', 1.0, 4.0), 'tailR': ('front', 1.0, 4.0), 'tailB': ('back', 0.85, 4.0)}


def _cloth(sk):
    """The skirts, each kin to both thighs (they hang about them: a stride pushes them, it does not pierce them)."""
    for name, head, tail in TAILS:
        sk.bone(name, 'hips', head, tail, kin=('thighL', 'thighR'))


def skeleton():
    return biped.skeleton(J, extra=_cloth)


def _arm(c, s, torn):
    """A shrivelled arm in the jacket's sleeve, the sleeve rotted off at `torn` (its share of the forearm), the bone-thin forearm and the
    hooked hand bare below it."""
    f = lambda p: np.array(p, float) * biped.SIDES[s]  # noqa: E731
    sh, el, wr = f(J['shoulder']), f(J['elbow']), f(J['wrist'])
    c.cone('clav' + s, f(_s((0.06, 1.44, -0.03))), f(_s((0.2, 1.41, -0.024))), 0.05, 0.058, k=0.035)
    c.ball('arm' + s, sh + f((0.01, -0.02, 0.0)), 0.06, k=0.03)
    anatomy.limb(c, 'arm' + s, sh, el, 0.056, 0.048, k=0.022)  # the sleeve, hanging loose on what is left of the arm
    c.ball('fore' + s, el + f((0.004, 0.0, -0.012)), 0.046, k=0.014)
    hem = el + (wr - el) * torn
    anatomy.limb(c, 'fore' + s, el, hem, 0.048, 0.046, k=0.016)
    c.cone('fore' + s, hem - (wr - el) * 0.04, hem, 0.05, 0.05, k=0.004)  # the sleeve's rotted end standing off the arm
    anatomy.limb(c, 'fore' + s, hem, wr, 0.03, 0.022, k=0.012)  # the forearm, eaten to its two bones
    anatomy.hand(c, J, s, breadth=0.044, thick=0.018, finger=0.011, knuckles=1.3)  # a paw: long, the knuckles standing


def _leg(c, s, hem):
    """A thin leg in rotted trousers, ragged off at `hem` metres up, a dark shoe below."""
    f = lambda p: np.array(p, float) * biped.SIDES[s]  # noqa: E731
    hip, kn, an = f(J['thigh']), f(J['knee']), f(J['ankle'])
    c.ball('thigh' + s, f(_s((0.09, 0.85, -0.05))), (0.088, 0.086, 0.086), k=0.035)  # the seat
    anatomy.limb(c, 'thigh' + s, hip, kn, 0.08, 0.06, k=0.028)
    c.ball('shin' + s, kn + f((0.0, 0.0, 0.008)), 0.058, k=0.022)  # the knee in its cloth
    end = an + (kn - an) * ((hem - an[1]) / (kn[1] - an[1]))
    anatomy.limb(c, 'shin' + s, kn, end, 0.06, 0.058, k=0.02)  # the trouser leg, hanging loose
    c.cone('shin' + s, end + (kn - an) * 0.03, end, 0.062, 0.062, k=0.004)  # its ragged end
    anatomy.limb(c, 'shin' + s, end, an + f((0.0, 0.03, 0.0)), 0.034, 0.03, k=0.014)  # the shin, shrunk to the bone
    anatomy.foot(c, J, s, breadth=0.048, high=0.044, toes=0.048)  # (a shoe: painted dark)


def clay() -> Clay:
    c = Clay()
    # a shrivelled trunk in a jacket that hangs open on it: the shirt torn, the ribs standing where the flesh is eaten
    c.cone('hips', _s((0.0, 0.89, -0.02)), _s((0.0, 1.0, -0.016)), 0.156, 0.146, k=0.045, squash=(1.0, 0.74), across=(1, 0, 0))
    c.cone('spine', _s((0.0, 1.0, -0.016)), _s((0.0, 1.16, -0.01)), 0.136, 0.156, k=0.045, squash=(1.0, 0.72), across=(1, 0, 0))  # the waist, sunken
    c.cone('chest', _s((0.0, 1.16, -0.01)), _s((0.0, 1.37, -0.022)), 0.17, 0.174, k=0.045, squash=(1.0, 0.68), across=(1, 0, 0))
    for i, y in enumerate((1.2, 1.25, 1.3)):  # the ribs, standing under the open shirt
        for sx in (1, -1):
            c.cone('chest', _s((0.03 * sx, y + 0.02, 0.1)), _s((0.12 * sx, y - 0.02, 0.07)), 0.011, 0.01, k=0.012)
    c.ball('chest', _s((0.0, 1.39, -0.036)), (0.176, 0.058, 0.09), k=0.045)  # the jacket's yoke
    c.ball('chest', _s((0.02, 1.3, -0.08)), (0.13, 0.09, 0.05), k=0.045)  # the back, bowed
    for sx in (1, -1):  # the jacket's fronts, hanging open off the shoulders to the hips
        c.cone('chest', _s((0.1 * sx, 1.38, 0.08)), _s((0.08 * sx, 0.95, 0.11)), 0.03, 0.028, k=0.04, squash=(1.0, 0.4), across=(0, 0, 1))
    c.ball('hips', _s((0.0, 0.88, -0.03)), (0.14, 0.07, 0.1), k=0.04)  # the trousers' seat
    c.cone('neck', _s((0.0, 1.42, -0.014)), _s((0.0, 1.58, 0.004)), 0.044, 0.04, k=0.03)  # a thin neck, its cords standing
    # its head bare and eaten: the skull near the skin, the cheeks fallen in, the nose rotted short, the lips gone from the teeth
    anatomy.head(c, J, width=0.074, high=0.106, deep=0.098, brow=1.25, nose=0.55, jaw=0.85, ears=0.75, full=0.6, lip=0.4, cheek=1.3)
    hd = np.array(J['head'])
    for sx in (1, -1):
        c.ball('head', hd + [0.046 * sx, 0.054, 0.07], (0.02, 0.016, 0.014), k=0.006, cut=True)  # the sockets sunk deeper
    _arm(c, 'L', 0.55)
    _arm(c, 'R', 0.4)
    _leg(c, 'L', 0.2)
    _leg(c, 'R', 0.14)
    return c


def spare(sk, points, owner):
    """What the collapse keeps more of (mesh_ops.decimate): the face, before the skull."""
    names = np.array(sk.names)[owner]
    return 0.03 * (np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.03))


def mx(p):
    return (-p[0], p[1], p[2])


_EYE = tuple(np.array(_s((0.031, 1.622, 0.08))))
_PALM = np.array(J['wrist']) + (np.array(J['knuckle']) - np.array(J['wrist'])) * 0.5 + np.array(anatomy.frame_of(J, 'L')[2]) * 0.02
_TIP = np.array(J['f1'][1])  # the first finger's tip: where a raking paw's claws are
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _EYE),
    'eyeR': ('head', mx(_EYE)),
    'muzzle': ('head', _s((0.0, 1.59, 0.12))),  # the face's foremost point
    'mouth': ('jaw', _s((0.0, 1.54, 0.098))),
    'brow': ('head', _s((0.0, 1.668, 0.096))),
    'palmL': ('handL', tuple(_PALM)),
    'palmR': ('handR', mx(_PALM)),
    'clawL': ('f1L', tuple(_TIP)),
    'clawR': ('f1R', mx(_TIP)),
    'heelL': ('footL', (J['ankle'][0], 0.0, J['heel'])),
    'heelR': ('footR', mx((J['ankle'][0], 0.0, J['heel']))),
    'ballL': ('footL', (J['ball'][0], 0.0, J['ball'][2])),
    'ballR': ('footR', mx((J['ball'][0], 0.0, J['ball'][2]))),
    'footL': ('footL', (J['ankle'][0] + 0.004, 0.0, 0.03)),
    'footR': ('footR', mx((J['ankle'][0] + 0.004, 0.0, 0.03))),
    'kneeL': ('shinL', tuple(np.array(J['knee']) + [0.0, 0.0, 0.06])),
    'kneeR': ('shinR', mx(np.array(J['knee']) + [0.0, 0.0, 0.06])),
}

KIND = 'horror'  # (check.py's budget: a horror's, 8,000 to 20,000 triangles on a 512 px page)
STRIKES = {  # what delivers each blow: its paws, and its whole body pitched after them (check.py)
    'outsider_rake': ('palmR', 'clawR'), 'outsider_clutch': ('palmL', 'palmR'), 'outsider_maul': ('palmR', 'clawR'), 'outsider_maul_2': ('palmL', 'clawL'),
    'outsider_lurch': ('palmL', 'palmR', 'brow'), 'outsider_topple': ('palmL', 'palmR', 'brow', 'kneeL', 'kneeR'), 'outsider_stumble': ('palmL', 'palmR', 'brow'),
}
LOOSES = {}  # it throws nothing
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'hips': ['hips'],
    'jacket': ['tailL', 'tailR', 'tailB'],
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

SEVER = {}  # (its death is the mirror's, data/bossDeathsWaking.ts: its picture breaks in shards; no blade parts it)

CHAINS = [  # what never rests: the torn skirts, and the jaw, slack
    {'bones': ['tailL'], 'stiff': 44.0, 'damp': 5.5, 'weight': 0.8, 'sway': [1.0, 0.26]},
    {'bones': ['tailR'], 'stiff': 44.0, 'damp': 5.5, 'weight': 0.8, 'sway': [1.0, 0.31]},
    {'bones': ['tailB'], 'stiff': 40.0, 'damp': 5.0, 'weight': 0.9, 'sway': [1.2, 0.22]},
    {'bones': ['jaw'], 'stiff': 64.0, 'damp': 5.5, 'weight': 0.4, 'sway': [1.0, 0.9]},
]
FOLLOW = [  # follow-through (motion.py): the neck a little behind the chest's turn, the head behind the neck
    (('chest', 'neck', 'head'), 3, 0.5),
]

CARRY = {'hips': (0.0, -0.03, 0.01), 'hips_rot': (5.0, 0.0, 0.0), 'spine': (4.0, 0.0, 1.0), 'chest': (9.0, -3.0, -2.0), 'neck': (5.0, 0.0, 2.0),
         'head': (-14.0, 4.0, 5.0), 'jaw': (4.0, 0.0, 0.0), 'clavL': (0.0, 0.0, 5.0), 'clavR': (0.0, 0.0, 1.0)}  # how it is carried: stooped a
# little, as its frames stand, the head canted and one shoulder higher ("distorted, shriveled")

_RIGS = {}


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J, PUSHES)
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


HANG = {'L': (0.1, -0.5, 0.07), 'R': (-0.1, -0.505, 0.08)}  # each wrist from its shoulder: the arms hang a little before it


def base(sk, mod=None, hang=True):
    """The carried pose: stooped a little, the feet apart, the arms hanging, the fingers hooked."""
    from keykit import Channels
    b = rig(sk).rest()
    b['elbowL'], b['elbowR'] = (0.8, 0.0, -0.6), (-0.8, 0.0, -0.6)
    b['wristL'], b['wristR'] = (6.0, 0.0, 0.0), (8.0, 0.0, 0.0)
    b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (44.0,), (48.0,), (18.0,), (18.0,)
    b['footL'], b['footR'] = np.array([0.13, J['ankle'][1], -0.02]), np.array([-0.13, J['ankle'][1], -0.035])
    b['kneeL'], b['kneeR'] = (0.25, 0.0, 1.0), (-0.2, 0.0, 1.0)
    b['footL_rot'], b['footR_rot'] = (0.0, -4.0, 0.0), (0.0, 9.0, 0.0)
    carried = Channels(b)
    for name, v in CARRY.items():
        carried.add(name, v)
    for s in 'LR':
        b['hand' + s] = rig(sk).shoulder(sk, carried, s) + HANG[s]
        if hang:
            b['hang' + s] = np.array(HANG[s])
    return b


def solve(sk, ch):
    """The body by its rig."""
    return rig(sk).solve(sk, ch, CARRY)


def extras(sk, body_p, body_t):
    """What is added by hand: the jacket's torn skirts (the_outsider_rags.py)."""
    import the_outsider_rags as rags
    return rags.skirts()


def poses(sk):
    import sys
    return biped.extremes(sys.modules[__name__], sk)


def clips(sk):
    import sys
    import the_outsider_clips
    return the_outsider_clips.clips(sk, sys.modules[__name__])
