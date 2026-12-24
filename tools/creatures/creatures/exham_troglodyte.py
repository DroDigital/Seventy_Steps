"""
The Exham troglodyte ("The Rats in the Walls"): its skeleton and what the game reads of its body. The sheet is
docs/creature_models/exham_troglodyte.md. Its body is the tale's: one of "the quadruped things" of the priory's pens, "in every case
definitely human", of a line that had "descended as quadrupeds through the last twenty or more generations": a man's body carried as a
beast's. And the herd's beast, "evidently fattened on the coarse vegetables", one of the "fungous, flabby beasts" Delapore dreamed of:
heavy, its belly hanging, its flesh pale and grown over with what lives in the dark, its "flabby features" slack. The painted frames'
pallor, bald head and large ears fill in what the tale leaves unsaid; their gaunt standing body does not bind it, nor their hide
loincloth, which a beast of the pens is not given (2026-12-04). Nothing explicit is on the bare body.

Remade 2026-12-09: its body was generated with Tripo AI from the sheet's words (the sheet, "Remade with Tripo", has the prompt and task
ids), unrigged; `J` is the biped kit's frame read on that body as made and squared by hand (exham_troglodyte_body.py, which also weights
its skin). It is a man in a bear crawl: the trunk rising from a sunk rump to the heavy shoulders, the arms straight down to the hands flat
on the ground under them, the knees forward under the belly, the shins near level, the heels raised behind (tipped flat as it is
carried, `FLAT`); the head thrust out at the shoulders' height. Its clips are the clay body's (exham_troglodyte_clips.py and the rest),
carried on all fours as before, mended where this lower, longer, heavier body met them (the sheet says where): the hands go flat on their
palms, as Tripo made them. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import biped
import biped_clay as anatomy
import tripo

import exham_troglodyte_body as made_by

ID = 'exham_troglodyte'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.53, 0.396  # data/bodies.ts: hunched, scale 1.8
TRIS = (5000, 2500, 1150)  # a jointed standard enemy's budget, its headroom used (docs/CREATURE_MODELS.md, Triangles, 2026-12-05)
PAGE = 256
OWN_MATTER = True  # its page's own colour is what the game tones it from (2026-12-24)
SKINS = ['base']  # (it has no eldritch variant: no `eldritchVariant` in its row, no frames of one)
SEAMS = {'chest': (0, -1, 0), 'hips': (0, -1, 0), 'armL': (-1, 0, 0), 'armR': (1, 0, 0), 'foreL': (-1, 0, 0), 'foreR': (1, 0, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}  # its tubes opened underneath and on the inner limbs
DENSITY = {'head': 1.6, 'jaw': 1.5, 'handL': 1.2, 'handR': 1.2, 'f1L': 1.15, 'f1R': 1.15, 'f2L': 1.15, 'f2R': 1.15, 'thL': 1.15, 'thR': 1.15}

J = {  # its joints at rest, the left side's and the middle's, read on the body as made and squared (exham_troglodyte_body), metres
    'hips': (0.0, 0.52, -0.27), 'spine': (0.0, 0.6, -0.07), 'chest': (0.0, 0.66, 0.14), 'neck': (0.0, 0.68, 0.43),
    'head': (0.0, 0.64, 0.53), 'crown': (0.0, 0.82, 0.6), 'jaw': (0.0, 0.55, 0.59), 'chin': (0.0, 0.44, 0.645),
    'gape': 0.505,  # the height of its open mouth's line: below it is the jaw's
    'clav': (0.06, 0.72, 0.3), 'shoulder': (0.35, 0.68, 0.26), 'elbow': (0.47, 0.4, 0.23), 'wrist': (0.455, 0.085, 0.295),
    'knuckle': (0.48, 0.035, 0.39), 'palm': (0.0, -1.0, 0.0),  # (the hand flat on the ground, its fingers forward, its thumb turned in)
    'f1': ((0.445, 0.032, 0.395), (0.445, 0.012, 0.515)), 'f2': ((0.535, 0.03, 0.38), (0.54, 0.012, 0.47)),
    'th': ((0.4, 0.05, 0.33), (0.31, 0.022, 0.385)),
    'thigh': (0.15, 0.42, -0.3), 'knee': (0.18, 0.26, -0.17), 'ankle': (0.16, 0.15, -0.62), 'heel': -0.71,
    'ball': (0.18, 0.02, -0.46), 'toe': (0.19, 0.01, -0.39),  # (the knee forward under the belly, the shin back to the raised heel)
}

_ALONG, _ACROSS, _PALM = anatomy.frame_of(J, 'L')


class Troglodyte(tripo.Fitted):
    """The kit's skeleton, its skin the body's as weighted here (exham_troglodyte_body.weights)."""

    def dense(self):
        if getattr(self, '_w', None) is None:
            from scipy.spatial import cKDTree
            self._w = made_by.weights(self.names, self, J)
            self._near = cKDTree(made_by.made().P)
        return self._w

    @property
    def body(self):
        return made_by.made()


def skeleton():
    sk = biped.skeleton(J)
    sk.__class__ = Troglodyte
    return sk


def f_(s):
    return lambda p: np.array(p, float) * biped.SIDES[s]  # noqa: E731


def body():
    """The mesh build.py collapses: the body as made and squared, its texture seams welded (tripo.py)."""
    return made_by.made().welded()


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as its parts' capsules); the forearms stop short of
    the wrists, which are the hands': by as much as the heavy forearm's capsule is wider than the hand's, and a centimetre, so a cut at
    the wrist lies deeper in the hand's (the gore's part, modelParts.partNear)."""
    c = tripo.clay(skeleton(), made_by.made())
    r = {p.bone: p.ra for p in c.prims}
    for p in c.prims:
        if p.bone in ('foreL', 'foreR'):
            short = 0.025 + max(0.0, p.ra - r['hand' + p.bone[-1]]) + 0.01
            p.b = p.b - (p.b - p.a) / np.linalg.norm(p.b - p.a) * short
    return c


