"""
The Thousand Young of Shub-Niggurath ("The Whisperer in Darkness" names them, "the Black Goat of the Woods with a Thousand Young", and
gives nothing of their look): its skeleton and what the game reads of its body. The sheet is docs/creature_models/thousand_young.md
(decided 2026-12-08, Phase 11; canonLooks false: the game's own low black brood, everything of it invented and fitting).

Its body was generated with Tripo AI from the sheet's prompt (the sheet has it and the task ids): a squat black rubbery quadruped on four
thick trunk-like legs, four ropy tentacles rising from its back (two arching out over the flanks, two hooking forward over the brow), no
neck, a blunt front with a curved row of pale spots across the brow and a slit maw low under it. tripo_body.py brought the download to
build/thousand_young/body.npz unrigged (`--ahead x`); thousand_young_body.py grows it and weights it to this skeleton, its own: the trunk
(hips, spine, chest and the blunt front, no neck), the maw's lower lip hinged under the slit, each foreleg a shoulder, an upper leg, a
lower leg and the hoof, each hind leg a thigh, a shank, the cannon up to the hock and the hoof, and four tentacles of four bones each.
Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import jointed
import tripo
from rig import Skeleton

import thousand_young_body as made_by

ID = 'thousand_young'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.76, 0.96  # data/bodies.ts: `quadruped` at a sprite scale of 3.2 (its tentacles' arch at 1.72 m, inside it)
TRIS = (5000, 2500, 1150)  # a jointed standard enemy's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 256
SKINS = ['base']
VIEW = (3.2, (0.0, 0.85, 0.0))
DENSITY = {'head': 1.6, 'jaw': 1.4}

J = {  # its joints at rest, read on the body as grown (thousand_young_body), metres; the legs' the left's, the right mirrored
    'hips': (0.0, 0.85, -0.45), 'spine': (0.0, 0.92, -0.1), 'chest': (0.0, 0.95, 0.25), 'head': (0.0, 0.92, 0.6), 'snout': (0.0, 0.9, 1.0),
    'jaw': (0.0, 0.845, 0.74), 'chin': (0.0, 0.8, 1.02),
    'scap': (0.22, 1.0, 0.3), 'shoulder': (0.38, 0.72, 0.26), 'elbow': (0.42, 0.42, 0.26), 'wrist': (0.44, 0.15, 0.42), 'ftoe': (0.46, 0.0, 0.62),
    'thigh': (0.32, 0.8, -0.45), 'knee': (0.44, 0.5, -0.56), 'hock': (0.47, 0.25, -0.68), 'fetlock': (0.48, 0.08, -0.62), 'htoe': (0.49, 0.0, -0.44),
    # the tentacles, each from its root in the back to its tip, as Tripo made them (no two alike): the outer pair arched out over the
    # flanks and hanging, the inner pair rising and hooked forward over the brow
    'tentL': [(0.3, 1.28, 0.16), (0.45, 1.43, 0.16), (0.59, 1.46, 0.16), (0.7, 1.37, 0.14), (0.735, 1.15, 0.09)],
    'tentR': [(-0.3, 1.28, 0.17), (-0.46, 1.43, 0.17), (-0.6, 1.46, 0.17), (-0.71, 1.4, 0.17), (-0.75, 1.29, 0.16)],
    'curlL': [(0.1, 1.3, 0.08), (0.15, 1.5, 0.15), (0.23, 1.63, 0.28), (0.33, 1.61, 0.39), (0.42, 1.52, 0.46)],
    'curlR': [(-0.12, 1.3, 0.03), (-0.14, 1.5, 0.1), (-0.15, 1.63, 0.24), (-0.18, 1.57, 0.39), (-0.2, 1.4, 0.5)],
}
TENTACLES = ('tentL', 'tentR', 'curlL', 'curlR')


def mx(p):
    return (-p[0], p[1], p[2])


def side(s):
    """A point of the left side's, carried to side `s`."""
    return (lambda p: tuple(p)) if s == 'L' else mx


