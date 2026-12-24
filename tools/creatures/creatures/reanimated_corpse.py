"""
The reanimated corpse ("Herbert West—Reanimator"): its skeleton and what the game reads of its body. The sheet is
docs/creature_models/reanimated_corpse.md. Its body is the tale's: Dr Allan Halsey's, brought back when "it wasn't quite fresh
enough" (II), "white and like a malformed ape or anthropomorphic fiend", and yet "it had been a man" (II); the "mad-eyed
monstrosity" that "seized on Herbert West" (VI). What it wears is its painted frames': an asylum's grey smock with short sleeves,
torn down its front, dark baggy trousers gathered at bare ankles.

Remade 2026-12-09: its body was generated with Tripo AI from the sheet's words (the sheet, "Remade with Tripo", has the prompt and task
ids), rigged there as a biped and read by tripo.py; `J` is the kit's frame read where Tripo's rig put its joints, the jaw by hand, the
smock's two tails given the cloth that hangs between its legs. Its clips are the clay body's (reanimated_corpse_clips.py and the rest).
A plantigrade biped (biped.py) carried stooped (CARRY); its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import biped
import tripo

ID = 'reanimated_corpse'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.89, 0.378  # data/bodies.ts: humanoid, scale 2.1
GROWN = 1.76  # the crown, standing as made: the clay body's 1.76 m, so its clips' hand and foot places still fit
TRIS = (5000, 2500, 1150)  # a jointed standard enemy's budget, its headroom used (docs/CREATURE_MODELS.md, Triangles, 2026-12-05)
PAGE = 256
OWN_MATTER = True  # its page's own colour is what the game tones it from (2026-12-24)
SKINS = ['base']  # (it has no eldritch variant: no `eldritchVariant` in its row, no frames of one)
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}  # its tubes opened down the back and the inner limbs (uv_seams.py)
DENSITY = {'head': 1.55, 'jaw': 1.45, 'handL': 1.25, 'handR': 1.25, 'f1L': 1.2, 'f1R': 1.2, 'f2L': 1.2, 'f2R': 1.2, 'thL': 1.2, 'thR': 1.2}

J = {  # the kit's joints (the left side's and the middle's), read from Tripo's rig on the body (tripo.Body.frame), metres
    'hips': (0.0, 0.953, -0.053), 'spine': (0.0, 1.055, -0.038), 'chest': (0.0, 1.172, -0.024), 'neck': (0.0, 1.447, -0.031),
    'head': (0.0, 1.55, 0.024), 'crown': (0.0, 1.76, 0.027), 'clav': (0.045, 1.399, -0.01), 'shoulder': (0.158, 1.392, -0.072),
    'elbow': (0.309, 1.124, -0.096), 'wrist': (0.419, 0.924, -0.004), 'knuckle': (0.481, 0.756, 0.044),
    'f1': ((0.482, 0.758, 0.071), (0.467, 0.626, 0.091)), 'f2': ((0.481, 0.755, 0.018), (0.447, 0.649, 0.013)),
    'th': ((0.418, 0.865, 0.045), (0.395, 0.716, 0.104)), 'palm': (-0.944, -0.323, 0.072),
    'thigh': (0.089, 0.897, -0.058), 'knee': (0.127, 0.492, -0.038), 'ankle': (0.162, 0.1, -0.086), 'heel': -0.141,
    'ball': (0.203, 0.031, 0.031), 'toe': (0.203, 0.019, 0.117),
    # by hand (Tripo's rig has no jaw): the hinge before the ears, the chin under the bloodied mouth
    'jaw': (0.0, 1.57, 0.06), 'chin': (0.0, 1.47, 0.152),
}
TAILS = [  # the smock's two tails, hung from the hips to its ragged hem (before, 0.57 m up; behind, 0.43): the thighs push them
    # (biped.Rig), their chains swing them
    ('tailF', 'hips', (0.0, 0.88, 0.07), (0.0, 0.57, 0.1)),
    ('tailB', 'hips', (0.0, 0.88, -0.175), (0.0, 0.43, -0.17)),
]
PUSHES = {'tailF': ('front', 1.05, 2.0), 'tailB': ('back', 0.85, 2.0)}
TOP, DOWN = 0.86, 0.78  # the tails take the smock from nothing at TOP to all of it at DOWN, between the legs


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _shares(body):
    """The lower lip and the chin under the bloodied mouth (y 1.518 down to 1.465, before the throat) go to the jaw, eased at its edges."""
    p = body.P
    s = _smooth
    jaw = s(0.1, 0.125, p[:, 2]) * s(1.521, 1.513, p[:, 1]) * s(1.458, 1.47, p[:, 1]) * s(0.055, 0.04, np.abs(p[:, 0] - 0.005))
    return [('head', 'jaw', jaw), ('neck', 'jaw', jaw)]


def _tails(names, p, w):
    """The smock where it hangs between the legs (Tripo split it between the thighs, so a stride would tear it) given to its tails: the
    front to `tailF`, the back to `tailB`; from nothing beside each leg's middle to all of it at the body's, and in from TOP to DOWN."""
    leg_x = np.interp(p[:, 1], [J['knee'][1], J['thigh'][1]], [J['knee'][0], J['thigh'][0]])
    between = _smooth(0.85, 0.45, np.abs(p[:, 0]) / leg_x) * _smooth(TOP, DOWN, p[:, 1]) * (p[:, 1] > 0.38)
    legs = w[:, [names.index(n) for n in ('hips', 'thighL', 'thighR')]].sum(1)
    out = w.copy()
    for tail, way in (('tailF', _smooth(-0.04, 0.0, p[:, 2])), ('tailB', _smooth(-0.07, -0.11, p[:, 2]))):
        share = between * way * np.clip(legs, 0.0, 1.0)
        out *= (1.0 - share)[:, None]
        out[:, names.index(tail)] += share
    return out / out.sum(1, keepdims=True)


_BODY = []


def made():
    """The body as Tripo made it, grown to its crown (read once)."""
    if not _BODY:
        _BODY.append(tripo.Body(ID, GROWN))
    return _BODY[0]


class Halsey(tripo.Fitted):
    """Its skeleton, its skin the body's own (tripo.Fitted), the jaw's share given by hand and the smock between its legs to its tails."""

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


def skeleton():
    sk = biped.skeleton(J, cloth=TAILS)
    sk.__class__ = Halsey
    return sk


def body():
    """The mesh build.py collapses: the download's, its texture seams welded (tripo.py)."""
    return made().welded()


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as its parts' capsules); the smock's tails have
    none (its cloth is never struck apart), and the forearms stop short of the wrists, which are the hands' (what a blade there takes)."""
    c = tripo.clay(skeleton(), made(), skip=('tailF', 'tailB'))
    for p in c.prims:
        if p.bone in ('foreL', 'foreR'):
            p.b = p.b - (p.b - p.a) / np.linalg.norm(p.b - p.a) * 0.025
    return c


