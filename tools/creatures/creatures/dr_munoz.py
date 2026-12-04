"""
Dr Muñoz ("Cool Air"): his skeleton, his clay and what the game reads of his body. The sheet is docs/creature_models/dr_munoz.md, his
table docs/CREATURE_REVIEWS.md (decided 2026-12-02). The tale's man: "short but exquisitely proportioned, and clad in somewhat formal
dress of perfect cut and fit", a "short iron-grey full beard", "an old-fashioned pince-nez", the "lividly inclined complexion"; the painted
frames' grey three-piece suit and wild grey hair, 1.69 m to the crown. On him, as decided: a canister at the left hip worn over the coat
on a belt, two rimed lines from it up to the left shoulder, a short hose from its foot to a brass nozzle clipped on its face (the game's
first design, and the bestiary's "ammonia engine to cool his own flesh"); an amputating knife in the coat's inner breast pocket, which
the right hand draws. The knife, the nozzle and the hose are bones the solver places each frame (`solve`): put away, or carried in the
hand that holds them, as a clip's `drawn` and `held` say. A plantigrade biped (biped.py) carried upright; his left is +x, he faces +z.
"""

from __future__ import annotations

import numpy as np

import biped
import biped_clay as anatomy
from sdf import Clay

ID = 'dr_munoz'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.8, 0.36  # data/bodies.ts: humanoid, scale 2
TRIS = (8200, 4000, 1800)  # a horror's budget, at its low end (docs/CREATURE_MODELS.md, Brief: 8,000 to 20,000)
EXTRA_TRIS = 380  # of the first level's: the coat's skirts, the knife, the nozzle and the hose, made by hand (extras)
PAGE = 512  # a horror's page
SKINS = ['base']
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}
DENSITY = {'head': 1.7, 'jaw': 1.5, 'handL': 1.3, 'handR': 1.3, 'f1L': 1.2, 'f1R': 1.2, 'f2L': 1.2, 'f2R': 1.2, 'thL': 1.2, 'thR': 1.2}

S = 0.965  # his frame against a man of 1.75 m: 1.69 m to the crown


def _s(p):
    return tuple(np.array(p, float) * S)


J = anatomy.digits({  # his joints at rest, the left side's
    'hips': _s((0.0, 0.96, -0.01)), 'spine': _s((0.0, 1.1, -0.02)), 'chest': _s((0.0, 1.26, -0.015)), 'neck': _s((0.0, 1.462, -0.012)),
    'head': _s((0.0, 1.568, 0.012)), 'crown': _s((0.0, 1.752, 0.0)), 'jaw': _s((0.0, 1.58, 0.044)), 'chin': _s((0.0, 1.5, 0.104)),
    'clav': _s((0.024, 1.442, 0.036)), 'shoulder': _s((0.2, 1.42, -0.018)), 'elbow': _s((0.31, 1.152, -0.036)), 'wrist': _s((0.42, 0.9, -0.016)),
    'knuckle': _s((0.456, 0.812, -0.008)), 'palm': (-0.906, -0.423, 0.0),
    'thigh': _s((0.092, 0.895, 0.0)), 'knee': _s((0.112, 0.49, 0.028)), 'ankle': _s((0.122, 0.085, -0.03)), 'heel': -0.085 * S,
    'ball': _s((0.128, 0.028, 0.112)), 'toe': _s((0.132, 0.017, 0.182)),
}, length=0.088, breadth=0.042)

SKIRTS = [  # the coat's skirts, hung from the hips: the thighs push them (biped.Rig), their chains swing them
    ('skirtL', 'hips', _s((0.075, 0.9, 0.14)), _s((0.1, 0.72, 0.17))),
    ('skirtR', 'hips', _s((-0.075, 0.9, 0.14)), _s((-0.1, 0.72, 0.17))),
    ('skirtB', 'hips', _s((0.0, 0.9, -0.15)), _s((0.0, 0.72, -0.19))),
]
PUSHES = {'skirtL': ('front', 1.0, 4.0), 'skirtR': ('front', 1.0, 4.0), 'skirtB': ('back', 0.85, 4.0)}

