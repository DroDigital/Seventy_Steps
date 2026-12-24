"""
The Outsider ("The Outsider"): its skeleton and what the game reads of its body. The sheet is docs/creature_models/the_outsider.md, its
table docs/CREATURE_REVIEWS.md §4 (decided 2026-12-04). The tale's thing, seen in the glass: "in its eaten-away and bone-revealing
outlines a leering, abhorrent travesty on the human shape; and in its moldy, disintegrating apparel an unspeakable quality", "the
rotting outstretched paw", "the glassy orbs", "something mockingly like myself, yet distorted, shriveled, and decaying like the
castle". Its painted frames agree and fill in what the tale leaves open: a man's frame in grey-green rot, a jacket open over a torn
shirt and the ribs, trousers, dark shoes, the head bare, pale glassy eyes, the fingers hooked to claws; 1.78 m to the crown.

Remade 2026-12-10: its body was generated with Tripo AI from the sheet's words (the sheet, "Remade with Tripo", has the prompt and the
task ids), rigged there as a biped and read by tripo.py, centred (`DX`) and grown to its crown; `J` is the kit's frame read where
Tripo's rig put its joints, the jaw by hand; the jacket's skirts (Tripo bound them to the thighs) given to its three tails as the clay
body had them (`_tails`). Tripo made it upright; it is carried stooped as the clay body was (CARRY). A plantigrade biped (biped.py); its
left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import biped
import biped_clay as anatomy
import tripo

ID = 'the_outsider'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.8, 0.36  # data/bodies.ts: humanoid, scale 2
GROWN = 1.78  # its crown: its frames' height, the clay body's
DX = 0.0035  # how far Tripo's rig and body stood to its left of the middle (the trunk's bones and the eyes' mean), taken off
TRIS = (14000, 6800, 3000)  # a horror's budget, its headroom used (docs/CREATURE_MODELS.md, Triangles: about 14,000, 2026-12-05)
PAGE = 1024  # a horror's page (docs/CREATURE_MODELS.md, Textures: 1024 px from 2026-12-05)
OWN_MATTER = True  # its page's own colour is what the game tones it from (2026-12-24)
SKINS = ['base']  # (no eldritch variant in its row)
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}
DENSITY = {'head': 1.7, 'jaw': 1.5, 'handL': 1.3, 'handR': 1.3, 'f1L': 1.25, 'f1R': 1.25, 'f2L': 1.25, 'f2R': 1.25, 'thL': 1.2, 'thR': 1.2}

J = {  # the kit's joints (the left side's and the middle's), read from Tripo's rig on the body (tripo.Body.frame), centred, metres
    'hips': (0.0, 0.964, -0.026), 'spine': (0.0, 1.067, -0.017), 'chest': (0.0, 1.186, -0.017), 'neck': (0.0, 1.478, -0.01),
    'head': (0.0, 1.582, 0.052), 'crown': (0.0, 1.78, 0.089), 'clav': (0.056, 1.429, -0.031), 'shoulder': (0.177, 1.394, -0.059),
    'elbow': (0.334, 1.151, -0.073), 'wrist': (0.472, 0.977, 0.064), 'knuckle': (0.537, 0.892, 0.098),
    'f1': ((0.533, 0.894, 0.124), (0.5, 0.77, 0.142)), 'f2': ((0.54, 0.89, 0.071), (0.511, 0.775, 0.074)),
    'th': ((0.466, 0.946, 0.101), (0.459, 0.838, 0.162)), 'palm': (-0.783, -0.612, -0.106),
    'thigh': (0.09, 0.914, -0.031), 'knee': (0.108, 0.511, 0.038), 'ankle': (0.09, 0.108, -0.087), 'heel': -0.167,
    'ball': (0.139, 0.024, 0.031), 'toe': (0.139, 0.015, 0.145),
    # by hand (Tripo's rig has none): the hinge before the ears, and the chin under the bared teeth
    'jaw': (0.0, 1.585, 0.07), 'chin': (0.0, 1.5, 0.165),
}

TAILS = [  # the jacket's skirts, hung from the hips to the torn hem (before, about 0.65 m up; behind, 0.62): the thighs push them
    # (biped.Rig), their chains swing them
    ('tailL', (0.14, 0.9, 0.06), (0.17, 0.66, 0.08)),
    ('tailR', (-0.14, 0.9, 0.06), (-0.17, 0.66, 0.08)),
    ('tailB', (0.0, 0.9, -0.16), (0.0, 0.63, -0.18)),
]
PUSHES = {'tailL': ('front', 1.0, 4.0), 'tailR': ('front', 1.0, 4.0), 'tailB': ('back', 0.85, 4.0)}
TOP, DOWN = 0.9, 0.8  # the tails take the skirts from nothing at TOP to all of them at DOWN
LEG = 0.105, 0.135  # from the thigh's line: within the first, trouser; past the second, all skirt


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _tails(names, p, w):
    """The jacket's skirts off the thighs Tripo bound them to (a stride would tear the back of the coat between them) and onto its
    tails: what stands out from each thigh's line past the trouser (`LEG`), or hangs behind and between the legs, below the hips; the
    back to `tailB`, each front quarter to its side's tail."""
    out = []
    for m in (1.0, -1.0):
        hip, kn = np.array([m * J['thigh'][0], J['thigh'][1], J['thigh'][2]]), np.array([m * J['knee'][0], J['knee'][1], J['knee'][2]])
        t = np.clip((p[:, 1] - hip[1]) / (kn[1] - hip[1]), 0.0, 1.0)
        c = hip + (kn - hip) * t[:, None]
        out.append(np.hypot(p[:, 0] - c[:, 0], p[:, 2] - c[:, 2]))
    d = np.minimum(*out)
    legs = w[:, [names.index(n) for n in ('hips', 'thighL', 'thighR', 'shinL', 'shinR')]].sum(1)
    skirt = _smooth(LEG[0], LEG[1], d) * _smooth(TOP, DOWN, p[:, 1]) * (p[:, 1] > 0.55) * np.clip(legs, 0.0, 1.0)
    back = _smooth(-0.04, -0.09, p[:, 2])
    res = w * (1.0 - skirt)[:, None]
    res[:, names.index('tailB')] += skirt * back
    res[:, names.index('tailL')] += skirt * (1.0 - back) * (p[:, 0] >= 0)
    res[:, names.index('tailR')] += skirt * (1.0 - back) * (p[:, 0] < 0)
    return res / res.sum(1, keepdims=True)