def spare(sk, points, owner):
    """What the collapse keeps more of (mesh_ops.decimate): the gaunt face and its staring eyes, and the long hooked fingers."""
    names = np.array(sk.names)[owner]
    face = np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.1) & (points[:, 1] > 1.46) & (points[:, 1] < 1.67) & (np.abs(points[:, 0]) < 0.07)
    return 0.2 * (face | np.isin(names, ['f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR']))


def mx(p):
    return (-p[0], p[1], p[2])


_PALMPT = tuple((np.array(J['wrist']) + np.array(J['knuckle'])) / 2 + np.array(J['palm']) * 0.03)  # the palm's middle (left)
ANCHORS = {  # a named point on a bone, in the rest pose (its face is not quite square: the eyes are each where Tripo put them)
    'eyeL': ('head', (0.045, 1.603, 0.13)),
    'eyeR': ('head', (-0.035, 1.603, 0.134)),
    'muzzle': ('head', (0.005, 1.553, 0.191)),  # the face's foremost point, the nose (the name the game's halo and turn read)
    'mouth': ('jaw', (0.005, 1.52, 0.17)),
    'brow': ('head', (0.005, 1.645, 0.165)),  # the brow it beat against the walls: what the batter's second blow drives in
    'palmL': ('handL', _PALMPT),
    'palmR': ('handR', mx(_PALMPT)),
    'heelL': ('footL', (J['ankle'][0], 0.0, J['heel'])),
    'heelR': ('footR', mx((J['ankle'][0], 0.0, J['heel']))),
    'ballL': ('footL', (J['ball'][0], 0.0, J['ball'][2])),
    'ballR': ('footR', mx((J['ball'][0], 0.0, J['ball'][2]))),
    'footL': ('footL', (J['ankle'][0], 0.0, -0.02)),
    'footR': ('footR', mx((J['ankle'][0], 0.0, -0.02))),
}

