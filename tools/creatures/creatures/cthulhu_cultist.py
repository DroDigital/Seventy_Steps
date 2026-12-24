"""
The cultist ("The Call of Cthulhu", II): its skeleton and what the game reads of its body. The sheet is docs/creature_models/cthulhu_cultist.md.
Its body is the tale's: one of the bayou's worshippers, "Void of clothing", who "leaped and twisted" and "jumped and roared" about "a
monstrous ring-shaped bonfire" ("The Call of Cthulhu", II). It has nothing in its hands: the tale names no knife (2026-12-04, the author:
"don't invent anything"), and the raid's "Wild blows were struck" are its fists'. Nothing explicit is on the bare body (the groin is under
caked mud), and nothing of the tale's racial caricature of the worshippers: a lean, wiry man, caked with the swamp's mud and blackened by
the fire's soot, wild-haired.

Remade 2026-12-08: its body was generated with Tripo AI from the sheet's words (the sheet, "Remade with Tripo", has the prompt and task
ids), rigged there as a biped and read by tripo.py; `J` is the kit's frame read where Tripo's rig put its joints, the jaw by hand. Its
clips are the clay body's, unchanged (cthulhu_cultist_clips.py and the rest). A plantigrade biped (biped.py) carried in a frenzied crouch
(CARRY); its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import biped
import biped_clay as anatomy
import cthulhu_cultist_hair as hair
import tripo

ID = 'cthulhu_cultist'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.89, 0.42  # data/bodies.ts: robed, scale 2.1
GROWN = 1.75  # the matted hair's top, standing as made: a lean man of 1.75 m, as the clay body was
TRIS = (5000, 2500, 1150)  # a jointed standard enemy's budget, its headroom used (docs/CREATURE_MODELS.md, Triangles, 2026-12-05)
EXTRA_TRIS = hair.BACK_TRIS  # the back under its hair's curtain (cthulhu_cultist_hair.py `back`; its knife is gone, 2026-12-04)
PAGE = 256
OWN_MATTER = True  # its page's own colour is what the game tones it from (2026-12-24)
ACROSS_SEAMS = CLOSED = (1, 2)  # the lighter levels collapsed as bare meshes, the hair's and the mud's loops closed first (mesh_close.py):
#   their loops held most of the middle level's triangles, its limbs slabs; 14 m away and more (a smear along a seam unseen)
SKINS = ['base']  # (it has no eldritch variant: no `eldritchVariant` in its row, no frames of one)
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}  # its tubes opened down the back and the inner limbs (uv_seams.py)
DENSITY = {'head': 1.6, 'jaw': 1.5, 'handL': 1.25, 'handR': 1.25, 'f1L': 1.2, 'f1R': 1.2, 'f2L': 1.2, 'f2R': 1.2, 'thL': 1.2, 'thR': 1.2}

J = {  # the kit's joints (the left side's and the middle's), read from Tripo's rig on the body (tripo.Body.frame), metres
    'hips': (0.0, 0.93, -0.025), 'spine': (0.0, 1.029, -0.017), 'chest': (0.0, 1.131, -0.01), 'neck': (0.0, 1.453, -0.065),
    'head': (0.0, 1.555, -0.01), 'crown': (0.0, 1.75, -0.032), 'clav': (0.041, 1.391, -0.031), 'shoulder': (0.171, 1.391, -0.082),
    'elbow': (0.42, 1.241, -0.092), 'wrist': (0.609, 1.17, 0.005), 'knuckle': (0.737, 1.109, 0.055),
    'f1': ((0.737, 1.112, 0.081), (0.777, 1.044, 0.09)), 'f2': ((0.738, 1.106, 0.028), (0.791, 1.055, 0.005)),
    'th': ((0.635, 1.142, 0.052), (0.68, 1.062, 0.134)), 'palm': (-0.439, -0.895, 0.083),
    'thigh': (0.096, 0.906, -0.031), 'knee': (0.284, 0.523, 0.126), 'ankle': (0.39, 0.13, -0.072), 'heel': -0.145,
    'ball': (0.437, 0.044, 0.024), 'toe': (0.437, 0.027, 0.075),
    # by hand (Tripo's rig has no jaw): the hinge before the ears, the chin under the screaming mouth
    'jaw': (0.0, 1.585, 0.03), 'chin': (0.0, 1.48, 0.095),
}

_ALONG, _ACROSS, _PALM = anatomy.frame_of(J, 'R')
_WR, _KN = np.array(J['wrist']) * [-1, 1, 1], np.array(J['knuckle']) * [-1, 1, 1]
FIST = _KN + (_KN - _WR) * 0.25 + _PALM * 0.03  # the right fist's knuckles, closed: what its blows strike with


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _shares(body):
    """The lower lip and the chin under the open mouth (y 1.553 down to 1.475, before the throat) go to the jaw, eased at their edges."""
    p = body.P
    s = _smooth
    jaw = s(0.035, 0.06, p[:, 2]) * s(1.556, 1.548, p[:, 1]) * s(1.468, 1.482, p[:, 1]) * s(0.06, 0.045, np.abs(p[:, 0]))
    return [('head', 'jaw', jaw), ('neck', 'jaw', jaw)]


_BODY = []


def made():
    """The body as Tripo made it, grown to its hair's top (read once)."""
    if not _BODY:
        _BODY.append(tripo.Body(ID, GROWN))
    return _BODY[0]


