"""
The Beast in the Cave ("The Beast in the Cave"): its skeleton and what the game reads of its body. The sheet is
docs/creature_models/beast_in_the_cave.md, its table docs/CREATURE_REVIEWS.md (Phase 15). The tale's lost man of Mammoth Cave: "the
hands or feet were not prehensile"; it went "sometimes all four, and on other occasions but two"; snow-white, "the hair was
snow-white", long over the shoulders, the eyes "jet black, deep sunken". So one crouching pale man, long white hair, a plain wrap at
the hips, the hands always open.

Its body was generated with Tripo AI from the sheet's prompt (the sheet has it and the task ids) and rigged by Tripo on its biped rig
(the author's rule for bipeds): tripo_body.py brings the rigged download to build/beast_in_the_cave/body.npz, and tripo.py reads it,
moved 19 mm to its right so that it stands on its middle. `J` is Tripo's joints read into the biped kit's frame (tripo.Body.frame);
the jaw, which Tripo's rig has not, is added by hand. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import biped
import tripo

ID = 'beast_in_the_cave'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.70, 0.44  # data/bodies.ts (the sheet's H / R)
TRIS = (5000, 2500, 1150)  # a jointed standard enemy's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 256
OWN_MATTER = True  # its page's own colour measured into the meta (build.py): the white of its skin and hair, not the frames'
SKINS = ['base']
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}
DENSITY = {'head': 1.4, 'jaw': 1.3, 'handL': 1.2, 'handR': 1.2}
DX = 0.019  # the download stands this far to its left of its middle

J = {  # its joints at rest, the left side's: Tripo's rig read on the body (tripo.Body.frame), metres
    'hips': (0.0, 0.973, -0.19), 'spine': (0.0, 1.072, -0.169), 'chest': (0.0, 1.185, -0.129), 'neck': (0.0, 1.431, 0.083),
    'head': (0.0, 1.491, 0.183), 'crown': (0.0, 1.7, 0.226), 'clav': (0.037, 1.371, 0.056), 'shoulder': (0.203, 1.378, 0.01),
    'elbow': (0.322, 1.126, -0.12), 'wrist': (0.378, 0.914, -0.04), 'knuckle': (0.4, 0.762, -0.009),
    'f1': ((0.387, 0.761, 0.019), (0.347, 0.65, -0.025)), 'f2': ((0.413, 0.764, -0.036), (0.371, 0.678, -0.081)),
    'th': ((0.355, 0.852, -0.009), (0.313, 0.734, 0.033)), 'palm': (-0.887, -0.201, -0.416),
    'thigh': (0.103, 0.946, -0.196), 'knee': (0.129, 0.564, 0.023), 'ankle': (0.11, 0.149, -0.179), 'heel': -0.324,
    'ball': (0.129, 0.043, -0.056), 'toe': (0.129, 0.026, 0.09),
    # by hand (Tripo's rig has none): the jaw's hinge under the ear, its chin under the mouth
    'jaw': (0.0, 1.45, 0.2), 'chin': (0.0, 1.38, 0.31),
}


def _ramp(lo, hi, v):
    return np.clip((v - lo) / (hi - lo), 0.0, 1.0)


def _shares(body):
    """What Tripo's rig gave the head and the neck and is the jaw's: below the line of the mouth, before the throat."""
    p = body.P
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    jaw = _ramp(0.22, 0.27, z) * _ramp(1.43, 1.41, y) * _ramp(1.34, 1.36, y) * _ramp(0.1, 0.07, np.abs(x))
    return [('head', 'jaw', jaw), ('neck', 'jaw', jaw)]


_BODY = []


def made():
    """The body as Tripo made it, at its height, stood on its middle (read once)."""
    if not _BODY:
        b = tripo.Body(ID, HEIGHT)
        b.P[:, 0] -= DX
        b.head[:, 0] -= DX
        b.tail[:, 0] -= DX
        _BODY.append(b)
    return _BODY[0]


class Lost(tripo.Fitted):
    """Its skeleton, its skin the body's own (tripo.Fitted), the jaw's share given by hand."""

    @property
    def body(self):
        return made()

    def shares(self, body):
        return _shares(body)


def skeleton():
    sk = biped.skeleton(J)
    sk.__class__ = Lost
    return sk


def body():
    """The mesh build.py collapses: the download's, its texture seams welded (tripo.py)."""
    return made().welded()


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as its parts' capsules); each forearm's ending
    10 cm short of the wrist, so that a blade at the wrist takes the hand, not the arm (modelGore.ts)."""
    c = tripo.clay(skeleton(), made())
    for p in c.prims:
        if p.bone in ('foreL', 'foreR'):
            d = p.b - p.a
            p.b = p.b - d * (0.1 / np.linalg.norm(d))
    return c


def spare(sk, points, owner):
    """What the collapse keeps more of: the face and the open fingers."""
    names = np.array(sk.names)[owner]
    return 0.2 * ((np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.25)) | np.isin(names, ['f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR']))


def mx(p):
    return (-p[0], p[1], p[2])


_PALM = np.array(J['wrist']) + (np.array(J['knuckle']) - np.array(J['wrist'])) * 0.6 + np.array(J['palm']) * 0.03
_TIP = np.array(J['f1'][1])
_FORE = np.array(J['elbow']) + (np.array(J['wrist']) - np.array(J['elbow'])) * 0.5
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', (0.047, 1.524, 0.309)), 'eyeR': ('head', (-0.047, 1.524, 0.309)),  # Tripo's eye bones
    'mouth': ('jaw', (0.0, 1.405, 0.33)), 'brow': ('head', (0.0, 1.57, 0.35)),
    'palmL': ('handL', tuple(_PALM)), 'palmR': ('handR', mx(_PALM)),
    'tipL': ('f1L', tuple(_TIP)), 'tipR': ('f1R', mx(_TIP)),
    'foreL': ('foreL', tuple(_FORE)), 'foreR': ('foreR', mx(_FORE)),
    'elbowL': ('armL', J['elbow']), 'elbowR': ('armR', mx(J['elbow'])),  # the crook of the arm: what pins (cave_pin)
    'shoulderL': ('armL', J['shoulder']), 'shoulderR': ('armR', mx(J['shoulder'])),  # the shoulder dropped through (cave_stumble_3)
    'heelL': ('footL', (J['ankle'][0], 0.0, J['heel'])), 'heelR': ('footR', mx((J['ankle'][0], 0.0, J['heel']))),
    'ballL': ('footL', (J['ball'][0], 0.0, J['ball'][2])), 'ballR': ('footR', mx((J['ball'][0], 0.0, J['ball'][2]))),
    'footL': ('footL', (J['ball'][0], 0.0, -0.2)), 'footR': ('footR', mx((J['ball'][0], 0.0, -0.2))),
    'chest': ('chest', (0.0, 1.25, 0.1)), 'belly': ('spine', (0.0, 1.05, -0.04)),
}

STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'cave_chop': ('mouth', 'brow'), 'cave_pin': ('elbowL', 'foreL'), 'cave_stumble': ('palmR', 'tipR'),
    'cave_stumble_2': ('foreL', 'palmL'), 'cave_stumble_3': ('shoulderR', 'elbowR'),
}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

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
}
SEVER = {'head': 'kill', 'armL': 'kill', 'armR': 'kill', 'handL': 'kill', 'handR': 'kill', 'thighL': 'kill', 'thighR': 'kill'}  # the sheet: neck, arms and thighs; a hand at the wrist

CHAINS = []  # (the hair is the body's own, carried by the head and the chest)
FOLLOW = [(('chest', 'neck', 'head'), 3, 0.3)]

CARRY = {'hips': (0.0, -0.11, 0.03), 'hips_rot': (14.0, 0.0, 0.0), 'spine': (4.0, 0.0, 0.0), 'neck': (-10.0, 0.0, 0.0), 'head': (-8.0, 0.0, 6.0)}  # crouched lower than it was
# made, the knees bent (the crown under 1.70 m); the head lifted and tilted: it listens
HANG = {'L': (0.1, -0.48, 0.16), 'R': (-0.1, -0.48, 0.16)}  # each wrist from its shoulder: the long arms down before the knees
_RIGS = {}


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J)
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


def base(sk, mod=None, hang=True):
    """The carried pose: crouched on bent knees, the trunk forward, the head lifted and tilted to listen, the long arms down before the
    knees, the hands open and flat (they cannot grasp); the mouth closed."""
    b = rig(sk).rest()
    b['elbowL'], b['elbowR'] = (0.9, 0.0, -0.4), (-0.9, 0.0, -0.4)
    b['wristL'], b['wristR'] = (0.0, 0.0, 0.0), (0.0, 0.0, 0.0)
    b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (6.0,), (6.0,), (0.0,), (0.0,)
    b['footL'], b['footR'] = np.array([0.15, J['ankle'][1], -0.2]), np.array([-0.15, J['ankle'][1], -0.2])
    b['kneeL'], b['kneeR'] = (0.25, 0.0, 1.0), (-0.25, 0.0, 1.0)
    b['footL_rot'], b['footR_rot'] = (0.0, -8.0, 0.0), (0.0, 8.0, 0.0)
    from keykit import Channels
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
    import beast_in_the_cave_clips
    return beast_in_the_cave_clips.clips(sk, sys.modules[__name__])