def _shares(body):
    """The lower lip, the bared lower teeth and the chin (below the mouth at 1.545 m, down to the chin's foot) go to the jaw, eased at
    their edges."""
    p = body.P
    s = _smooth
    jaw = s(0.12, 0.145, p[:, 2]) * s(1.55, 1.54, p[:, 1]) * s(1.485, 1.5, p[:, 1]) * s(0.055, 0.04, np.abs(p[:, 0]))
    return [('head', 'jaw', jaw), ('neck', 'jaw', jaw)]


_BODY = []


def made():
    """The body as Tripo made it, grown to its crown and centred (read once)."""
    if not _BODY:
        b = tripo.Body(ID, GROWN)
        for a in (b.P, b.head, b.tail):
            a[:, 0] -= DX
        _BODY.append(b)
    return _BODY[0]


class Eidolon(tripo.Fitted):
    """Its skeleton, its skin the body's own (tripo.Fitted), the jaw's share given by hand and the jacket's skirts to its tails."""

    @property
    def body(self):
        return made()

    def shares(self, body):
        return _shares(body)

    def dense(self):
        if getattr(self, '_w', None) is None:
            super().dense()
            self._w = _tails(self.names, self.body.P, self._w)
        return self._w


def _cloth(sk):
    """The skirts, each kin to both thighs (they hang about them: a stride pushes them, it does not pierce them)."""
    for name, head, tail in TAILS:
        sk.bone(name, 'hips', head, tail, kin=('thighL', 'thighR'))