class Worshipper(tripo.Fitted):
    """Its skeleton, its skin the body's own (tripo.Fitted), the jaw's share given by hand."""

    @property
    def body(self):
        return made()

    def shares(self, body):
        return _shares(body)

    def dense(self):
        """Tripo's weights, the jaw's share, and the hair's given to its chains (cthulhu_cultist_hair.py)."""
        if getattr(self, '_w', None) is None:
            super().dense()
            self._w = hair.shared(self.names, self.body.P, self.body.T, self._w)
        return self._w


class Shorn(Worshipper):
    """The same with its hair where Tripo bound it: what its parts' capsules are fitted to (`clay`), so they are as they were."""

    dense = tripo.Fitted.dense


def skeleton(hairs=True):
    sk = biped.skeleton(J, extra=hair.add)
    sk.__class__ = Worshipper if hairs else Shorn
    return sk


def body():
    """The mesh build.py collapses: the download's, its texture seams welded (tripo.py)."""
    return made().welded()


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as its parts' capsules); but the forearms,
    whose capsules took in the sleeves, stop short of the wrists, which are the hands' (what a blade there takes: modelParts.ts)."""
    c = tripo.clay(skeleton(hairs=False), made(), skip=tuple(hair.BONES))
    for p in c.prims:
        if p.bone in ('foreL', 'foreR'):
            p.b = p.b - (p.b - p.a) / np.linalg.norm(p.b - p.a) * 0.025
    return c


def spare(sk, points, owner):
    """What the collapse keeps more of (mesh_ops.decimate): the screaming face before the hair, and the fingers."""
    names = np.array(sk.names)[owner]
    face = np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.06) & (points[:, 1] > 1.47) & (points[:, 1] < 1.68) & (np.abs(points[:, 0]) < 0.06)
    return 0.2 * (face | np.isin(names, ['f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR']))


def mx(p):
    return (-p[0], p[1], p[2])


_EYE = (0.032, 1.632, 0.085)  # the staring eyes' fronts
_PALMPT = tuple((np.array(J['wrist']) + np.array(J['knuckle'])) / 2 + np.array(J['palm']) * 0.03)  # the open palm's middle (left)
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _EYE),
    'eyeR': ('head', mx(_EYE)),
    'muzzle': ('head', (0.0, 1.6, 0.121)),  # the face's foremost point, the nose (the name the game's halo and turn read)
    'mouth': ('jaw', (0.0, 1.545, 0.1)),  # where the chant and the howl leave
    'brow': ('head', (0.0, 1.665, 0.094)),
    'shoulderR': ('clavR', mx((0.19, 1.39, -0.02))),  # the run's strike: the right shoulder, driven in first
    'fistR': ('handR', tuple(FIST)),  # its right fist's knuckles
    'fistL': ('handL', mx(FIST)),
    'palmL': ('handL', _PALMPT),
    'palmR': ('handR', mx(_PALMPT)),
    'heelL': ('footL', (J['ankle'][0], 0.0, J['heel'])),
    'heelR': ('footR', mx((J['ankle'][0], 0.0, J['heel']))),
    'ballL': ('footL', (J['ball'][0], 0.0, J['ball'][2])),
    'ballR': ('footR', mx((J['ball'][0], 0.0, J['ball'][2]))),
    'footL': ('footL', (J['ankle'][0], 0.0, -0.01)),
    'footR': ('footR', mx((J['ankle'][0], 0.0, -0.01))),
}

STRIKES = {'cultist_cut': ('fistR',), 'cultist_offering': ('fistR', 'fistL'), 'cultist_rite': ('fistR',), 'cultist_rite_2': ('fistR',),
           'cultist_rite_3': ('fistR',), 'cultist_jostle': ('shoulderR',)}  # what delivers each blow: one of them inside the game's hit sphere on every
