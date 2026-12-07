"""
Father Dagon ("Dagon"): his skeleton and what the game reads of his body. The sheet is docs/creature_models/father_dagon.md, his table
docs/CREATURE_REVIEWS.md §11 (decided 2026-12-06, Phase 8). The vast thing of the tale: "Vast, Polyphemus-like, and loathsome, it darted
like a stupendous monster of nightmares to the monolith, about which it flung its gigantic scaly arms, the while it bowed its hideous head
and gave vent to certain measured sounds"; and the carvings' features: "damnably human in general outline despite webbed hands and feet,
shockingly wide and flabby lips, glassy, bulging eyes".

His body was generated with Tripo AI from those words on the author's account (2026-12-07; the sheet has the prompt and the task ids) and
is not grown from clay: tripo_body.py brings the rigged download to build/father_dagon/body.npz, and tripo.py reads it. The skeleton is
fitted to the body, not the body to a skeleton (the author's rule, docs/DECISIONS.md 2026-12-06): `J` is the biped kit's frame read where
Tripo's rigging put its joints (tripo.Body.frame, written here as numbers so his clips need no download), the skin is Tripo's weights
carried onto the kit's bones, and the jaw, which Tripo's rig has not, is added by hand. He stands as he was made: the trunk thrown forward
over bent legs, the bald head low before the shoulders, the scaled arms hanging to below his knees. His left is +x, he faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import biped
import tripo

ID = 'father_dagon'
PLAN = 'jointed'
HEIGHT, RADIUS = 11.0, 3.3  # data/bodies.ts: his assembly's scale, and 0.3 of it
GROWN = 10.97  # the body's crown, standing as made (the download is grown to it)
S = 6.27  # his clips' unit: a man's metre grown to him (father_dagon_clips.U)
TRIS = (20000, 9000, 4000)  # a colossus may have 30,000 (docs/CREATURE_MODELS.md, Triangles); a horror's 20,000 hold him
PAGE = 1024
OWN_MATTER = True  # its page's own colour measured into the meta: the game tones it to its realm from that, not from its sprite's, and its wounds throw it (build.py)
SKINS = ['base']
VIEW = (2.6 * S, (0.0, 0.85 * S, 0.15 * S))  # check.py's and build.py's pictures
RUN = (2.8, 3.6)  # m/s over which his wade becomes his run: at his own speed (2.6) he wades
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}
DENSITY = {'head': 1.7, 'jaw': 1.6, 'handL': 1.2, 'handR': 1.2}

J = {  # the kit's joints (the left side's and the middle's), read from Tripo's rig on the body (tripo.Body.frame), metres
    'hips': (0.0, 5.142, -0.787), 'spine': (0.0, 5.961, -0.521), 'chest': (0.0, 6.959, -0.249), 'neck': (0.0, 9.679, 1.655),
    'head': (0.0, 9.951, 2.471), 'crown': (0.0, 10.97, 2.232), 'clav': (0.363, 8.908, 1.632), 'shoulder': (2.176, 9.044, 0.748),
    'elbow': (3.945, 7.185, 0.204), 'wrist': (4.714, 4.789, 0.575), 'knuckle': (5.13, 3.144, 1.287),
    'f1': ((4.887, 3.236, 1.661), (3.904, 1.003, 1.254)), 'f2': ((5.373, 3.051, 0.912), (4.694, 1.279, 0.671)),
    'th': ((4.277, 4.536, 0.89), (3.223, 2.563, 1.507)), 'palm': (-0.811, -0.383, -0.443),
    'thigh': (1.27, 4.828, -0.657), 'knee': (1.678, 2.878, 0.068), 'ankle': (1.338, 1.155, -1.927), 'heel': -2.747,
    'ball': (1.746, 0.339, -0.839), 'toe': (1.746, 0.203, 0.427),
    # by hand (Tripo's rig has no jaw): the hinge below the ears, the chin under the hanging lower lip
    'jaw': (0.0, 9.5, 2.05), 'chin': (0.0, 8.72, 2.62),
}


def _jaw_share(body):
    """The lower lip and the chin under the open mouth (y 9.3 down to 8.55, before the throat) go to the jaw, eased at their edges."""
    p = body.P
    s = lambda lo, hi, v: np.clip((v - lo) / (hi - lo), 0.0, 1.0)  # noqa: E731
    share = s(1.95, 2.25, p[:, 2]) * s(9.38, 9.22, p[:, 1]) * s(8.45, 8.6, p[:, 1]) * s(1.05, 0.85, np.abs(p[:, 0] + 0.15))
    return [('head', 'jaw', share), ('neck', 'jaw', share), ('chest', 'jaw', share * 0.6)]


_BODY = []


def made():
    """The body as Tripo made it, grown to his crown (built once)."""
    if not _BODY:
        _BODY.append(tripo.Body(ID, GROWN))
    return _BODY[0]


class Vast(tripo.Fitted):
    """His skeleton, its skin the body's own (tripo.Fitted), the jaw's share given by hand."""

    @property
    def body(self):
        return made()

    def shares(self, body):
        return _jaw_share(body)


def skeleton():
    sk = biped.skeleton(J)
    sk.__class__ = Vast
    return sk


def body():
    """The mesh build.py collapses: the download's, its texture seams welded (tripo.py)."""
    return made().welded()


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as his parts' capsules)."""
    return tripo.clay(skeleton(), made())