class Young(tripo.Fitted):
    """Its own skeleton, its skin the body's as weighted here (thousand_young_body.weights)."""

    def dense(self):
        if getattr(self, '_w', None) is None:
            from scipy.spatial import cKDTree
            self._w = made_by.weights(self.names, self, J)
            self._near = cKDTree(made_by.made().P)
        return self._w

    @property
    def body(self):
        return made_by.made()


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    sk.bone('hips', 'root', J['hips'], J['spine'])
    sk.bone('spine', 'hips', J['spine'], J['chest'])
    sk.bone('chest', 'spine', J['chest'], J['head'])
    sk.bone('head', 'chest', J['head'], J['snout'])
    sk.bone('jaw', 'head', J['jaw'], J['chin'])
    for s in 'LR':
        f = side(s)
        sk.bone('scap' + s, 'chest', f(J['scap']), f(J['shoulder']), kin=('spine',))
        sk.bone('arm' + s, 'scap' + s, f(J['shoulder']), f(J['elbow']), kin=('spine',))  # (it rises out of the barrel's underside: a crease)
        sk.bone('fore' + s, 'arm' + s, f(J['elbow']), f(J['wrist']), kin=('chest',))  # (the elbow tucked under the barrel's overhang: a crease)
        sk.bone('hoof' + s, 'fore' + s, f(J['wrist']), f(J['ftoe']))
        sk.bone('thigh' + s, 'hips', f(J['thigh']), f(J['knee']))
        sk.bone('shin' + s, 'thigh' + s, f(J['knee']), f(J['hock']), kin=('hips',))  # (the hock tucked under the haunch's overhang: a crease)
        sk.bone('meta' + s, 'shin' + s, f(J['hock']), f(J['fetlock']))
        sk.bone('foot' + s, 'meta' + s, f(J['fetlock']), f(J['htoe']))
    for t in TENTACLES:
        pts = J[t]
        for k in range(4):
            sk.bone(f'{t}{k + 1}', 'spine' if k == 0 else f'{t}{k}', pts[k], pts[k + 1])
    sk.__class__ = Young
    return sk


def body():
    return made_by.made().welded()


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as its parts' capsules)."""
    return tripo.clay(skeleton(), made_by.made())


def spare(sk, points, owner):
    """More of the budget where the eye goes: the blunt front with its pale spots and its maw, and the tentacles' tips."""
    names = np.array(sk.names)[owner]
    return 0.2 * np.isin(names, ['head', 'jaw']) + 0.1 * np.isin(names, [f'{t}{k}' for t in TENTACLES for k in (3, 4)])


EYES = ((0.06, 1.08, 0.935), (0.15, 1.06, 0.935), (0.23, 1.03, 0.885))  # the left three of the six pale spots in their curved row (its paint)
ANCHORS = {
    'mouth': ('jaw', (0.0, 0.83, 1.03)),  # the lower lip of the slit maw: what snaps (STRIKES), and where the ichor leaves
    'muzzle': ('head', (0.0, 0.88, 1.04)),
    'brow': ('head', (0.0, 1.07, 0.95)),  # the blunt front above the pale spots: what the charge strikes with
    'handL': ('hoofL', (0.46, 0.0, 0.5)), 'handR': ('hoofR', (-0.46, 0.0, 0.5)),  # its contacts (render/models/modelSteps.ts: 'hand' is a fore)
    'hoofFL': ('hoofL', (0.46, 0.02, 0.6)), 'hoofFR': ('hoofR', (-0.46, 0.02, 0.6)),
    'footL': ('footL', (0.49, 0.0, -0.52)), 'footR': ('footR', (-0.49, 0.0, -0.52)),
    'hoofBL': ('footL', (0.49, 0.02, -0.46)), 'hoofBR': ('footR', (-0.49, 0.02, -0.46)),
}
for _k, _e in enumerate(EYES):
    ANCHORS[f'eye{2 * _k}'] = ('head', _e)
    ANCHORS[f'eye{2 * _k + 1}'] = ('head', mx(_e))