# the right hand's knife: an amputating knife, its grip closed in the fist (a hammer grip, the blade out of the thumb's side, the edge down)
_ALONG, _ACROSS, _PALM = anatomy.frame_of(J, 'R')
_WR, _KN = np.array(J['wrist']) * [-1, 1, 1], np.array(J['knuckle']) * [-1, 1, 1]
GRIP = _WR + (_KN - _WR) * 0.9 + _PALM * 0.024
BLADE = 0.21
TIP = GRIP + _ACROSS * (0.05 + BLADE)
POCKET = np.array([0.07, 1.34, 0.055])  # where the grip sits put away: in the coat's inner breast pocket at his left, the blade down within (its point clear of the waistcoat's front as his chest turns)
# the left hand's nozzle: a brass nozzle, its grip in the fist, its mouth out of the thumb's side
_AL, _AC, _PL = anatomy.frame_of(J, 'L')
_WL, _KL = np.array(J['wrist']), np.array(J['knuckle'])
NGRIP = _WL + (_KL - _WL) * 0.88 + _PL * 0.022
NOZZLE = 0.15  # from the grip to the mouth
MOUTH = NGRIP + _AC * NOZZLE
NBACK = NGRIP - _AC * 0.04  # where the hose joins it
CAN = np.array([0.255, 0.95, -0.07]) * [1, 1, 1]  # the canister's middle, worn at the left hip over the coat
CAN_R, CAN_H = 0.052, 0.2
OUTLET = CAN + [0.012, -CAN_H / 2 - 0.01, 0.035]  # the hose leaves its foot
CLIP = CAN + [0.03, -0.02, CAN_R + 0.016]  # the nozzle clipped on its face, mouth up
COCK = CAN + [-0.01, -0.06, CAN_R + 0.01]  # the drain cock on its face, below the clip
HOSE = 0.3  # each of the hose's two lengths


def _gear(sk):
    sk.bone('knife', 'chest', tuple(GRIP), tuple(TIP), kin=('handR',))
    sk.bone('hose1', 'hips', tuple(OUTLET), tuple(OUTLET + [0.0, -HOSE, 0.0]))
    sk.bone('hose2', 'hose1', tuple(OUTLET + [0.0, -HOSE, 0.0]), tuple(OUTLET + [0.0, -2 * HOSE, 0.0]))
    sk.bone('nozzle', 'hips', tuple(NGRIP), tuple(MOUTH), kin=('handL', 'hose2'))


def skeleton():
    return biped.skeleton(J, cloth=SKIRTS, extra=_gear)


def _arm(c, s):
    """A slight arm in a coat's sleeve, the cuff turned back over a shirt's, the hand bare."""
    f = lambda p: np.array(p, float) * biped.SIDES[s]  # noqa: E731
    sh, el, wr = f(J['shoulder']), f(J['elbow']), f(J['wrist'])
    c.cone('clav' + s, f(_s((0.06, 1.44, -0.03))), f(_s((0.2, 1.41, -0.024))), 0.05, 0.06, k=0.03)  # the coat's shoulder, cut square
    c.ball('arm' + s, sh + f((0.014, -0.018, 0.0)), (0.066, 0.068, 0.064), k=0.03)  # the sleeve's head, padded
    anatomy.limb(c, 'arm' + s, sh, el, 0.056, 0.047, k=0.022)
    c.ball('fore' + s, el + f((0.004, 0.0, -0.012)), 0.046, k=0.014)  # the elbow in its sleeve
    cuff = wr + (el - wr) * 0.1
    anatomy.limb(c, 'fore' + s, el, cuff, 0.048, 0.042, k=0.018)
    c.cone('fore' + s, cuff + (el - wr) * 0.035, cuff - (el - wr) * 0.01, 0.045, 0.044, k=0.006)  # the sleeve's hem standing off the wrist
    c.cone('fore' + s, cuff, wr, 0.032, 0.027, k=0.01)  # the shirt's cuff
    anatomy.hand(c, J, s, breadth=0.04, thick=0.018, finger=0.0105)


def _leg(c, s):
    """A leg in a suit's trousers, pressed, breaking over a black shoe."""
    f = lambda p: np.array(p, float) * biped.SIDES[s]  # noqa: E731
    hip, kn, an = f(J['thigh']), f(J['knee']), f(J['ankle'])
    c.ball('thigh' + s, f(_s((0.09, 0.85, -0.05))), (0.094, 0.09, 0.09), k=0.035)  # the seat
    anatomy.limb(c, 'thigh' + s, hip, kn, 0.09, 0.068, k=0.03)
    c.ball('shin' + s, kn + f((0.0, 0.0, 0.008)), 0.064, k=0.024)  # the knee in its cloth
    anatomy.limb(c, 'shin' + s, kn, an + f((0.0, 0.05, 0.004)), 0.064, 0.056, k=0.022)  # the trouser leg, straight
    c.cone('shin' + s, an + f((0.0, 0.08, 0.004)), an + f((0.0, 0.03, 0.012)), 0.058, 0.06, k=0.012)  # breaking over the shoe
    anatomy.foot(c, J, s, breadth=0.05, high=0.046, toes=0.05)  # (a shoe: broader and higher than a bare foot, painted black)
    c.ball('foot' + s, f(J['ankle']) + f((0.0, -0.01, 0.0)), (0.044, 0.04, 0.05), k=0.014)  # the shoe's quarter about the ankle


