"""
Charles le Sorcier ("The Alchemist"): his skeleton, his clay and what the game reads of his body. The sheet is
docs/creature_models/charles_le_sorcier.md, his table docs/CREATURE_REVIEWS.md §3 (decided 2026-12-04). The tale's man, as he stands in
the Gothic doorway: "clad in a skull-cap and long mediaeval tunic of dark colour. His long hair and flowing beard were of a terrible and
intense black hue, and of incredible profusion. His forehead, high beyond the usual dimensions; his cheeks, deep-sunken and heavily
lined with wrinkles; and his hands, long, claw-like, and gnarled, were of such a deathly, marble-like whiteness as I have never
elsewhere seen in man. His figure, lean to the proportions of a skeleton, was strangely bent and almost lost within the voluminous
folds of his peculiar garment." His eyes, "twin caves of abysmal blackness", keep no light. Nothing else is on him: no staff, no
cowl, no fire (the painted frames' are not the tale's, §3); his phials are drawn from his tunic as he throws them and are the game's
shots. A plantigrade biped (biped.py) carried bent (CARRY); his left is +x, he faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import biped
import biped_clay as anatomy
from sdf import Clay

ID = 'charles_le_sorcier'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.89, 0.42  # data/bodies.ts: robed, scale 2.1
TRIS = (14000, 6800, 3000)  # a horror's budget, its headroom used (docs/CREATURE_MODELS.md, Triangles: about 14,000, 2026-12-05)
EXTRA_TRIS = 256  # of the first level's: the tunic's four skirts, made by hand (extras), each two bones cut at the knee
PAGE = 1024  # a horror's page (docs/CREATURE_MODELS.md, Textures: 1024 px from 2026-12-05)
SKINS = ['base']  # (no eldritch variant in his row)
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}
DENSITY = {'head': 1.7, 'jaw': 1.5, 'handL': 1.4, 'handR': 1.4, 'f1L': 1.3, 'f1R': 1.3, 'f2L': 1.3, 'f2R': 1.3, 'thL': 1.2, 'thR': 1.2}

S = 1.045  # his frame against a man of 1.75 m: 1.83 m to the crown, standing straight


def _s(p):
    return tuple(np.array(p, float) * S)


J = anatomy.digits({  # his joints at rest, the left side's: a long, narrow frame
    'hips': _s((0.0, 0.96, -0.01)), 'spine': _s((0.0, 1.1, -0.02)), 'chest': _s((0.0, 1.26, -0.018)), 'neck': _s((0.0, 1.462, -0.012)),
    'head': _s((0.0, 1.568, 0.012)), 'crown': _s((0.0, 1.758, 0.0)), 'jaw': _s((0.0, 1.578, 0.044)), 'chin': _s((0.0, 1.494, 0.104)),
    'clav': _s((0.022, 1.44, 0.032)), 'shoulder': _s((0.19, 1.42, -0.02)), 'elbow': _s((0.3, 1.15, -0.038)), 'wrist': _s((0.41, 0.892, -0.018)),
    'knuckle': _s((0.45, 0.8, -0.01)), 'palm': (-0.906, -0.423, 0.0),
    'thigh': _s((0.088, 0.895, 0.0)), 'knee': _s((0.108, 0.49, 0.028)), 'ankle': _s((0.118, 0.085, -0.03)), 'heel': -0.085 * S,
    'ball': _s((0.124, 0.028, 0.112)), 'toe': _s((0.128, 0.017, 0.182)),
}, length=0.108, breadth=0.04)  # (long fingers: "long, claw-like, and gnarled")


TAILS = [  # the tunic's skirts, hung from the hips: the thighs push them (biped.Rig), their chains swing them
    ('tailF', _s((0.0, 0.92, 0.152)), _s((0.0, 0.22, 0.248))),
    ('tailB', _s((0.0, 0.92, -0.172)), _s((0.0, 0.22, -0.268))),
    ('tailL', _s((0.18, 0.92, -0.01)), _s((0.276, 0.22, -0.01))),
    ('tailR', _s((-0.18, 0.92, -0.01)), _s((-0.276, 0.22, -0.01))),
]
PUSHES = {'tailF': ('front', 1.0, 2.0), 'tailB': ('back', 0.9, 2.0), 'tailL': ('front', 0.35, 6.0), 'tailR': ('front', 0.35, 6.0)}  # (the sides
# carried a little after the front, so the gap the front leaves as a thigh lifts it is never wide)


BEARD = (_s((0.0, 1.49, 0.11)), _s((0.0, 1.27, 0.15)))  # the beard's own bone, from the chin down over the breast


def _cloth(sk):
    """The skirts, each kin to both thighs (it hangs about them: where the legs stride inside it, the tunic is pushed, not pierced);
    the beard, kin to the chest it lies on."""
    biped.long_skirts(sk, TAILS)  # (each two bones, folding at the knee: docs/CREATURE_MODELS.md, Motion)
    sk.bone('beard', 'jaw', *BEARD, kin=('chest',))


def skeleton():
    return biped.skeleton(J, extra=_cloth)


def _arm(c, s):
    """A lean arm in the tunic's long sleeve, loose about the forearm, the long white hand bare below it."""
    f = lambda p: np.array(p, float) * biped.SIDES[s]  # noqa: E731
    sh, el, wr = f(J['shoulder']), f(J['elbow']), f(J['wrist'])
    c.cone('clav' + s, f(_s((0.05, 1.44, -0.03))), f(_s((0.19, 1.405, -0.026))), 0.056, 0.064, k=0.035)  # the shoulder, under the cloth
    c.ball('arm' + s, sh + f((0.008, -0.02, 0.0)), 0.068, k=0.03)
    anatomy.limb(c, 'arm' + s, sh, el, 0.066, 0.062, k=0.024)  # the full sleeve over a bone-thin arm
    c.ball('fore' + s, el + f((0.004, 0.0, -0.012)), 0.062, k=0.018)
    hem = wr + (el - wr) * 0.14
    anatomy.limb(c, 'fore' + s, el, hem, 0.064, 0.086, k=0.022)  # the sleeve widening to its hem
    c.cone('fore' + s, hem, wr + (el - wr) * 0.04, 0.084, 0.08, k=0.006)  # the hem, standing well off the wrist
    c.cone('fore' + s, hem, wr, 0.026, 0.022, k=0.01)  # the bare wrist, all bone
    anatomy.hand(c, J, s, breadth=0.04, thick=0.018, finger=0.0105, knuckles=1.35)  # long, claw-like, gnarled: knotted knuckles


