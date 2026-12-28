"""
The Martense degenerate ("The Lurking Fear"): its skeleton and what the game reads of its body. The sheet is
docs/creature_models/martense_degenerate.md, its table docs/CREATURE_REVIEWS.md §23 (decided 2026-12-08, Phase 11). The tale's sight of
one, by flashlight: "a filthy whitish gorilla thing with sharp yellow fangs and matted fur. It was the ultimate product of mammalian
degeneration ... One eye was blue, the other brown"; of the horde, "dwarfed, deformed hairy devils or apes"; "only a claw. But what a
claw!"; "It had rested a heavy arm or fore leg on my chest"; "a daemon, rat-like scurrying"; "They were so hideously silent".

Its body was generated with Tripo AI from the sheet's prompt (the sheet has it and the task ids) and rigged by Tripo on its biped rig
(the author's rule for bipeds): tripo_body.py brings the rigged download to build/martense_degenerate/body.npz, and tripo.py reads it.
`J` is Tripo's joints read into the biped kit's frame (tripo.Body.frame), the skin Tripo's weights; the jaw, which Tripo's rig has not,
is added by hand. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import biped
import tripo

ID = 'martense_degenerate'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.445, 0.374  # data/bodies.ts: hunched, scale 1.7
TRIS = (5000, 2500, 1150)  # a jointed standard enemy's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 256
ACROSS_SEAMS = CLOSED = (1, 2)  # the lighter levels collapsed as bare meshes, the matted fur's tufts closed first (mesh_close.py): its
# seams left the collapse nothing below 4,048 triangles (as the cultist's hair)
OWN_MATTER = True  # its page's own colour measured into the meta (build.py): the tale's whitish fur, not the frames' charcoal
SKINS = ['base']
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}
DENSITY = {'head': 1.7, 'jaw': 1.5, 'handL': 1.2, 'handR': 1.2}
WAYS = {'unwrap': 'smart66'}  # Blender's projection at 66 degrees: the charts' unwrap left the matted fur's spikes 0.07 of the page's median
# texels (build.py's `WAYS`, 2026-12-10)

J = {  # its joints at rest, the left side's: Tripo's rig read on the body (tripo.Body.frame), metres
    'hips': (0.0, 0.721, -0.225), 'spine': (0.0, 0.842, -0.184), 'chest': (0.0, 0.936, -0.114), 'neck': (0.0, 1.181, 0.079),
    'head': (0.0, 1.24, 0.213), 'crown': (0.0, 1.445, 0.131), 'clav': (0.047, 1.082, 0.213), 'shoulder': (0.24, 1.146, 0.161),
    'elbow': (0.526, 0.971, -0.003), 'wrist': (0.655, 0.695, 0.105), 'knuckle': (0.685, 0.524, 0.16),
    'f1': ((0.675, 0.528, 0.195), (0.59, 0.359, 0.182)), 'f2': ((0.695, 0.52, 0.124), (0.668, 0.365, 0.1)),
    'th': ((0.621, 0.651, 0.146), (0.543, 0.449, 0.204)), 'palm': (-0.923, -0.253, -0.29),
    'thigh': (0.111, 0.705, -0.225), 'knee': (0.289, 0.457, 0.05), 'ankle': (0.266, 0.118, -0.155), 'heel': -0.232,
    'ball': (0.333, 0.05, -0.029), 'toe': (0.333, 0.03, 0.125),
    # by hand (Tripo's rig has none): the jaw's hinge under the ear, its chin under the fangs (the face sits 1.5 cm to its right)
    'jaw': (-0.015, 1.16, 0.24), 'chin': (-0.015, 1.03, 0.385),
}


def _ramp(lo, hi, v):
    return np.clip((v - lo) / (hi - lo), 0.0, 1.0)


def _shares(body):
    """What Tripo's rig gave the head and the neck and is the jaw's: below the line of the mouth, before the throat."""
    p = body.P
    x, y, z = p[:, 0] + 0.015, p[:, 1], p[:, 2]
    under = 1.10 - (z - 0.2) * 0.43  # the jaw's underside, from the throat to the chin
    jaw = _ramp(0.25, 0.3, z) * _ramp(1.118, 1.1, y) * _ramp(under - 0.03, under - 0.005, y) * _ramp(0.14, 0.1, np.abs(x))
    return [('head', 'jaw', jaw), ('neck', 'jaw', jaw)]

_BODY = []


def made():
    """The body as Tripo made it, at its height (read once)."""
    if not _BODY:
        _BODY.append(tripo.Body(ID, HEIGHT))
    return _BODY[0]


class Burrower(tripo.Fitted):
    """Its skeleton, its skin the body's own (tripo.Fitted), the jaw's share given by hand."""

    @property
    def body(self):
        return made()

    def shares(self, body):
        return _shares(body)


def skeleton():
    sk = biped.skeleton(J)
    sk.__class__ = Burrower
    return sk


def body():
    """The mesh build.py collapses: the download's, its texture seams welded (tripo.py)."""
    return made().welded()


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as its parts' capsules); each forearm's ending
    12 cm short of the wrist, so that a blade at the wrist takes the clawed hand, not the arm (modelGore.ts)."""
    c = tripo.clay(skeleton(), made())
    for p in c.prims:
        if p.bone in ('foreL', 'foreR'):
            d = p.b - p.a
            p.b = p.b - d * (0.12 / np.linalg.norm(d))
    return c


def spare(sk, points, owner):
    """What the collapse keeps more of: the face, its fangs and its two dissimilar eyes, and the talons."""
    names = np.array(sk.names)[owner]
    return 0.2 * ((np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.25)) | np.isin(names, ['f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR']))


def mx(p):
    return (-p[0], p[1], p[2])


_PALM = np.array(J['wrist']) + (np.array(J['knuckle']) - np.array(J['wrist'])) * 0.6 + np.array(J['palm']) * 0.03
_TIP = np.array(J['f1'][1])  # the first talons' tips: "only a claw. But what a claw!"
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', (0.038, 1.230, 0.358)), 'eyeR': ('head', (-0.071, 1.230, 0.357)),  # the front of the two dissimilar eyes, as the generator made them
    'muzzle': ('head', (-0.015, 1.14, 0.4)), 'mouth': ('jaw', (-0.015, 1.088, 0.372)), 'brow': ('head', (-0.02, 1.27, 0.36)),
    'palmL': ('handL', tuple(_PALM)), 'palmR': ('handR', mx(_PALM)),
    'clawL': ('f1L', tuple(_TIP)), 'clawR': ('f1R', mx(_TIP)),
    'heelL': ('footL', (J['ankle'][0], 0.0, J['heel'])), 'heelR': ('footR', mx((J['ankle'][0], 0.0, J['heel']))),
    'ballL': ('footL', (J['ball'][0], 0.0, J['ball'][2])), 'ballR': ('footR', mx((J['ball'][0], 0.0, J['ball'][2]))),
    'footL': ('footL', (J['ball'][0], 0.0, -0.08)), 'footR': ('footR', mx((J['ball'][0], 0.0, -0.08))),
    'chest': ('chest', (-0.01, 0.95, 0.11)), 'belly': ('spine', (-0.01, 0.84, -0.01)),
}

STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'martense_fang': ('mouth', 'muzzle'), 'martense_claw': ('clawR', 'palmR'), 'martense_tear': ('clawL', 'palmL'),
    'martense_tear_2': ('clawR', 'palmR'), 'martense_tear_3': ('mouth', 'muzzle'), 'martense_drop': ('clawL', 'clawR', 'palmL', 'palmR'),
}
LOOSES = {'martense_clod': 'palmR'}  # the clod of its burrow leaves its right paw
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
SEVER = {'head': 'kill', 'armL': 'kill', 'armR': 'kill', 'foreL': 'kill', 'foreR': 'kill', 'handL': 'kill', 'handR': 'kill',
         'thighL': 'kill', 'thighR': 'kill', 'shinL': 'kill', 'shinR': 'kill'}

CHAINS = []  # (nothing of it hangs loose: the matted fur is the body's own)
FOLLOW = [(('chest', 'neck', 'head'), 3, 0.4)]
FOLLOW_SKIP = ('martense_fang', 'martense_tear_3')  # (its mouth is where the game bites, on those frames: check.py)

CARRY = {'hips': (0.0, -0.03, 0.0), 'hips_rot': (2.0, 0.0, 0.0)}  # a little lower over the bowed legs: the body is hunched as it was made
HANG = {'L': (0.13, -0.6, 0.17), 'R': (-0.13, -0.6, 0.17)}  # each wrist from its shoulder: the long heavy arms hanging before the knees
_RIGS = {}


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J)
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


def base(sk, mod=None, hang=True):
    """The carried pose: hunched on its two bowed legs, the knees out, the head thrust forward low between the shoulders, the long arms
    hanging before the knees with the talons half closed."""
    b = rig(sk).rest()
    b['elbowL'], b['elbowR'] = (0.8, 0.0, -0.6), (-0.8, 0.0, -0.6)
    b['wristL'], b['wristR'] = (6.0, 0.0, 0.0), (6.0, 0.0, 0.0)
    b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (18.0,), (22.0,), (8.0,), (8.0,)
    b['footL'], b['footR'] = np.array([0.24, J['ankle'][1], -0.17]), np.array([-0.24, J['ankle'][1], -0.17])
    b['kneeL'], b['kneeR'] = (0.6, 0.0, 1.0), (-0.6, 0.0, 1.0)
    b['footL_rot'], b['footR_rot'] = (0.0, -10.0, 0.0), (0.0, 10.0, 0.0)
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
    import martense_degenerate_clips
    return martense_degenerate_clips.clips(sk, sys.modules[__name__])