def _gear_clay(c):
    """The canister, its two lines up to the shoulder, its belt; worn over the coat at his left hip."""
    c.cone('hips', CAN + [0, -CAN_H / 2, 0], CAN + [0, CAN_H / 2, 0], CAN_R, CAN_R, k=0.008)
    c.ball('hips', CAN + [0, CAN_H / 2, 0], (CAN_R * 0.95, 0.022, CAN_R * 0.95), k=0.008)  # its domed top
    c.ball('hips', CAN + [0, -CAN_H / 2, 0], (CAN_R * 0.9, 0.016, CAN_R * 0.9), k=0.006)
    c.cone('hips', CAN + [0, -0.03, CAN_R - 0.004], CAN + [0, -0.07, CAN_R + 0.006], 0.012, 0.009, k=0.004)  # the drain cock's barrel
    c.cone('hips', _s((0.0, 0.93, 0.0)) + np.array([0.165, 0.0, 0.07]), _s((0.0, 0.93, 0.0)) + np.array([0.2, 0.0, -0.06]), 0.02, 0.02, k=0.012)  # the belt's strap
    top = CAN + [0.0, CAN_H / 2 + 0.01, 0.0]
    for dx in (-0.012, 0.016):  # the two lines: up out of its top, over the hip and the waist, to the shoulder's front
        a = top + [dx, 0.0, 0.0]
        b = np.array(_s((0.2, 1.08, 0.115))) + [dx, 0.0, 0.0]
        d = np.array(_s((0.17, 1.27, 0.132))) + [dx * 0.8, 0.0, 0.0]
        e = np.array(_s((0.15, 1.4, 0.07))) + [dx * 0.6, 0.0, 0.0]
        c.cone('hips', a, a + (b - a) * 0.5, 0.0095, 0.0095, k=0.004)
        c.cone('spine', a + (b - a) * 0.5, b, 0.0095, 0.0095, k=0.004)
        c.cone('spine', b, b + (d - b) * 0.4, 0.0095, 0.0095, k=0.004)
        c.cone('chest', b + (d - b) * 0.4, d, 0.0095, 0.0095, k=0.004)
        c.cone('chest', d, e, 0.0095, 0.009, k=0.004)


def clay() -> Clay:
    c = Clay()
    # a slight, upright trunk in a coat of perfect cut: buttoned at the waist, the waistcoat and the shirt's front in its V
    c.cone('hips', _s((0.0, 0.89, -0.02)), _s((0.0, 1.0, -0.016)), 0.152, 0.146, k=0.045, squash=(1.0, 0.72), across=(1, 0, 0))
    c.cone('spine', _s((0.0, 1.0, -0.016)), _s((0.0, 1.16, -0.01)), 0.146, 0.158, k=0.045, squash=(1.0, 0.72), across=(1, 0, 0))
    c.cone('chest', _s((0.0, 1.16, -0.01)), _s((0.0, 1.37, -0.022)), 0.168, 0.172, k=0.045, squash=(1.0, 0.68), across=(1, 0, 0))
    c.ball('chest', _s((0.0, 1.3, 0.05)), (0.15, 0.08, 0.06), k=0.04)  # the breast under the lapels
    c.ball('chest', _s((0.0, 1.39, -0.036)), (0.18, 0.058, 0.09), k=0.045)  # the coat's yoke, square
    c.ball('chest', _s((0.0, 1.43, 0.004)), (0.06, 0.03, 0.06), k=0.02)  # the collar about the neck
    c.ball('hips', _s((0.0, 0.88, -0.03)), (0.15, 0.07, 0.11), k=0.04)  # the trousers' seat under the coat
    c.cone('neck', _s((0.0, 1.42, -0.014)), _s((0.0, 1.58, 0.004)), 0.05, 0.047, k=0.03)
    # his face: the brow and the full dark eyes, a short full beard on the jaw, and the wild grey hair of the frames
    anatomy.head(c, J, width=0.076, high=0.104, deep=0.098, brow=1.05, nose=1.0, jaw=1.0, ears=0.95, full=0.9, lip=0.9, cheek=1.0)
    hd, ch = np.array(J['head']), np.array(J['chin'])
    c.ball('jaw', ch + [0.0, -0.006, -0.006], (0.038, 0.034, 0.03), k=0.02)  # the beard's point at the chin
    for sx in (1, -1):
        c.cone('jaw', np.array(J['jaw']) + [0.052 * sx, 0.006, -0.02], ch + [0.028 * sx, 0.0, -0.01], 0.022, 0.024, k=0.016)  # the beard along the jaw
        c.ball('head', hd + [0.06 * sx, 0.02, 0.03], (0.02, 0.03, 0.022), k=0.014)  # and up the cheeks to the ears
    c.ball('head', hd + [0.0, 0.14, -0.024], (0.1, 0.074, 0.106), k=0.03)  # the hair over the crown, standing up wild
    c.ball('head', hd + [0.012, 0.172, 0.01], (0.07, 0.05, 0.07), k=0.03)  # tossed up off the brow
    for sx, dz in ((1, 0.0), (-1, -0.012)):
        c.ball('head', hd + [0.084 * sx, 0.1, -0.03 + dz], (0.05, 0.06, 0.074), k=0.026)  # standing out over each ear
        c.ball('head', hd + [0.1 * sx, 0.13, -0.05 + dz], (0.03, 0.036, 0.044), k=0.02)
    c.ball('head', hd + [0.0, 0.07, -0.09], (0.084, 0.074, 0.054), k=0.03)  # down to the nape
    _arm(c, 'L')
    _arm(c, 'R')
    _leg(c, 'L')
    _leg(c, 'R')
    _gear_clay(c)
    return c