def _leg(c, s):
    """A lean leg in dark hose under the tunic, a soft low shoe."""
    f = lambda p: np.array(p, float) * biped.SIDES[s]  # noqa: E731
    hip, kn, an = f(J['thigh']), f(J['knee']), f(J['ankle'])
    c.ball('thigh' + s, f(_s((0.085, 0.86, -0.05))), (0.084, 0.08, 0.082), k=0.03)
    anatomy.limb(c, 'thigh' + s, hip, kn, 0.078, 0.056, k=0.026)
    c.ball('shin' + s, kn + f((0.0, 0.0, 0.01)), 0.05, k=0.018)  # the knee's bone
    anatomy.limb(c, 'shin' + s, kn, an + f((0.0, 0.04, 0.0)), 0.052, 0.038, k=0.02)
    anatomy.foot(c, J, s, breadth=0.044, high=0.04, toes=0.046)


def clay() -> Clay:
    c = Clay()
    # a skeleton's trunk lost in a voluminous tunic: the cloth falls loose from the shoulders to the skirts (no belt: the tale gives none)
    c.cone('hips', _s((0.0, 0.89, -0.02)), _s((0.0, 1.0, -0.016)), 0.184, 0.18, k=0.045, squash=(1.0, 0.82), across=(1, 0, 0))
    c.cone('spine', _s((0.0, 1.0, -0.016)), _s((0.0, 1.16, -0.012)), 0.176, 0.19, k=0.045, squash=(1.0, 0.8), across=(1, 0, 0))
    c.cone('chest', _s((0.0, 1.16, -0.012)), _s((0.0, 1.37, -0.024)), 0.198, 0.19, k=0.05, squash=(1.0, 0.74), across=(1, 0, 0))
    c.ball('chest', _s((0.0, 1.22, 0.04)), (0.16, 0.12, 0.07), k=0.05)  # the cloth hanging off the breast, in folds
    c.ball('chest', _s((0.0, 1.39, -0.04)), (0.17, 0.06, 0.09), k=0.045)  # the yoke, over the bones of the shoulders
    c.ball('chest', _s((0.0, 1.3, -0.08)), (0.13, 0.09, 0.06), k=0.045)  # the bent back
    c.cone('neck', _s((0.0, 1.42, -0.014)), _s((0.0, 1.58, 0.004)), 0.042, 0.04, k=0.03)  # a thin neck, the cords standing in it
    # his face: a forehead high beyond the usual, the cheeks deep-sunken, a long thin nose; the beard flowing over the breast
    anatomy.head(c, J, width=0.078, high=0.118, deep=0.1, brow=1.15, nose=1.15, jaw=0.95, ears=1.0, full=0.62, lip=0.8, cheek=1.2)
    hd, ch, jw = np.array(J['head']), np.array(J['chin']), np.array(J['jaw'])
    c.ball('head', hd + [0.0, 0.17, -0.012], (0.082, 0.04, 0.09), k=0.02)  # the skull-cap, close over the crown
    for sx in (1, -1):
        c.cone('jaw', jw + [0.05 * sx, 0.004, -0.02], ch + [0.03 * sx, -0.01, -0.006], 0.022, 0.026, k=0.016)  # the beard along the jaw
        c.ball('head', hd + [0.058 * sx, 0.016, 0.028], (0.018, 0.03, 0.02), k=0.012)  # and up the sunken cheeks
    bd, bt = np.array(BEARD[0]), np.array(BEARD[1])
    c.cone('beard', bd + [0.0, 0.01, -0.014], bt, 0.068, 0.03, k=0.035, squash=(1.0, 0.42), across=(1, 0, 0))  # the beard, flowing broad over the breast
    c.ball('beard', bd + (bt - bd) * 0.32 + [0.0, 0.0, -0.004], (0.074, 0.08, 0.03), k=0.035)  # its profusion, broadest under the chin
    # the hair, long and of incredible profusion: down from under the cap to the shoulders, behind the ears and down the back
    c.ball('head', hd + [0.0, 0.1, -0.05], (0.094, 0.084, 0.08), k=0.03)
    for sx in (1, -1):
        c.cone('head', hd + [0.072 * sx, 0.08, -0.03], hd + [0.09 * sx, -0.1, -0.05], 0.04, 0.036, k=0.03)  # falling thick past each ear
    c.cone('head', hd + [0.0, 0.08, -0.08], hd + [0.0, -0.11, -0.1], 0.08, 0.07, k=0.03)  # down the nape
    c.cone('chest', _s((0.0, 1.5, -0.1)), _s((0.0, 1.3, -0.13)), 0.1, 0.07, k=0.03, squash=(1.0, 0.6), across=(1, 0, 0))  # and over the back
    _arm(c, 'L')
    _arm(c, 'R')
    _leg(c, 'L')
    _leg(c, 'R')
    return c