STRIKES = {'corpse_claw': ('palmR',), 'corpse_seize': ('palmR', 'palmL'), 'corpse_batter': ('palmL', 'palmR'), 'corpse_batter_2': ('brow',)}  # what delivers each
# blow: one of them inside the game's hit sphere on every active frame, as the sphere goes round its arc (check.py)
LOOSES = {'corpse_stone': 'palmR'}  # what a thing thrown leaves: the simulation looses its bolt there, on that frame (check.py)
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {  # a part hangs from its parent by the joint at its first bone's head: where it is severed
    'hips': ['hips'],
    'smock': ['tailF', 'tailB'],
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

# where it comes apart (§11): its head at the neck, its limbs at their joints, its trunk at the waist; its smock is never cut, nor its jaw alone (it sits inside the head, so a blade's cut there is read as the head's)
SEVER = {'chest': 'kill', 'head': 'kill', 'armL': 'kill', 'armR': 'kill', 'foreL': 'kill', 'foreR': 'kill', 'handL': 'kill', 'handR': 'kill',
         'thighL': 'kill', 'thighR': 'kill', 'shinL': 'kill', 'shinR': 'kill', 'footL': 'kill', 'footR': 'kill'}

CHAINS = [  # what never rests
    {'bones': ['tailF'], 'stiff': 34.0, 'damp': 5.0, 'weight': 1.0, 'sway': [1.6, 0.29]},
    {'bones': ['tailB'], 'stiff': 30.0, 'damp': 4.6, 'weight': 1.0, 'sway': [2.0, 0.23]},
    {'bones': ['jaw'], 'stiff': 64.0, 'damp': 5.5, 'weight': 0.45, 'sway': [1.3, 1.1]},  # the slack jaw, never quite still
]
FOLLOW = [  # follow-through (motion.py): the neck a little behind the chest's turn, the head behind the neck
    (('chest', 'neck', 'head'), 3, 0.5),
]

CARRY = {'hips': (0.0, -0.08, 0.035), 'hips_rot': (12.0, 0.0, 0.0), 'spine': (9.0, 0.0, 2.0), 'chest': (15.0, -4.0, -3.0), 'neck': (8.0, 0.0, 4.0),
         'head': (-38.0, 0.0, 9.0), 'jaw': (3.0, 0.0, 0.0), 'clavL': (0.0, 0.0, 9.0), 'clavR': (0.0, 0.0, 2.0)}  # how it is carried: stooped from
# the hips, the back hunched, the head thrust forward and turned up to look out from between its shoulders, the left one hitched

_RIGS = {}


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J, PUSHES)
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


HANG = {'L': (0.115, -0.49, 0.15), 'R': (-0.125, -0.5, 0.17)}  # each wrist from its shoulder as the long arms hang before it: the right lower and further
# forward; held out past the baggy trousers (the Tripo body's shoulders are narrower and its trousers broader than the clay's)


def base(sk, mod=None, hang=True):
    """The carried pose: arms hanging from the shoulders, the fingers hooked; the feet apart under it, the knees bowed out, the left foot
    turned out and the right in. `hang` False: the
    same pose with the hands set where they hang (a blow, a fall: clips that place the hands themselves)."""
    from keykit import Channels
    b = rig(sk).rest()
    b['elbowL'], b['elbowR'] = (0.7, 0.0, -0.8), (-0.7, 0.0, -0.8)
    b['wristL'], b['wristR'] = (0.0, 0.0, 0.0), (6.0, 0.0, 0.0)
    b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (30.0,), (36.0,), (14.0,), (18.0,)
    b['footL'], b['footR'] = np.array([0.15, J['ankle'][1], -0.02]), np.array([-0.14, J['ankle'][1], -0.045])
    b['kneeL'], b['kneeR'] = (0.35, 0.0, 1.0), (-0.3, 0.0, 1.0)
    b['footL_rot'], b['footR_rot'] = (0.0, 6.0, 0.0), (0.0, 12.0, 0.0)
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
    """The rig at its extremes, before its clips are keyed (biped.extremes): `check.py reanimated_corpse --clip extremes`."""
    import sys
    return biped.extremes(sys.modules[__name__], sk)


def clips(sk):
    import sys
    import reanimated_corpse_clips
    return reanimated_corpse_clips.clips(sk, sys.modules[__name__])
