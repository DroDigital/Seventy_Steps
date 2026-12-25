"""
A dweller of K'n-yan ("The Mound"): its skeleton and what the game reads of its body. The sheet is docs/creature_models/kn_yan_dweller.md,
its table docs/CREATURE_REVIEWS.md (Phase 15). The tale's sentinels: tall men of the old race in "a sort of dark robe", "a fillet
round" the black hair, "bright trappings", and "a short sword or kindred weapon at his side"; they speak by "unvocal radiations of
thought", and the spokesman "pointed first to his own eyes, then to his forehead, and then to his eyes again".

Its body was generated with Tripo AI from the sheet's prompt (the sheet has it and the task ids) and rigged by Tripo on its biped rig
(the author's rule for bipeds): tripo_body.py brings the rigged download to build/kn_yan_dweller/body.npz, and tripo.py reads it. `J` is
Tripo's joints read into the biped kit's frame, the skin Tripo's weights; the jaw is added by hand, and the robe's skirts, which Tripo
bound to the legs, are hung on the garment's eight double columns as a robe is (drape.py, as the Dagon priest's), so it never parts
between the legs. The short sword in the right fist is made by hand (kn_yan_dweller_sword.py). Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import biped
import drape
import tripo

ID = 'kn_yan_dweller'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.89, 0.378  # data/bodies.ts
TRIS = (5000, 2500, 1150)  # a jointed standard enemy's budget (docs/CREATURE_MODELS.md, Triangles)
EXTRA_TRIS = 70  # the short sword (kn_yan_dweller_sword.py)
PAGE = 256
OWN_MATTER = True  # its page's own colour measured into the meta (build.py): the blue-black robe
SKINS = ['base']
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}
DENSITY = {'head': 1.8, 'jaw': 1.4, 'handL': 1.4, 'handR': 1.2}  # (the sheet: the face, the bare left hand, the fillet)

J = {  # the kit's joints (the left side's and the middle's), read from Tripo's rig on the body (tripo.Body.frame), metres
    'hips': (0.0, 1.002, -0.005), 'spine': (0.0, 1.111, 0.004), 'chest': (0.0, 1.244, 0.004), 'neck': (0.0, 1.576, -0.033),
    'head': (0.0, 1.68, 0.004), 'crown': (0.0, 1.89, 0.012), 'clav': (0.044, 1.525, 0.004), 'shoulder': (0.188, 1.495, -0.055),
    'elbow': (0.395, 1.31, -0.037), 'wrist': (0.575, 1.193, 0.075), 'knuckle': (0.658, 1.137, 0.12),
    'f1': ((0.656, 1.145, 0.141), (0.7, 1.077, 0.177)), 'f2': ((0.66, 1.13, 0.098), (0.703, 1.071, 0.121)),
    'th': ((0.586, 1.164, 0.11), (0.612, 1.107, 0.194)), 'palm': (-0.603, -0.783, 0.157),
    'thigh': (0.096, 0.986, -0.004), 'knee': (0.122, 0.557, -0.004), 'ankle': (0.151, 0.048, -0.041), 'heel': -0.097,
    'ball': (0.203, 0.033, 0.092), 'toe': (0.203, 0.02, 0.166),
    # by hand (Tripo's rig has none): the jaw's hinge under the ear, the chin
    'jaw': (0.0, 1.67, 0.0), 'chin': (0.0, 1.61, 0.105),
}

# the robe's skirts, measured on the body: each row a height and its half breadths across and along, from the hips to the hem
ROWS = [(0.98, 0.205, 0.167), (0.7, 0.22, 0.168), (0.45, 0.237, 0.168), (0.2, 0.25, 0.17), (0.03, 0.258, 0.175)]
ROBE_Z = -0.015
TOP = 1.02  # where the skirts leave the hips
TAILS = drape.tails(ROWS, ROBE_Z, TOP, 0.03)
PUSHES = drape.pushes()
_LEGS = ('hips', 'thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR', 'toeL', 'toeR')


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _skirts(names, body, w):
    """The robe's skirts off the legs Tripo bound them to and onto the garment's columns (drape.made's rule: each point the two columns
    either side of it by its angle, the upper bones above the fold and the lower below it), eased in from the hips."""
    p = body.P
    a = np.degrees(np.arctan2(p[:, 0], p[:, 2] - ROBE_Z)) % 360.0
    r = np.hypot(p[:, 0], p[:, 2] - ROBE_Z)
    t = np.radians(a)
    ax = np.interp(np.clip(p[:, 1], ROWS[-1][0], ROWS[0][0]), [q[0] for q in ROWS][::-1], [q[1] for q in ROWS][::-1])
    az = np.interp(np.clip(p[:, 1], ROWS[-1][0], ROWS[0][0]), [q[0] for q in ROWS][::-1], [q[2] for q in ROWS][::-1])
    rr = np.hypot(ax * np.sin(t), az * np.cos(t))
    legs = w[:, [names.index(n) for n in _LEGS]].sum(1)
    cloth = (r > 0.45 * rr) & (r < 1.5 * rr) & (p[:, 1] < TOP) & (legs > 0.6)
    share = cloth * _smooth(TOP, TOP - 0.07, p[:, 1])
    fold = TAILS[0][1][1] + (TAILS[0][2][1] - TAILS[0][1][1]) * biped.FOLD
    low = _smooth(fold + 0.05, fold - 0.05, p[:, 1])
    j, k = (a // 45.0).astype(int) % 8, (a % 45.0) / 45.0
    out = w * (1.0 - share)[:, None]
    for col, by in ((j, 1.0 - k), ((j + 1) % 8, k)):
        for tail, part in (('', 1.0 - low), ('2', low)):
            idx = np.array([names.index(f'tail{drape.NAMES[c]}{tail}') for c in range(8)])[col]
            np.add.at(out, (np.arange(len(p)), idx), share * by * part)
    return out / out.sum(1, keepdims=True)


def _shares(body):
    """The chin and the lower lip go to the jaw."""
    p = body.P
    s = _smooth
    jaw = s(0.04, 0.08, p[:, 2]) * s(1.648, 1.638, p[:, 1]) * s(1.59, 1.605, p[:, 1]) * s(0.065, 0.045, np.abs(p[:, 0]))
    return [('head', 'jaw', jaw), ('neck', 'jaw', jaw)]


_BODY = []


def made():
    """The body as Tripo made it, at its height (read once)."""
    if not _BODY:
        _BODY.append(tripo.Body(ID, HEIGHT))
    return _BODY[0]


class Robed(tripo.Fitted):
    """Its skeleton, its skin the body's own (tripo.Fitted), the jaw's share given by hand, the skirts on the columns."""

    @property
    def body(self):
        return made()

    def shares(self, body):
        return _shares(body)

    def dense(self):
        if getattr(self, '_w', None) is None:
            super().dense()
            self._w = _skirts(self.names, self.body, self._w)
        return self._w


def _own(sk):
    biped.long_skirts(sk, TAILS)
    import kn_yan_dweller_sword as sword
    sk.bone('sword', 'handR', *sword.BONE)


def skeleton():
    sk = biped.skeleton(J, extra=_own)
    sk.__class__ = Robed
    return sk


def body():
    """The mesh build.py collapses: the download's, its texture seams welded (tripo.py)."""
    return made().welded()


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as its parts' capsules); but the legs, whose
    body went to the robe's skirts, are a man's legs within it (what keeps the cloth out, modelDrape.ts), each forearm ends short of
    the wrist so a blade there takes the hand (and the sword with it), and the sword is its blade."""
    import kn_yan_dweller_sword as sword
    sk = skeleton()
    c = tripo.clay(sk, made(), skip=('sword', 'thighL', 'thighR', 'shinL', 'shinR'))
    for s, x in (('L', 1.0), ('R', -1.0)):
        hip, knee, ankle = (np.array([x * J[k][0], J[k][1], J[k][2]]) for k in ('thigh', 'knee', 'ankle'))
        c.cone('thigh' + s, hip, knee, 0.085, 0.07)
        c.cone('shin' + s, knee, ankle + [0.0, 0.05, 0.0], 0.065, 0.05)
    for p in c.prims:
        if p.bone in ('foreL', 'foreR'):
            d = p.b - p.a
            p.b, p.ra, p.rb = p.a + d * (1.0 - 0.1 / np.linalg.norm(d)), 0.1, 0.1
    c.cone('sword', sword.GUARD, sword.TIP, 0.03, 0.02)
    return c


def extras(sk, body_p, body_t):
    import kn_yan_dweller_sword as sword
    return sword.made()


def spare(sk, points, owner):
    """What the collapse keeps more of: the face under the fillet, and the hands."""
    names = np.array(sk.names)[owner]
    face = np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.04)
    return 0.2 * (face | np.isin(names, ['f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR']))


def mx(p):
    return (-p[0], p[1], p[2])


def _on(a, b, t):
    a, b = np.asarray(a, float), np.asarray(b, float)
    return a + (b - a) * t


_EYE = (0.048, 1.753, 0.085)  # Tripo's eye bones
_PALM = tuple(_on(J['wrist'], J['knuckle'], 0.5) + np.array(J['palm']) * 0.03)
_TIP = tuple(J['f1'][1])
_HEEL, _BALL = (J['ankle'][0], 0.0, J['heel']), (J['ball'][0], 0.0, J['ball'][2])


def _sword():
    import kn_yan_dweller_sword as sword
    return tuple(sword.TIP), tuple(_on(sword.GUARD, sword.TIP, 0.55))


ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _EYE), 'eyeR': ('head', mx(_EYE)),
    'brow': ('head', (0.0, 1.79, 0.11)),  # the forehead the thought leaves from
    'mouth': ('jaw', (0.0, 1.63, 0.11)),
    'chest': ('chest', (0.0, 1.32, 0.15)),
    'palmL': ('handL', _PALM), 'palmR': ('handR', mx(_PALM)),
    'tipL': ('f1L', _TIP), 'tipR': ('f1R', mx(_TIP)),
    'point': ('sword', _sword()[0]), 'edge': ('sword', _sword()[1]),
    'heelL': ('footL', _HEEL), 'heelR': ('footR', mx(_HEEL)),
    'ballL': ('footL', _BALL), 'ballR': ('footR', mx(_BALL)),
    'footL': ('footL', (J['ankle'][0], 0.0, 0.02)), 'footR': ('footR', mx((J['ankle'][0], 0.0, 0.02))),
    'hemF': ('tailF2', (0.0, 0.03, ROBE_Z + 0.17)),
}

STRIKES = {  # what delivers each blow (check.py)
    'tsathian_draw': ('point', 'edge'),
    'tsathian_hilt': ('palmR', 'palmL', 'edge'),
    'tsathian_measure': ('point', 'edge'),
    'tsathian_measure_2': ('point', 'edge'),
}
LOOSES = {}  # (the thought leaves from its brow, its own place: no hand throws it)
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger', 'evade': 'run'}

PARTS = {
    'hips': ['hips'],
    'robe': list(drape.BONES),
    'chest': ['spine', 'chest', 'clavL', 'clavR'],
    'head': ['neck', 'head'],
    'jaw': ['jaw'],
    'armL': ['armL'], 'armR': ['armR'],
    'foreL': ['foreL'], 'foreR': ['foreR'],
    'handL': ['handL', 'thL', 'f1L', 'f2L'], 'handR': ['handR', 'thR', 'f1R', 'f2R'],
    'sword': ['sword'],  # (below the right hand: a cut that takes the hand takes the sword with it, modelGore.ts)
    'thighL': ['thighL'], 'thighR': ['thighR'],
    'shinL': ['shinL'], 'shinR': ['shinR'],
    'footL': ['footL', 'toeL'], 'footR': ['footR', 'toeR'],
}
CLOTH = ('robe',)  # what a limb may press up to CLOTH_DEPTH (selfhit.py): the robe's skirts

SEVER = {'head': 'kill', 'armL': 'kill', 'armR': 'kill', 'foreL': 'kill', 'foreR': 'kill', 'handL': 'kill', 'handR': 'kill'}  # (the robe keeps the legs)

CHAINS = []  # (the hair is cropped close under the fillet: nothing of it hangs to swing)
DRAPE = drape.record(ROWS, ROBE_Z, stiff=40.0, weight=1.0, sway=(1.0, 0.2))  # "a sort of dark robe", to the ground
FOLLOW = [(('chest', 'neck', 'head'), 3, 0.25)]  # the head all but still as the feet cross

CARRY = {'hips': (0.0, -0.025, 0.0)}  # upright ("a straight back", its prompt), the knees a little soft under the robe

_RIGS = {}


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J, PUSHES)
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


HANG = {'L': (0.16, -0.37, 0.26), 'R': (-0.16, -0.38, 0.24)}  # each wrist from its shoulder: the bare left hand clear before the robe, the sword low in the right


def base(sk, mod=None, hang=True):
    """The carried pose: upright and poised, the bare left hand a little before it and clear of the robe, the short sword low in the
    right fist, its point forward and down; the feet a little apart under the hem."""
    from keykit import Channels
    b = rig(sk).rest()
    b['elbowL'], b['elbowR'] = (0.9, 0.0, -0.4), (-0.9, 0.0, -0.4)
    b['wristL'], b['wristR'] = (0.0, 0.0, 0.0), (-30.0, 0.0, 0.0)
    b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (14.0,), (80.0,), (6.0,), (40.0,)
    b['footL'], b['footR'] = np.array([0.13, J['ankle'][1], -0.04]), np.array([-0.13, J['ankle'][1], -0.04])
    b['kneeL'], b['kneeR'] = (0.1, 0.0, 1.0), (-0.1, 0.0, 1.0)
    b['footL_rot'], b['footR_rot'] = (0.0, -8.0, 0.0), (0.0, 8.0, 0.0)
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


def poses(sk):
    import sys
    return biped.extremes(sys.modules[__name__], sk)


def clips(sk):
    import sys
    import kn_yan_dweller_clips
    return kn_yan_dweller_clips.clips(sk, sys.modules[__name__])