def spare(sk, points, owner):
    """What the collapse keeps more of (mesh_ops.decimate): the face, and the fingers it walks on."""
    names = np.array(sk.names)[owner]
    face = np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.6)
    return 0.2 * (face | np.isin(names, ['f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR']))


def mx(p):
    return (-p[0], p[1], p[2])


_EYE = (0.045, 0.605, 0.7)
_KNUCK = tuple(np.array(J['f1'][0]) + _PALM * 0.014)  # the pad under the first fingers' roots: where the flat hand bears
_PALM_AT = tuple(np.array(J['wrist']) + (np.array(J['knuckle']) - np.array(J['wrist'])) * 0.6 + _PALM * 0.022)
_HEEL = (0.17, 0.08, -0.7)  # the raised heel's underside
ANCHORS = {  # a named point on a bone, in the rest pose (its eyes where Tripo put them)
    'eyeL': ('head', _EYE),
    'eyeR': ('head', mx(_EYE)),
    'muzzle': ('head', (0.0, 0.53, 0.725)),  # the front of the jaws, between the lips: what the gnaw drives in
    'mouth': ('jaw', (0.0, 0.5, 0.69)),  # where the gibbering leaves
    'brow': ('head', (0.0, 0.66, 0.73)),
    'palmL': ('handL', _PALM_AT), 'palmR': ('handR', mx(_PALM_AT)),
    'knuckL': ('f1L', _KNUCK), 'knuckR': ('f1R', mx(_KNUCK)),
    'heelL': ('footL', _HEEL), 'heelR': ('footR', mx(_HEEL)),
    'ballL': ('footL', (0.18, 0.0, -0.46)), 'ballR': ('footR', mx((0.18, 0.0, -0.46))),
    'footL': ('footL', (0.175, 0.04, -0.58)), 'footR': ('footR', mx((0.175, 0.04, -0.58))),
}

STRIKES = {'trog_gnaw': ('muzzle',), 'trog_frenzy_2': ('muzzle',), 'trog_drag': ('palmR', 'palmL'), 'trog_frenzy': ('palmR', 'palmL')}  # what
# delivers each blow: one of them inside the game's hit sphere on every active frame (check.py)
LOOSES = {'trog_skull': 'palmR'}  # the skull leaves its right hand where the simulation looses its bolt, on that frame
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}  # no clip of their own yet: its stagger plays for them