# active frame, as the sphere goes round its arc (check.py)
LOOSES = {}  # (it throws nothing: its stone went with its old field note)
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}  # (a guard broken or a blow turned: it reels as from a wound)

PARTS = {  # a part hangs from its parent by the joint at its first bone's head: where it is severed
    'hips': ['hips'],
    'chest': ['spine', 'chest', 'clavL', 'clavR'],
    'head': ['neck', 'head', *hair.BONES],
    'jaw': ['jaw'],
    'armL': ['armL'], 'armR': ['armR'],
    'foreL': ['foreL'], 'foreR': ['foreR'],
    'handL': ['handL', 'thL', 'f1L', 'f2L'], 'handR': ['handR', 'thR', 'f1R', 'f2R'],
    'thighL': ['thighL'], 'thighR': ['thighR'],
    'shinL': ['shinL'], 'shinR': ['shinR'],
    'footL': ['footL', 'toeL'], 'footR': ['footR', 'toeR'],
}

# where it comes apart (§11): its head at the neck, its limbs at their joints, its trunk at the waist; never the jaw alone (it sits inside the head)
SEVER = {'chest': 'kill', 'head': 'kill', 'armL': 'kill', 'armR': 'kill', 'foreL': 'kill', 'foreR': 'kill', 'handL': 'kill', 'handR': 'kill',
         'thighL': 'kill', 'thighR': 'kill', 'shinL': 'kill', 'shinR': 'kill', 'footL': 'kill', 'footR': 'kill'}

CHAINS = [  # what never rests
    {'bones': ['jaw'], 'stiff': 80.0, 'damp': 6.0, 'weight': 0.3, 'sway': [2.2, 0.8]},  # the mouth working on the chant it cannot pronounce
    *hair.CHAINS,  # its long wild hair (cthulhu_cultist_hair.py)
]
FOLLOW = [  # follow-through (motion.py): the neck a little behind the chest's turn, the head behind the neck
    (('chest', 'neck', 'head'), 3, 0.5),
]

CARRY = {'hips': (0.0, -0.06, 0.02), 'hips_rot': (8.0, 0.0, 0.0), 'spine': (6.0, 0.0, -1.0), 'chest': (8.0, 3.0, 2.0), 'neck': (2.0, 0.0, -2.0),
         'head': (-16.0, -4.0, -4.0), 'jaw': (4.0, 0.0, 0.0), 'clavL': (0.0, 0.0, 3.0), 'clavR': (0.0, 0.0, 5.0)}  # how it is carried: crouched
# for the leap, bent forward from the hips, the head up and thrust out, the shoulders drawn up, turned a little to its right

_RIGS = {}


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J, free=tuple(hair.BONES))
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


HANG = {'L': (0.17, -0.4, 0.14), 'R': (-0.12, -0.4, 0.16)}  # each wrist from its shoulder: the left hand loose and clawed, the right fist held low before it


def base(sk, mod=None, hang=True):
    """The carried pose: the right fist held low and forward, the left hand open and clawed; the feet apart, the knees bent and
    sprung, the left foot a little ahead. `hang` False: the same pose with the hands set where they hang (a blow, a fall)."""
    from keykit import Channels
    b = rig(sk).rest()
    b['elbowL'], b['elbowR'] = (0.7, 0.0, -0.7), (-0.8, 0.0, -0.5)
    b['wristL'], b['wristR'] = (-6.0, 0.0, 0.0), (-24.0, 0.0, 0.0)
    b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (26.0,), (82.0,), (10.0,), (46.0,)
    b['footL'], b['footR'] = np.array([0.15, J['ankle'][1], 0.04]), np.array([-0.15, J['ankle'][1], -0.07])
    b['kneeL'], b['kneeR'] = (0.25, 0.0, 1.0), (-0.25, 0.0, 1.0)
    b['footL_rot'], b['footR_rot'] = (0.0, -4.0, 0.0), (0.0, 14.0, 0.0)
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


def extras(sk, body_p, body_t):
    """The back under its hair's curtain, on the trunk's weights as Tripo gave them (cthulhu_cultist_hair.py)."""
    return [hair.back(sk.names, skeleton(hairs=False).dense(), made().P)]


def poses(sk):
    """The rig at its extremes, before its clips are keyed (biped.extremes): `check.py cthulhu_cultist --clip extremes`."""
    import sys
    return biped.extremes(sys.modules[__name__], sk)


def clips(sk):
    import sys
    import cthulhu_cultist_clips
    return cthulhu_cultist_clips.clips(sk, sys.modules[__name__])
