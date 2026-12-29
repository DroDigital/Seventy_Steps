"""
A man of Innsmouth with "the Innsmouth look" ("The Shadow over Innsmouth"): its skeleton and what the game reads of its body. The sheet
is docs/creature_models/innsmouth_hybrid.md, its table docs/CREATURE_REVIEWS.md (decided 2026-12-07, Phase 9). The tale's face is Joe
Sargent's: "a narrow head, bulging, watery-blue eyes that seemed never to wink, a flat nose, a receding forehead and chin, and singularly
undeveloped ears", "his long thick lip and coarse-pored, greyish cheeks", the neck's sides "shrivelled or creased", "his hands were large
and heavily veined"; in "shabby blue civilian clothes" and "a frayed golf cap"; and the people's gait, "shambling".

Its body was generated with Tripo AI from the sheet's prompt (the sheet has it and the task ids): tripo_body.py brings the rigged
download to build/innsmouth_hybrid/body.npz, and tripo.py reads it. The skeleton is fitted to the body (docs/DECISIONS.md 2026-12-06),
the jaw added by hand. One change by hand to the body: Tripo made its ears large, where the tale's are "singularly undeveloped"; they are
drawn in to the head (`_ears`). The lantern in its left hand is made by hand (innsmouth_hybrid_lantern.py). Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import biped
import innsmouth_hybrid_lantern as lantern
import tripo

ID = 'innsmouth_hybrid'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.89, 0.378  # data/bodies.ts: humanoid, scale 2.1: "not much under six feet tall"
TRIS = (5000, 2500, 1150)  # a jointed standard enemy's budget (docs/CREATURE_MODELS.md, Triangles)
EXTRA_TRIS = 170  # the lantern and its bail (innsmouth_hybrid_lantern.py)
PAGE = 256
OWN_MATTER = True  # its page's own colour measured into the meta (build.py), as the other Tripo bodies'
SKINS = ['base', 'eldritch']  # its eldritch skin the far stage the tale names, "all aout o' shape" (innsmouth_hybrid_paint.py)
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}
DENSITY = {'head': 1.8, 'jaw': 1.6, 'handL': 1.3, 'handR': 1.3, 'f1L': 1.2, 'f1R': 1.2, 'f2L': 1.2, 'f2R': 1.2, 'thL': 1.2, 'thR': 1.2}

J = {  # the kit's joints (the left side's and the middle's), read from Tripo's rig on the body (tripo.Body.frame), metres
    'hips': (0.0, 0.964, -0.077), 'spine': (0.0, 1.082, -0.063), 'chest': (0.0, 1.185, -0.055), 'neck': (0.0, 1.48, -0.063),
    'head': (0.0, 1.591, -0.011), 'crown': (0.0, 1.89, 0.008), 'clav': (0.044, 1.399, -0.078), 'shoulder': (0.185, 1.384, -0.114),
    'elbow': (0.406, 1.178, -0.137), 'wrist': (0.613, 0.991, -0.03), 'knuckle': (0.715, 0.864, -0.001),
    'f1': ((0.738, 0.887, 0.021), (0.777, 0.737, 0.098)), 'f2': ((0.693, 0.842, -0.024), (0.696, 0.719, 0.045)),
    'th': ((0.633, 0.984, 0.015), (0.749, 0.924, 0.163)), 'palm': (-0.557, -0.255, 0.79),
    'thigh': (0.089, 0.919, -0.085), 'knee': (0.185, 0.528, -0.004), 'ankle': (0.236, 0.137, -0.078), 'heel': -0.186,
    'ball': (0.321, 0.033, 0.048), 'toe': (0.321, 0.02, 0.177),
    # by hand (Tripo's rig has no jaw): the hinge before the ears, the chin under the "long thick lip"
    'jaw': (0.0, 1.6, 0.04), 'chin': (0.0, 1.48, 0.13),
}


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _ears(p):
    """`p` with the ears drawn in to the head and made smaller: "singularly undeveloped ears" (Tripo's stood out wide)."""
    p = np.array(p, float)
    w = _smooth(0.115, 0.13, np.abs(p[:, 0])) * _smooth(1.58, 1.6, p[:, 1]) * _smooth(1.72, 1.705, p[:, 1]) * _smooth(-0.11, -0.09, p[:, 2]) * _smooth(0.09, 0.07, p[:, 2])
    out = np.abs(p[:, 0]) - 0.118
    p[:, 0] = np.sign(p[:, 0]) * (0.118 + out * (1.0 - 0.6 * w))
    p[:, 1] = 1.655 + (p[:, 1] - 1.655) * (1.0 - 0.3 * w)
    p[:, 2] = -0.015 + (p[:, 2] + 0.015) * (1.0 - 0.3 * w)
    return p


def _shares(body):
    """The lower lip and the chin under the mouth go to the jaw."""
    p = body.P
    s = _smooth
    jaw = s(0.05, 0.08, p[:, 2]) * s(1.552, 1.538, p[:, 1]) * s(1.43, 1.45, p[:, 1]) * s(0.075, 0.055, np.abs(p[:, 0]))
    return [('head', 'jaw', jaw), ('neck', 'jaw', jaw)]


_BODY = []


def made():
    """The body as Tripo made it, at its height, the ears drawn in (read once)."""
    if not _BODY:
        b = tripo.Body(ID, HEIGHT)
        b.P = _ears(b.P)
        _BODY.append(b)
    return _BODY[0]


class Shambler(tripo.Fitted):
    """Its skeleton, its skin the body's own (tripo.Fitted), the jaw's share given by hand."""

    @property
    def body(self):
        return made()

    def shares(self, body):
        return _shares(body)


def _own(sk):
    import innsmouth_hybrid_lantern as lantern
    sk.bone('lantern', 'handL', *lantern.BONE)


def skeleton():
    sk = biped.skeleton(J, extra=_own)
    sk.__class__ = Shambler
    return sk


def body():
    """The mesh build.py collapses: the download's, its texture seams welded (tripo.py), the ears drawn in."""
    return made().welded()


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as its parts' capsules); each forearm's ending
    3 cm short of the wrist, so that a blade at the wrist takes the paw, not the arm (modelGore.ts)."""
    c = tripo.clay(skeleton(), made(), skip=('lantern',))
    for p in c.prims:
        if p.bone in ('foreL', 'foreR'):
            d = p.b - p.a
            p.b = p.b - d * (0.03 / np.linalg.norm(d))
    return c


def extras(sk, body_p, body_t):
    import innsmouth_hybrid_lantern as lantern
    return lantern.made()


def spare(sk, points, owner):
    """What the collapse keeps more of: the face (the bulging eyes, the flat nose, the long lip), and the large hands."""
    names = np.array(sk.names)[owner]
    face = np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.05) & (points[:, 1] > 1.45) & (points[:, 1] < 1.71)
    return 0.2 * (face | np.isin(names, ['f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR']))


def mx(p):
    return (-p[0], p[1], p[2])


def _on(a, b, t):
    a, b = np.asarray(a, float), np.asarray(b, float)
    return a + (b - a) * t


_EYE = (0.04, 1.686, 0.124)  # the bulging, unwinking eyes' fronts
_PALM = tuple(_on(J['wrist'], J['knuckle'], 0.5) + np.array(J['palm']) * 0.03)
_KNUCKLE = tuple(np.array(J['knuckle']) - np.array(J['palm']) * 0.02 + (np.array(J['knuckle']) - np.array(J['wrist'])) * 0.25)  # the curled fist's face
_HEEL, _BALL = (J['ankle'][0], 0.0, J['heel']), (J['ball'][0], 0.0, J['ball'][2])
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _EYE), 'eyeR': ('head', mx(_EYE)),
    'muzzle': ('head', (0.0, 1.58, 0.166)),  # the flat nose
    'mouth': ('jaw', (0.0, 1.54, 0.14)),
    'brow': ('head', (0.0, 1.72, 0.12)),
    'crown': ('head', J['crown']),
    'belly': ('spine', (0.0, 1.06, 0.1)),
    'shoulderL': ('clavL', (0.2, 1.36, 0.0)),  # the battering's: its whole weight at the left shoulder
    'palmL': ('handL', _PALM), 'palmR': ('handR', mx(_PALM)),
    'knuckleL': ('handL', _KNUCKLE), 'knuckleR': ('handR', mx(_KNUCKLE)),
    'heelL': ('footL', _HEEL), 'heelR': ('footR', mx(_HEEL)),
    'ballL': ('footL', _BALL), 'ballR': ('footR', mx(_BALL)),
    'footL': ('footL', (J['ankle'][0], 0.0, 0.0)), 'footR': ('footR', mx((J['ankle'][0], 0.0, 0.0))),
}

STRIKES = {  # what delivers each blow (check.py)
    'hybrid_cuff': ('knuckleR', 'palmR'),
    'hybrid_seize': ('palmL', 'palmR'),
    'hybrid_knock': ('knuckleR',), 'hybrid_knock_2': ('knuckleR',),
    'hybrid_batter': ('shoulderL', 'belly'),
}
LOOSES = {'hybrid_lantern': 'palmL'}  # the lantern leaves the left hand where the simulation looses its bolt, on that frame


def _bare(p, n, bones, w):
    """The morph that takes the golf cap from his head (2026-12-29; innsmouth_hybrid_care.py `hybrid_hat`): its crown and its peak drawn in on the skull under them. The cap
    that lies on the planks then is a thing of its own (render/careActs/hats.ts)."""
    head = ((bones == 'head') * w).sum(1) > 0.5
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    middle, half = np.array([0.0, 1.702, -0.022]), np.array([0.116, 0.112, 0.128])
    far = np.linalg.norm((p - middle) / half, axis=1) > 1.22  # (the corners of the peak, at his temples)
    cap = head & ((y > 1.722) | ((z > 0.128) & (y > 1.692)) | ((z > 0.07) & (y > 1.69) & far))
    q = np.stack([x, np.maximum(y, 1.722), np.where(z > 0.1, 0.1 + (z - 0.1) * 0.2, z)], 1) - middle  # (the peak goes to the brow under it, and not to the crown)
    on = middle + q / np.maximum(np.linalg.norm(q / half, axis=1, keepdims=True), 1e-6)
    d = np.zeros_like(p)
    d[cap] = on[cap] - p[cap]
    return d


MORPHS = {'stowed': lantern.stowed, 'bare': _bare}  # the lantern put away once thrown: from the frame it leaves, to the end of the throw's clip; the cap off
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger', 'evade': 'run'}

PARTS = {
    'hips': ['hips'],
    'chest': ['spine', 'chest', 'clavL', 'clavR'],
    'head': ['neck', 'head'],
    'jaw': ['jaw'],
    'armL': ['armL'], 'armR': ['armR'],
    'foreL': ['foreL'], 'foreR': ['foreR'],
    'handL': ['handL', 'thL', 'f1L', 'f2L'], 'handR': ['handR', 'thR', 'f1R', 'f2R'],
    'thighL': ['thighL'], 'thighR': ['thighR'],
    'shinL': ['shinL'], 'shinR': ['shinR'],
    'footL': ['footL', 'toeL'], 'footR': ['footR', 'toeR'],
    'lantern': ['lantern'],
}
CLOTH = ('lantern',)  # what a limb may press up to CLOTH_DEPTH (selfhit.py): the lantern swinging against the coat
SEVER = {'chest': 'kill', 'head': 'kill', 'armL': 'kill', 'armR': 'kill', 'foreL': 'kill', 'foreR': 'kill', 'handL': 'kill', 'handR': 'kill',
         'thighL': 'kill', 'thighR': 'kill', 'shinL': 'kill', 'shinR': 'kill', 'footL': 'kill', 'footR': 'kill'}

CHAINS = [  # what never rests: the long thick lip, working; the lantern swinging on its bail
    {'bones': ['jaw'], 'stiff': 60.0, 'damp': 5.0, 'weight': 0.4, 'sway': [1.6, 0.9]},
    {'bones': ['lantern'], 'stiff': 22.0, 'damp': 3.0, 'weight': 0.7, 'sway': [1.2, 0.5]},
]
FOLLOW = [(('chest', 'neck', 'head'), 3, 0.5)]

CARRY = {'hips': (0.0, -0.04, 0.0), 'hips_rot': (6.0, 0.0, 0.0), 'spine': (6.0, 0.0, 0.0), 'chest': (8.0, 0.0, 0.0), 'neck': (6.0, 0.0, 0.0),
         'head': (-12.0, 0.0, 0.0)}  # "a certain stoop": the back bowed, the narrow head thrust forward on its creased neck, the eyes up

_RIGS = {}


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J, free=('lantern',))
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


HANG = {'L': (0.2, -0.48, 0.16), 'R': (-0.13, -0.5, 0.14)}  # each wrist from its shoulder: the long arms hanging a little before it, the large hands loose, the lantern held out from the leg


def base(sk, mod=None, hang=True):
    """The carried pose: stooped, the knees a little bent, the large hands hanging before the thighs, the right one's short fingers curled
    into the palm ("a tendency to curl closely into the huge palm"), the left's about the lantern's bail; the feet apart and turned out."""
    from keykit import Channels
    b = rig(sk).rest()
    b['elbowL'], b['elbowR'] = (0.7, 0.0, -0.7), (-0.7, 0.0, -0.7)
    b['wristL'], b['wristR'] = (-8.0, 0.0, 6.0), (-8.0, 0.0, -6.0)
    b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (36.0,), (70.0,), (14.0,), (30.0,)
    b['footL'], b['footR'] = np.array([0.15, J['ankle'][1], -0.078]), np.array([-0.15, J['ankle'][1], -0.078])
    b['kneeL'], b['kneeR'] = (0.3, 0.0, 1.0), (-0.3, 0.0, 1.0)
    b['footL_rot'], b['footR_rot'] = (0.0, -10.0, 0.0), (0.0, 10.0, 0.0)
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
    import innsmouth_hybrid_clips
    return innsmouth_hybrid_clips.clips(sk, sys.modules[__name__])