def spare(sk, points, owner):
    """What the collapse keeps more of: the face, and the webbed hands' fingers."""
    names = np.array(sk.names)[owner]
    return 0.2 * ((np.isin(names, ['head', 'jaw']) & (points[:, 2] > 1.9)) | np.isin(names, ['f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR']))


def mx(p):
    return (-p[0], p[1], p[2])


def _on(a, b, t):
    a, b = np.asarray(a, float), np.asarray(b, float)
    return tuple(a + (b - a) * t)


_EYE_L, _EYE_R = (0.19, 10.07, 2.58), (-0.5, 10.09, 2.55)  # "glassy, bulging eyes": the balls' fronts (the face is a little to his right)
_PALM = tuple(np.array(_on(J['wrist'], J['knuckle'], 0.55)) + np.array(J['palm']) * 0.25)
_WEB = _on(J['f1'][0], J['f1'][1], 0.55)  # between the long webbed fingers: the hand's blade
_HEEL, _BALL = (J['ankle'][0], 0.0, J['heel'] + 0.25), (J['ball'][0], 0.0, J['ball'][2])
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _EYE_L), 'eyeR': ('head', _EYE_R),
    'muzzle': ('head', (-0.15, 9.72, 2.88)),
    'mouth': ('jaw', (-0.15, 9.28, 2.62)),  # between the lips: where the measured sounds leave
    'brow': ('head', (-0.15, 10.3, 2.62)),
    'crown': ('head', J['crown']),
    'chest': ('chest', (0.0, 8.0, 1.5)),  # the breast: the water before it is what the tide is
    'palmL': ('handL', _PALM), 'palmR': ('handR', mx(_PALM)),
    'webL': ('f1L', _WEB), 'webR': ('f1R', mx(_WEB)),
    'heelL': ('footL', _HEEL), 'heelR': ('footR', mx(_HEEL)),
    'ballL': ('footL', _BALL), 'ballR': ('footR', mx(_BALL)),
    'footL': ('footL', (J['ball'][0], 0.0, -0.9)), 'footR': ('footR', mx((J['ball'][0], 0.0, -0.9))),
    'kneeL': ('shinL', _on(J['knee'], (J['knee'][0], J['knee'][1], J['knee'][2] + 0.5), 1.0)),
    'kneeR': ('shinR', mx(_on(J['knee'], (J['knee'][0], J['knee'][1], J['knee'][2] + 0.5), 1.0))),
}

KIND = 'horror'  # (check.py's budget: it has no colossus's row; a horror's holds him)
STRIKES = {  # what delivers each blow (check.py): the arms' hands, the one hand's web, the whole body led by hands, breast and brow
    'dagon_arms': ('palmL', 'palmR', 'webL', 'webR'), 'dagon_monolith': ('palmL', 'palmR'), 'dagon_wake': ('webR', 'palmR'),
    'dagon_wade': ('palmL', 'palmR', 'brow', 'chest'), 'dagon_breach': ('chest', 'palmL', 'palmR'),
}
LOOSES = {}  # he throws nothing: the tide is the water he falls into (its wave is the simulation's)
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

SEVER = {}  # (his death is his own, data/bossDeathsDeep.ts: he bows and goes down whole; no blade parts him)

CHAINS = [  # what never rests: the lower lip and jaw, slack
    {'bones': ['jaw'], 'stiff': 40.0, 'damp': 6.0, 'weight': 0.35, 'sway': [0.8, 0.5]},
]
FOLLOW = [  # follow-through (motion.py): so vast a neck and head come well behind the chest
    (('chest', 'neck', 'head'), 4, 0.5),
]

CARRY = {'hips': (0.0, -0.2, 0.0), 'jaw': (6.0, 0.0, 0.0)}  # how he is carried: as made (already crouched), a little lower, the lip slack

_RIGS = {}


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J)
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


HANG = {'L': (2.45, -4.15, 0.0), 'R': (-2.45, -4.15, 0.0)}  # each wrist from its shoulder: the arms hang wide of him, as made


def base(sk, mod=None, hang=True):
    """The carried pose: as made, crouched and broad, the feet a little turned out, the long arms hanging wide, the claws half open."""
    from keykit import Channels
    b = rig(sk).rest()
    b['elbowL'], b['elbowR'] = (0.9, 0.0, -0.5), (-0.9, 0.0, -0.5)
    b['wristL'], b['wristR'] = (0.0, 0.0, 0.0), (0.0, 0.0, 0.0)
    b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (4.0,), (4.0,), (2.0,), (2.0,)
    b['footL'], b['footR'] = np.array([J['ankle'][0] + 0.1, J['ankle'][1], J['ankle'][2]]), np.array([-J['ankle'][0] - 0.1, J['ankle'][1], J['ankle'][2]])
    b['kneeL'], b['kneeR'] = (0.55, 0.0, 1.0), (-0.55, 0.0, 1.0)
    b['footL_rot'], b['footR_rot'] = (0.0, 8.0, 0.0), (0.0, -8.0, 0.0)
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


def clips(sk):
    import sys
    import father_dagon_clips
    return father_dagon_clips.clips(sk, sys.modules[__name__])