def spare(sk, points, owner):
    """What the collapse keeps more of (mesh_ops.decimate): the face, before the hair and the skull."""
    names = np.array(sk.names)[owner]
    return 0.03 * (np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.03) & (points[:, 1] > 1.5))


def mx(p):
    return (-p[0], p[1], p[2])


_EYE = tuple(np.array(_s((0.03, 1.622, 0.082))))
_PALM = np.array(J['wrist']) + (np.array(J['knuckle']) - np.array(J['wrist'])) * 0.5 + np.array(anatomy.frame_of(J, 'L')[2]) * 0.02
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _EYE),
    'eyeR': ('head', mx(_EYE)),
    'muzzle': ('head', _s((0.0, 1.592, 0.126))),  # the face's foremost point, the nose
    'mouth': ('jaw', _s((0.0, 1.54, 0.1))),
    'brow': ('head', _s((0.0, 1.672, 0.097))),
    'palmL': ('handL', tuple(_PALM)),
    'palmR': ('handR', mx(_PALM)),
    'phial': ('handR', mx(_PALM + np.array(anatomy.frame_of(J, 'L')[2]) * 0.03)),  # what the right hand holds: where a phial leaves it
    'heelL': ('footL', (J['ankle'][0], 0.0, J['heel'])),
    'heelR': ('footR', mx((J['ankle'][0], 0.0, J['heel']))),
    'ballL': ('footL', (J['ball'][0], 0.0, J['ball'][2])),
    'ballR': ('footR', mx((J['ball'][0], 0.0, J['ball'][2]))),
    'footL': ('footL', (J['ankle'][0] + 0.004, 0.0, 0.03)),
    'footR': ('footR', mx((J['ankle'][0] + 0.004, 0.0, 0.03))),
}

KIND = 'horror'  # (check.py's budget: a horror's, 8,000 to 20,000 triangles on a 512 px page)
STRIKES = {'charles_splash': ('phial',), 'charles_poison': ('palmL', 'palmR')}  # what delivers each blow (check.py)
LOOSES = {'charles_vial': 'phial', 'charles_vials': 'phial'}  # where his phials leave his hand, on the frame the simulation looses them
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger', 'evade': 'run'}  # (a step aside plays the gaits, modelPlayer.ts)