def spare(sk, points, owner):
    """What the collapse keeps more of (mesh_ops.decimate): the face and the beard, before the hair and the skull."""
    names = np.array(sk.names)[owner]
    return 0.03 * (np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.03) & (points[:, 1] < 1.6))


def mx(p):
    return (-p[0], p[1], p[2])


_EYE = tuple(np.array(_s((0.03, 1.624, 0.082))))
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _EYE),
    'eyeR': ('head', mx(_EYE)),
    'muzzle': ('head', _s((0.0, 1.594, 0.124))),
    'mouth': ('jaw', _s((0.0, 1.543, 0.1))),
    'brow': ('head', _s((0.0, 1.668, 0.097))),
    'knifeTip': ('knife', tuple(TIP)),
    'nozzle': ('nozzle', tuple(MOUTH)),  # where his cold leaves (munoz_chill: the simulation looses its bolts there)
    'cock': ('hips', tuple(COCK)),  # what the ammonia is let out of (munoz_ammonia)
    'clip': ('hips', tuple(CLIP + [0.0, 0.0, 0.03])),  # where the left hand takes the nozzle from and gives it back
    'canister': ('hips', tuple(CAN + [0.0, CAN_H / 2 + 0.03, 0.0])),  # its top, where the left hand steadies it
    'pocket': ('chest', tuple(POCKET + [0.0, 0.02, 0.07])),  # the coat's breast, where the right hand draws the knife from
    'palmL': ('handL', tuple(np.array(J['wrist']) + (np.array(J['knuckle']) - np.array(J['wrist'])) * 0.5 + _PL * 0.02)),
    'palmR': ('handR', mx(np.array(J['wrist']) + (np.array(J['knuckle']) - np.array(J['wrist'])) * 0.5 + _PL * 0.02)),
    'heelL': ('footL', (J['ankle'][0], 0.0, J['heel'])),
    'heelR': ('footR', mx((J['ankle'][0], 0.0, J['heel']))),
    'ballL': ('footL', (J['ball'][0], 0.0, J['ball'][2])),
    'ballR': ('footR', mx((J['ball'][0], 0.0, J['ball'][2]))),
    'footL': ('footL', (J['ankle'][0] + 0.004, 0.0, 0.03)),
    'footR': ('footR', mx((J['ankle'][0] + 0.004, 0.0, 0.03))),
}

KIND = 'horror'  # (check.py's budget: a horror's, 8,000 to 20,000 triangles on a 512 px page)
STRIKES = {'munoz_scalpel': ('knifeTip',), 'munoz_incision': ('knifeTip',), 'munoz_clasp': ('palmL',)}  # what delivers each blow (check.py)
LOOSES = {'munoz_chill': 'nozzle'}  # where his bolts leave, on the frame the simulation looses them (check.py)
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger', 'evade': 'run'}  # (a step aside plays the gaits, modelPlayer.ts)