PARTS = {  # a part hangs from its parent by the joint at its first bone's head: where it is severed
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

SEVER = {'chest': 'kill', 'head': 'kill', 'armL': 'kill', 'armR': 'kill', 'foreL': 'kill', 'foreR': 'kill', 'handL': 'kill', 'handR': 'kill',
         'thighL': 'kill', 'thighR': 'kill', 'shinL': 'kill', 'shinR': 'kill', 'footL': 'kill', 'footR': 'kill'}  # (never the jaw alone: it sits in the head)

CHAINS = [  # what never rests
    {'bones': ['jaw'], 'stiff': 52.0, 'damp': 5.0, 'weight': 0.5, 'sway': [1.8, 1.3]},  # the slack jaw, working
]
FOLLOW = [  # follow-through (motion.py): the neck a little behind the chest's turn, the head behind the neck
    (('chest', 'neck', 'head'), 3, 0.5),
]

CARRY = {'hips': (0.0, 0.12, 0.0), 'hips_rot': (22.0, 0.0, 0.0), 'spine': (4.0, 0.0, 0.0), 'chest': (2.0, 0.0, 0.0), 'neck': (-55.0, 0.0, 0.0),
         'head': (-12.0, 0.0, 0.0)}  # how it is carried: the rump raised and the trunk tipped forward over it, so the back is level (Tripo made it rising
# from a squat to the shoulders), the neck and head lifted back to look ahead
UPRIGHT = {'hips': (0.0, -0.14, 0.0), 'hips_rot': (-14.0, 0.0, 0.0), 'spine': (-2.0, 0.0, 0.0), 'neck': (35.0, 0.0, 0.0)}  # what of the carriage a
# body reared onto its knees gives back: the rump's raise and tip, and the neck's lift (upright, it needn't lift its head to look ahead)


def upright(keys, share=1.0):
    """A reared pose's keys with `share` of the carriage it needn't (UPRIGHT) taken back out."""
    out = dict(keys)
    for name, v in UPRIGHT.items():
        out[name] = np.asarray(out.get(name, (0.0, 0.0, 0.0)), float) + np.asarray(v, float) * share
    return out


FLAT = 18.4  # degrees each foot is tipped heel-down from how Tripo made it (on its balls, the heel 8 cm up): flat, the heel and the ball on the ground
for _s in 'LR':  # (in the carriage, so every clip's feet are flat as its sheet's are; the ankle lowered with it in FOOT)
    CARRY['foot' + _s + '_rot'] = (-FLAT, 0.0, 0.0)
PRINTS = dict(J, heel=-0.675, ball=(0.201, 0.0, -0.424))  # where the tipped foot's heel and ball meet the ground about its ankle (the gait's)

_RIGS = {}


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J)
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


HAND = (0.45, 0.08, 0.27)  # the carried wrist (left): over its palm, flat on the ground as Tripo made it
WRIST = (20.0, 0.0, 15.0)  # its bend from the forearm, so the palm lies flat as the forearm leans
CURL = 8.0  # its fingers a little closed, as a man's lie
FOOT = (0.17, 0.092, -0.48)  # the carried ankle (left): 5.8 cm under where Tripo set it, so the foot tipped flat keeps its ball down, and 14 cm
# ahead, under the raised rump


def base(sk, mod=None, hang=False):
    """The carried pose: on all fours, the weight on the flat palms, the elbows out, the feet flat under the raised rump, the knees
    forward under the belly."""
    b = rig(sk).rest()
    for s in 'LR':
        f = f_(s)
        b['hand' + s] = f(HAND)
        m = 1.0 if s == 'L' else -1.0
        b['wrist' + s] = (WRIST[0], WRIST[1] * m, WRIST[2] * m)
        b['curl' + s], b['thumb' + s] = (CURL,), (12.0,)
        b['elbow' + s] = f((0.8, 0.0, -0.6))
        b['foot' + s] = f(FOOT)
        b['knee' + s] = f((0.3, 0.0, 1.0))
        b['foot' + s + '_rot'] = (0.0, 6.0 if s == 'L' else -4.0, 0.0)
        b['toe' + s] = (0.0,)
    return b


def solve(sk, ch):
    return rig(sk).solve(sk, ch, CARRY)


def poses(sk):
    """The rig at its extremes, before its clips are keyed: `check.py exham_troglodyte --clip extremes`."""
    import exham_troglodyte_poses
    import sys
    return exham_troglodyte_poses.extremes(sys.modules[__name__], sk)


def clips(sk):
    import sys
    import exham_troglodyte_clips
    return exham_troglodyte_clips.clips(sk, sys.modules[__name__])
