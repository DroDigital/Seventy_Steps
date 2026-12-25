"""
The Y'm-bhi ("The Mound"): its skeleton and what the game reads of its body. The sheet is docs/creature_models/ym_bhi.md, its table
docs/CREATURE_REVIEWS.md (Phase 15). The tale's dead workers of K'n-yan, "mechanically reanimated for industrial purposes by means of
atomic energy and thought-power"; "some were wholly headless", and the sentry "with the curious mutilations". So one stooped labourer,
bald and bowed, grey-pink, a dark rag at the waist, an old graft seam round its left forearm; no fittings.

Its body was generated with Tripo AI from the sheet's prompt (the sheet has it and the task ids) and rigged by Tripo on its biped rig
(the author's rule for bipeds): tripo_body.py brings the rigged download to build/ym_bhi/body.npz, and tripo.py reads it. `J` is
Tripo's joints read into the biped kit's frame (tripo.Body.frame), the skin Tripo's weights (the rag's with its thighs); the jaw, which
Tripo's rig has not, is added by hand. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import biped
import tripo

ID = 'ym_bhi'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.785, 0.378  # data/bodies.ts
TRIS = (5000, 2500, 1150)  # a jointed standard enemy's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 256
OWN_MATTER = True  # its page's own colour measured into the meta (build.py): the grey-pink of the dead, not the frames'
SKINS = ['base']
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}
DENSITY = {'head': 1.6, 'jaw': 1.4, 'handL': 1.3, 'handR': 1.3, 'foreL': 1.2}  # (the left forearm: its graft's seam)

J = {  # its joints at rest, the left side's: Tripo's rig read on the body (tripo.Body.frame), metres
    'hips': (0.0, 0.912, -0.189), 'spine': (0.0, 1.042, -0.248), 'chest': (0.0, 1.147, -0.206), 'neck': (0.0, 1.51, 0.101),
    'head': (0.0, 1.517, 0.227), 'crown': (0.0, 1.785, 0.297), 'clav': (0.094, 1.433, 0.035), 'shoulder': (0.258, 1.464, -0.003),
    'elbow': (0.544, 1.178, -0.136), 'wrist': (0.67, 0.949, 0.066), 'knuckle': (0.761, 0.762, 0.158),
    'f1': ((0.746, 0.761, 0.2), (0.727, 0.576, 0.192)), 'f2': ((0.776, 0.764, 0.116), (0.796, 0.594, 0.095)),
    'th': ((0.651, 0.868, 0.132), (0.623, 0.687, 0.191)), 'palm': (-0.742, -0.547, -0.387),
    'thigh': (0.129, 0.882, -0.181), 'knee': (0.167, 0.53, -0.017), 'ankle': (0.146, 0.164, -0.363), 'heel': -0.441,
    'ball': (0.216, 0.038, -0.192), 'toe': (0.216, 0.023, -0.076),
    # by hand (Tripo's rig has none): the jaw's hinge under the ear, its chin under the slack mouth
    'jaw': (0.0, 1.5, 0.28), 'chin': (0.0, 1.4, 0.41),
}


def _ramp(lo, hi, v):
    return np.clip((v - lo) / (hi - lo), 0.0, 1.0)


def _shares(body):
    """What Tripo's rig gave the head and the neck and is the jaw's: below the line of the mouth, before the throat."""
    p = body.P
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    jaw = _ramp(0.29, 0.34, z) * _ramp(1.475, 1.455, y) * _ramp(1.36, 1.38, y) * _ramp(0.12, 0.08, np.abs(x))
    return [('head', 'jaw', jaw), ('neck', 'jaw', jaw)]


_BODY = []


def made():
    """The body as Tripo made it, at its height (read once)."""
    if not _BODY:
        _BODY.append(tripo.Body(ID, HEIGHT))
    return _BODY[0]


class Worker(tripo.Fitted):
    """Its skeleton, its skin the body's own (tripo.Fitted), the jaw's share given by hand."""

    @property
    def body(self):
        return made()

    def shares(self, body):
        return _shares(body)


def skeleton():
    sk = biped.skeleton(J)
    sk.__class__ = Worker
    return sk


def body():
    """The mesh build.py collapses: the download's, its texture seams welded (tripo.py)."""
    return made().welded()


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as its parts' capsules); each forearm's ending
    10 cm short of the wrist, so that a blade at the wrist takes the long hand, not the arm (modelGore.ts)."""
    c = tripo.clay(skeleton(), made())
    for p in c.prims:
        if p.bone in ('foreL', 'foreR'):
            d = p.b - p.a
            p.b = p.b - d * (0.1 / np.linalg.norm(d))
    return c


def spare(sk, points, owner):
    """What the collapse keeps more of: the face and the long fingers."""
    names = np.array(sk.names)[owner]
    return 0.2 * ((np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.3)) | np.isin(names, ['f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR']))


def mx(p):
    return (-p[0], p[1], p[2])


_PALM = np.array(J['wrist']) + (np.array(J['knuckle']) - np.array(J['wrist'])) * 0.6 + np.array(J['palm']) * 0.03
_TIP = np.array(J['f1'][1])
_FORE = np.array(J['elbow']) + (np.array(J['wrist']) - np.array(J['elbow'])) * 0.6
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', (0.059, 1.586, 0.373)), 'eyeR': ('head', (-0.059, 1.586, 0.373)),  # Tripo's eye bones
    'mouth': ('jaw', (0.0, 1.45, 0.43)), 'brow': ('head', (0.0, 1.63, 0.43)),
    'palmL': ('handL', tuple(_PALM)), 'palmR': ('handR', mx(_PALM)),
    'tipL': ('f1L', tuple(_TIP)), 'tipR': ('f1R', mx(_TIP)),
    'foreL': ('foreL', tuple(_FORE)), 'foreR': ('foreR', mx(_FORE)),  # the left one's graft: what bars the path (bhi_check)
    'heelL': ('footL', (J['ankle'][0], 0.0, J['heel'])), 'heelR': ('footR', mx((J['ankle'][0], 0.0, J['heel']))),
    'ballL': ('footL', (J['ball'][0], 0.0, J['ball'][2])), 'ballR': ('footR', mx((J['ball'][0], 0.0, J['ball'][2]))),
    'footL': ('footL', (J['ball'][0], 0.0, -0.3)), 'footR': ('footR', mx((J['ball'][0], 0.0, -0.3))),
    'chest': ('chest', (0.0, 1.25, 0.12)), 'belly': ('spine', (0.0, 1.02, -0.06)),
}

STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'bhi_check': ('foreL', 'palmL'), 'bhi_tamp': ('palmL', 'palmR'), 'bhi_take': ('palmR', 'tipR'), 'bhi_take_2': ('palmL', 'tipL'),
}
LOOSES = {'bhi_cast': 'palmR'}  # the piece of paving leaves its right hand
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
SEVER = {'head': 'kill', 'armL': 'kill', 'armR': 'kill', 'handL': 'kill', 'handR': 'kill', 'thighL': 'kill', 'thighR': 'kill'}  # the sheet: neck, shoulders and thighs; a hand at the wrist

CHAINS = []  # (the rag is the body's own, carried by the thighs: the sheet's "off the knees")
FOLLOW = [(('chest', 'neck', 'head'), 3, 0.3)]

CARRY = {'hips': (0.0, -0.02, 0.0), 'hips_rot': (2.0, 0.0, 0.0)}  # bowed high in the spine as it was made
HANG = {'L': (0.14, -0.66, 0.24), 'R': (-0.14, -0.66, 0.24)}  # each wrist from its shoulder: the long arms hanging before the thighs
_RIGS = {}


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J)
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


def base(sk, mod=None, hang=True):
    """The carried pose: bowed forward high in the spine, the bald head still and down, the long arms hanging before the thighs, the
    elbows off the ribs, the broad hands half open; the jaw slack."""
    b = rig(sk).rest()
    b['elbowL'], b['elbowR'] = (0.9, 0.0, -0.4), (-0.9, 0.0, -0.4)
    b['wristL'], b['wristR'] = (4.0, 0.0, 0.0), (4.0, 0.0, 0.0)
    b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (16.0,), (16.0,), (6.0,), (6.0,)
    b['footL'], b['footR'] = np.array([0.17, J['ankle'][1], -0.3]), np.array([-0.17, J['ankle'][1], -0.3])
    b['kneeL'], b['kneeR'] = (0.2, 0.0, 1.0), (-0.2, 0.0, 1.0)
    b['footL_rot'], b['footR_rot'] = (0.0, -6.0, 0.0), (0.0, 6.0, 0.0)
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
    import ym_bhi_clips
    return ym_bhi_clips.clips(sk, sys.modules[__name__])