PARTS = {
    'hips': ['hips'],
    'coat': ['skirtL', 'skirtR', 'skirtB'],
    'chest': ['spine', 'chest', 'clavL', 'clavR'],
    'head': ['neck', 'head'],
    'jaw': ['jaw'],
    'armL': ['armL'], 'armR': ['armR'],
    'foreL': ['foreL'], 'foreR': ['foreR'],
    'handL': ['handL', 'thL', 'f1L', 'f2L'], 'handR': ['handR', 'thR', 'f1R', 'f2R'],
    'knife': ['knife'],
    'hose': ['hose1', 'hose2'],
    'nozzle': ['nozzle'],
    'thighL': ['thighL'], 'thighR': ['thighR'],
    'shinL': ['shinL'], 'shinR': ['shinR'],
    'footL': ['footL', 'toeL'], 'footR': ['footR', 'toeR'],
}

SEVER = {}  # (a horror with no `gore` in its death, data/bossDeathsWaking.ts: no blade parts him)

CHAINS = [  # what never rests: the coat's skirts, a little
    {'bones': ['skirtL'], 'stiff': 60.0, 'damp': 7.0, 'weight': 0.8, 'sway': [0.6, 0.2]},
    {'bones': ['skirtR'], 'stiff': 60.0, 'damp': 7.0, 'weight': 0.8, 'sway': [0.6, 0.25]},
    {'bones': ['skirtB'], 'stiff': 52.0, 'damp': 6.5, 'weight': 0.9, 'sway': [0.7, 0.2]},
]

CARRY = {'hips': (0.0, -0.01, 0.0), 'hips_rot': (1.0, 0.0, 0.0), 'spine': (-1.0, 0.0, 0.0), 'chest': (-2.0, 0.0, 0.0), 'neck': (4.0, 0.0, 0.0),
         'head': (-2.0, 0.0, 0.0), 'jaw': (0.0, 0.0, 0.0), 'clavL': (0.0, 0.0, 1.0), 'clavR': (0.0, 0.0, 0.0)}  # how he is carried: upright and
# composed, the chest a little out, the chin drawn in; the left shoulder a shade higher for the canister's lines

_RIGS = {}


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J, PUSHES, free=('knife', 'hose1', 'hose2', 'nozzle'))
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


HANG = {'L': (0.165, -0.495, 0.05), 'R': (-0.13, -0.5, 0.05)}  # each wrist from its shoulder: the arms hang straight, the left held clear of the canister


def base(sk, mod=None, hang=True):
    """The carried pose: upright, the heels near together and the toes turned out, the arms at his sides, the fingers loosely curled."""
    from keykit import Channels
    b = rig(sk).rest()
    b['elbowL'], b['elbowR'] = (0.8, 0.0, -0.6), (-0.8, 0.0, -0.6)
    b['wristL'], b['wristR'] = (0.0, 0.0, 0.0), (0.0, 0.0, 0.0)
    b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (22.0,), (24.0,), (10.0,), (10.0,)
    b['footL'], b['footR'] = np.array([0.11, J['ankle'][1], -0.02]), np.array([-0.11, J['ankle'][1], -0.035])
    b['kneeL'], b['kneeR'] = (0.15, 0.0, 1.0), (-0.15, 0.0, 1.0)
    b['footL_rot'], b['footR_rot'] = (0.0, -8.0, 0.0), (0.0, 9.0, 0.0)
    b['drawn'], b['held'] = (0.0,), (0.0,)
    carried = Channels(b)
    for name, v in CARRY.items():
        carried.add(name, v)
    for s in 'LR':
        b['hand' + s] = rig(sk).shoulder(sk, carried, s) + HANG[s]
        if hang:
            b['hang' + s] = np.array(HANG[s])
    return b


def solve(sk, ch):
    """The body by its rig, then his gear put away or in his hand (dr_munoz_carry.py)."""
    import dr_munoz_carry
    return dr_munoz_carry.solve(sk, ch)


def extras(sk, body_p, body_t):
    """What is added by hand: the knife, the nozzle and the hose (dr_munoz_gear.py)."""
    import dr_munoz_gear as gear
    return gear.meshes()


def poses(sk):
    import sys
    return biped.extremes(sys.modules[__name__], sk)


def clips(sk):
    import sys
    import dr_munoz_clips
    return dr_munoz_clips.clips(sk, sys.modules[__name__])