PARTS = {
    'hips': ['hips'],
    'tunic': ['tailF', 'tailB', 'tailL', 'tailR', 'tailF2', 'tailB2', 'tailL2', 'tailR2'],
    'chest': ['spine', 'chest', 'clavL', 'clavR'],
    'head': ['neck', 'head'],
    'jaw': ['jaw', 'beard'],
    'armL': ['armL'], 'armR': ['armR'],
    'foreL': ['foreL'], 'foreR': ['foreR'],
    'handL': ['handL', 'thL', 'f1L', 'f2L'], 'handR': ['handR', 'thR', 'f1R', 'f2R'],
    'thighL': ['thighL'], 'thighR': ['thighR'],
    'shinL': ['shinL'], 'shinR': ['shinR'],
    'footL': ['footL', 'toeL'], 'footR': ['footR', 'toeR'],
}
CLOTH = ('tunic',)  # what a limb may press up to CLOTH_DEPTH (selfhit.py): the tunic's skirts, pushed by the striding legs

SEVER = {}  # (a horror whose death burns him, data/bossDeaths: no blade parts him)

CHAINS = [  # what never rests: the long skirts of the tunic, heavy, and the beard
    {'bones': ['beard'], 'stiff': 70.0, 'damp': 7.0, 'weight': 0.5, 'sway': [0.4, 0.21]},
    {'bones': ['tailF', 'tailF2'], 'stiff': 40.0, 'damp': 6.0, 'weight': 1.0, 'sway': [1.0, 0.2]},
    {'bones': ['tailB', 'tailB2'], 'stiff': 36.0, 'damp': 5.5, 'weight': 1.0, 'sway': [1.2, 0.17]},
    {'bones': ['tailL', 'tailL2'], 'stiff': 44.0, 'damp': 6.0, 'weight': 0.9, 'sway': [0.8, 0.23]},
    {'bones': ['tailR', 'tailR2'], 'stiff': 44.0, 'damp': 6.0, 'weight': 0.9, 'sway': [0.8, 0.19]},
]
FOLLOW = [  # follow-through (motion.py): the neck a little behind the chest's turn, the head behind the neck
    (('chest', 'neck', 'head'), 3, 0.5),
]

CARRY = {'hips': (0.0, -0.02, 0.01), 'hips_rot': (4.0, 0.0, 0.0), 'spine': (6.0, 0.0, 0.0), 'chest': (12.0, 0.0, 0.0), 'neck': (6.0, 0.0, 0.0),
         'head': (-16.0, 0.0, 0.0), 'jaw': (0.0, 0.0, 0.0), 'clavL': (0.0, 0.0, 3.0), 'clavR': (0.0, 0.0, 3.0)}  # how he is carried: "strangely
# bent", the back bowed and the head thrust forward and lifted to look out from under the high brow

_RIGS = {}


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J, PUSHES)
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


HANG = {'L': (0.11, -0.5, 0.08), 'R': (-0.11, -0.5, 0.08)}  # each wrist from its shoulder: the long arms hang a little before him


def base(sk, mod=None, hang=True):
    """The carried pose: bent, the feet a little apart, the long hands hanging before his thighs, the fingers crooked like claws."""
    from keykit import Channels
    b = rig(sk).rest()
    b['elbowL'], b['elbowR'] = (0.8, 0.0, -0.6), (-0.8, 0.0, -0.6)
    b['wristL'], b['wristR'] = (8.0, 0.0, 0.0), (8.0, 0.0, 0.0)
    b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (38.0,), (40.0,), (16.0,), (16.0,)
    b['footL'], b['footR'] = np.array([0.12, J['ankle'][1], -0.02]), np.array([-0.12, J['ankle'][1], -0.03])
    b['kneeL'], b['kneeR'] = (0.15, 0.0, 1.0), (-0.15, 0.0, 1.0)
    b['footL_rot'], b['footR_rot'] = (0.0, -6.0, 0.0), (0.0, 7.0, 0.0)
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
    """What is added by hand: the tunic's long skirts (charles_le_sorcier_tunic.py)."""
    import charles_le_sorcier_tunic as tunic
    return tunic.skirts()


def poses(sk):
    import sys
    return biped.extremes(sys.modules[__name__], sk)


def clips(sk):
    import sys
    import charles_le_sorcier_clips
    return charles_le_sorcier_clips.clips(sk, sys.modules[__name__])