def skeleton():
    sk = biped.skeleton(J, extra=_cloth)
    sk.__class__ = Eidolon
    return sk


def body():
    """The mesh build.py collapses: the download's, its texture seams welded (tripo.py)."""
    return made().welded()


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as its parts' capsules); the skirts' tails have
    none (its rags are never struck apart), and the forearms stop short of the wrists, which are the hands'."""
    c = tripo.clay(skeleton(), made(), skip=('tailL', 'tailR', 'tailB'))
    for p in c.prims:
        if p.bone in ('foreL', 'foreR'):
            p.b = p.b - (p.b - p.a) / np.linalg.norm(p.b - p.a) * 0.025
    return c


def spare(sk, points, owner):
    """What the collapse keeps more of (mesh_ops.decimate): the leering face and its sockets, and the long hooked fingers."""
    names = np.array(sk.names)[owner]
    face = np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.1) & (points[:, 1] > 1.49) & (points[:, 1] < 1.72) & (np.abs(points[:, 0]) < 0.075)
    return 0.2 * (face | np.isin(names, ['f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR']))


def mx(p):
    return (-p[0], p[1], p[2])


_EYE = (0.0345, 1.651, 0.143)  # Tripo's eye bones (their mean, centred)
_PALM = np.array(J['wrist']) + (np.array(J['knuckle']) - np.array(J['wrist'])) * 0.5 + np.array(anatomy.frame_of(J, 'L')[2]) * 0.02
_TIP = np.array(J['f1'][1])  # the first finger's tip: where a raking paw's claws are
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _EYE),
    'eyeR': ('head', mx(_EYE)),
    'muzzle': ('head', (0.0, 1.6, 0.184)),  # the face's foremost point, the rotted nose
    'mouth': ('jaw', (0.0, 1.535, 0.17)),
    'brow': ('head', (0.0, 1.69, 0.17)),
    'palmL': ('handL', tuple(_PALM)),
    'palmR': ('handR', mx(_PALM)),
    'clawL': ('f1L', tuple(_TIP)),
    'clawR': ('f1R', mx(_TIP)),
    'heelL': ('footL', (J['ankle'][0], 0.0, J['heel'])),
    'heelR': ('footR', mx((J['ankle'][0], 0.0, J['heel']))),
    'ballL': ('footL', (J['ball'][0], 0.0, J['ball'][2])),
    'ballR': ('footR', mx((J['ball'][0], 0.0, J['ball'][2]))),
    'footL': ('footL', (J['ankle'][0] + 0.004, 0.0, 0.0)),
    'footR': ('footR', mx((J['ankle'][0] + 0.004, 0.0, 0.0))),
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
CLOTH = ('jacket',)  # what a limb may press up to CLOTH_DEPTH (selfhit.py): the jacket's skirts, pushed by the striding legs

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


HANG = {'L': (0.135, -0.5, 0.08), 'R': (-0.145, -0.505, 0.09)}  # each wrist from its shoulder: the arms hang a little before it and
# out from its trousers (Tripo's are baggier than the clay body's: 3.5 cm further out, the right 4.5; 1 cm further ahead)


def base(sk, mod=None, hang=True):
    """The carried pose: stooped a little, the feet apart, the arms hanging, the fingers hooked."""
    from keykit import Channels
    b = rig(sk).rest()
    b['elbowL'], b['elbowR'] = (0.8, 0.0, -0.6), (-0.8, 0.0, -0.6)
    b['wristL'], b['wristR'] = (6.0, 0.0, 0.0), (8.0, 0.0, 0.0)
    b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (44.0,), (48.0,), (18.0,), (18.0,)
    az = J['ankle'][2]
    b['footL'], b['footR'] = np.array([0.13, J['ankle'][1], az + 0.01]), np.array([-0.13, J['ankle'][1], az - 0.005])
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


def poses(sk):
    import sys
    return biped.extremes(sys.modules[__name__], sk)


def clips(sk):
    import sys
    import the_outsider_clips
    return the_outsider_clips.clips(sk, sys.modules[__name__])