for _t, _name in (('tentL', 'tipL'), ('tentR', 'tipR'), ('curlL', 'curlTipL'), ('curlR', 'curlTipR')):
    ANCHORS[_name] = (_t + '4', J[_t][4])
    ANCHORS[_name.replace('ip', 'ipMid')] = (_t + '3', J[_t][3])  # (a lash strikes along the whole whip's end, not its last point only)

KIND = 'standard'
STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'young_snap': ('mouth', 'muzzle'),
    'young_lash': ('tipL', 'tipR', 'tipMidL', 'tipMidR', 'curlTipL', 'curlTipR'),
    'young_trample': ('hoofFR',), 'young_trample_2': ('hoofFL', 'hoofFR'),
    'young_charge': ('brow', 'muzzle'),
}
LOOSES = {'young_ichor': 'mouth'}  # the black gout leaves its maw
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'hips': ['hips'],
    'body': ['spine', 'chest', 'scapL', 'scapR'],
    'head': ['head'],
    'jaw': ['jaw'],
    'foreL': ['armL', 'foreL', 'hoofL'], 'foreR': ['armR', 'foreR', 'hoofR'],
    'hindL': ['thighL', 'shinL', 'metaL', 'footL'], 'hindR': ['thighR', 'shinR', 'metaR', 'footR'],
    'tentacleL': [f'tentL{k}' for k in range(1, 5)], 'tentacleR': [f'tentR{k}' for k in range(1, 5)],
    'curlL': [f'curlL{k}' for k in range(1, 5)], 'curlR': [f'curlR{k}' for k in range(1, 5)],
}
SEVER = {'head': 'kill', 'tentacleL': 'kill', 'tentacleR': 'kill', 'curlL': 'kill', 'curlR': 'kill',
         'foreL': 'kill', 'foreR': 'kill', 'hindL': 'kill', 'hindR': 'kill'}  # (the sheet's: a tentacle, a trunk-leg, the head and jaw)

CHAINS = [  # what never rests: the tentacles' ends, late behind every move of the back, each its own
    {'bones': ['tentL3', 'tentL4'], 'stiff': 70.0, 'damp': 7.0, 'weight': 0.25, 'sway': [5.0, 0.7]},
    {'bones': ['tentR3', 'tentR4'], 'stiff': 64.0, 'damp': 7.0, 'weight': 0.25, 'sway': [5.0, 0.55]},
    {'bones': ['curlL3', 'curlL4'], 'stiff': 90.0, 'damp': 8.0, 'weight': 0.15, 'sway': [4.0, 0.9]},
    {'bones': ['curlR3', 'curlR4'], 'stiff': 84.0, 'damp': 8.0, 'weight': 0.15, 'sway': [4.0, 0.8]},
]
FOLLOW = [  # follow-through (motion.py): the front a little behind the chest's turn, each tentacle behind itself
    (('spine', 'chest', 'head'), 3, 0.4),
    *[(tuple(f'{t}{k}' for k in range(1, 5)), 2, 0.6) for t in TENTACLES],
]
FOLLOW_SKIP = ('young_lash',)  # (the lash's tips are where the game wounds, frame by frame: check.py)

TENTS = [f'{t}{k}' for t in TENTACLES for k in range(1, 5)]
_LIMBS = {}


def limbs(sk) -> jointed.Limbed:
    if id(sk) not in _LIMBS:
        _LIMBS[id(sk)] = jointed.Limbed(
            sk, trunk=['hips', 'spine', 'chest', 'head'],
            arms={s: ('scap' + s, 'arm' + s, 'fore' + s, 'hoof' + s) for s in 'LR'},
            legs={s: ('thigh' + s, 'shin' + s, 'meta' + s, 'foot' + s) for s in 'LR'},
            free=['jaw', *TENTS])
    return _LIMBS[id(sk)]


CARRY = {}


def solve(sk, ch):
    for name, v in CARRY.items():
        ch.add(name, v)
    return limbs(sk).solve(sk, ch)


def base(sk, mod=None, hang=True):
    """The carried pose: four hooves on the ground under it, the tentacles as made (the rest pose's)."""
    return limbs(sk).rest()


def clips(sk):
    import sys
    import thousand_young_clips
    return thousand_young_clips.clips(sk, sys.modules[__name__])
