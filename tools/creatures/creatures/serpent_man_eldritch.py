"""
The serpent man's second body (the eldritch variant's own asset, `serpent_man_eldritch`, by §13's variant route as the Whisperer's; the
sheet: docs/creature_models/serpent_man.md): the heavy charcoal coil with the flared hood that a failing mind sees, as the frames draw it
(the tale names only "the serpent-men of Valusia"; `canonLooks: false`). It is built in code, as the sheet asks: a continuous spine from
the tail's tip to the skull, the coil lying round on the ground and feeding out under the neck, the trunk reared up from it, the hood
spread on two pairs of ribs from the neck, the pale throat down its front; the tail's tip raised on its left, as the frames have it.

It shares the standing body's moves, each keyed anew on this one (serpent_man_eldritch_blows.py), and the names the game reads of both:
`jaw`, `head` and `neck` perform them, `mouth`, `eyes`, `brow` and `throat` are where they strike and loose from. No legs and no prints:
it slides. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import jointed
from rig import Skeleton
from sdf import Clay

ID = 'serpent_man_eldritch'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.65, 0.55  # the eldritch form's (data/entities/lesser.ts: its variant's size)
TRIS = (5000, 2500, 1150)  # a jointed standard enemy's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 256
SKINS = ['base']
DENSITY = {'head': 1.8, 'jaw': 1.5, 'hoodL1': 1.2, 'hoodR1': 1.2, 'hoodL2': 1.2, 'hoodR2': 1.2}

# the spine, from the tail's tip to the skull: the tip raised on its left, the broad loop on the ground, a second smaller loop laid on it,
# and the trunk reared up out of the middle of that (as the frames draw it: the coil as wide as the hood, two loops deep)
COIL = [(0.7, 0.6, 0.18), (0.72, 0.34, 0.05), (0.6, 0.18, -0.28), (0.22, 0.175, -0.56), (-0.22, 0.175, -0.56), (-0.55, 0.175, -0.3),
        (-0.6, 0.175, 0.1), (-0.36, 0.18, 0.45), (0.05, 0.185, 0.57), (0.42, 0.23, 0.36), (0.44, 0.39, -0.06), (0.08, 0.42, -0.34),
        (-0.36, 0.43, -0.1), (-0.25, 0.45, 0.24), (0.0, 0.46, 0.1)]
GIRTH = [0.03, 0.06, 0.1, 0.13, 0.15, 0.16, 0.16, 0.16, 0.16, 0.155, 0.14, 0.135, 0.13, 0.13, 0.14]  # half thickness at each point
HIPS, SPINE, CHEST, NECK, HEAD, SNOUT = (0.0, 0.46, 0.1), (0.0, 0.78, 0.07), (0.0, 1.04, 0.04), (0.0, 1.26, 0.03), (0.0, 1.46, 0.07), (0.0, 1.49, 0.32)
JAW, CHIN = (0.0, 1.42, 0.14), (0.0, 1.42, 0.3)  # (hinged under the skull, clear of the hood)
HOOD = {'1': ('chest', (0.04, 1.06, 0.0), (0.3, 1.2, -0.05)), '2': ('neck', (0.04, 1.3, 0.0), (0.42, 1.5, -0.03))}  # each rib's bone, root and tip
TAIL = [f'tail{i + 1}' for i in range(len(COIL) - 1)]  # tail1 from the coil's end under the trunk, round, to the tip


def mx(p):
    return (-p[0], p[1], p[2])


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    sk.bone('hips', 'root', HIPS, SPINE, kin=('tail2',))  # (the trunk's foot grows out of the upper loop it rises from)
    sk.bone('spine', 'hips', SPINE, CHEST)
    sk.bone('chest', 'spine', CHEST, NECK)
    sk.bone('neck', 'chest', NECK, HEAD)
    sk.bone('head', 'neck', HEAD, SNOUT)
    sk.bone('jaw', 'head', JAW, CHIN)
    for k, (up, a, b) in HOOD.items():
        sk.bone('hoodL' + k, up, a, b)
        sk.bone('hoodR' + k, up, mx(a), mx(b))
    pts = COIL[::-1]  # (from under the trunk out to the tip)
    for i, name in enumerate(TAIL):
        sk.bone(name, 'root' if i == 0 else TAIL[i - 1], pts[i], pts[i + 1])
    return sk


def clay() -> Clay:
    c = Clay()
    pts, girth = COIL[::-1], GIRTH[::-1]
    for i, name in enumerate(TAIL):  # the coil, thick under the trunk, thinning to the raised tip; a little flat on the ground
        c.cone(name, pts[i], pts[i + 1], girth[i], girth[i + 1], k=0.04, squash=(1.0, 0.85), across=(0.0, 1.0, 0.0))
    c.cone('hips', HIPS, SPINE, 0.14, 0.13, k=0.05)  # the trunk reared up out of it
    c.cone('spine', SPINE, CHEST, 0.13, 0.11, k=0.05)
    c.cone('chest', CHEST, NECK, 0.11, 0.09, k=0.04)
    c.cone('neck', NECK, (0.0, 1.44, 0.07), 0.085, 0.075, k=0.03)
    for s, f in (('L', lambda p: p), ('R', mx)):  # the hood: a broad thin fold either side, spread on its ribs, widest beside the skull
        c.ball('hood' + s + '1', f((0.15, 1.15, -0.035)), (0.15, 0.17, 0.028), k=0.03)  # (2026-12-18: it was widest low and 0.38 m
        c.ball('hood' + s + '2', f((0.22, 1.4, -0.025)), (0.22, 0.2, 0.028), k=0.03)  # across, and read from before as a ruff)
    c.ball('neck', (0.0, 1.42, -0.04), (0.14, 0.19, 0.03), k=0.03)  # the hood's middle behind the neck: one fold, not two lobes
    c.ball('head', (0.0, 1.5, 0.17), (0.085, 0.06, 0.15), k=0.03)  # the long flat skull
    c.ball('head', (0.0, 1.535, 0.13), (0.07, 0.04, 0.075), k=0.02)  # the brow
    c.cone('jaw', JAW, CHIN, 0.05, 0.025, k=0.02, squash=(1.0, 0.6), across=(1.0, 0.0, 0.0))
    return c


ANCHORS = {  # a named point on a bone, in the rest pose: the names the standing body's moves read (serpent_man.py)
    'eyeL': ('head', (0.06, 1.525, 0.24)), 'eyeR': ('head', (-0.06, 1.525, 0.24)),
    'eyes': ('head', (0.0, 1.53, 0.27)), 'brow': ('head', (0.0, 1.57, 0.14)), 'muzzle': ('head', (0.0, 1.49, 0.31)),
    'mouth': ('jaw', (0.0, 1.42, 0.27)), 'throat': ('neck', (0.0, 1.28, 0.1)),
    'tailTip': (TAIL[-1], COIL[0]),
}
STRIKES = {'valusia_nip': ('mouth', 'muzzle'), 'valusia_butt': ('brow', 'muzzle'), 'valusia_weave': ('throat', 'mouth', 'muzzle'),
           'valusia_weave_2': ('mouth', 'muzzle')}
LOOSES = {}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger', 'evade': 'run'}

PARTS = {
    'coil': ['root', 'hips', *TAIL[:-3]],  # the coil holds the root and the trunk's foot: the reared trunk hangs from it, one root
    'body': ['spine', 'chest'],
    'neck': ['neck', 'hoodL1', 'hoodL2', 'hoodR1', 'hoodR2'],  # (the hood's lower ribs on the chest, its upper on the neck)
    'head': ['head'],
    'jaw': ['jaw'],
    'tail': TAIL[-3:],
}
SEVER = {'neck': 'kill', 'jaw': 'kill', 'tail': 'kill'}  # the sheet: the serpent's head or its tail on the killing cut; the jaw across the face

CHAINS = []
FOLLOW = [(('chest', 'neck', 'head'), 3, 0.5), (tuple(TAIL[-5:]), 2, 0.6)]  # the head behind the trunk's turn; the tail behind itself

_LIMBS = {}


def limbs(sk) -> jointed.Limbed:
    if id(sk) not in _LIMBS:
        _LIMBS[id(sk)] = jointed.Limbed(sk, trunk=['hips', 'spine', 'chest', 'neck', 'head'], arms={}, legs={},
                                        free=['jaw', 'hoodL1', 'hoodL2', 'hoodR1', 'hoodR2', *TAIL])
    return _LIMBS[id(sk)]


CARRY = {}


def solve(sk, ch):
    return limbs(sk).solve(sk, ch)


def base(sk, mod=None, hang=True):
    """The carried pose: the rest pose, reared up out of its coil, the hood spread."""
    return limbs(sk).rest()


def clips(sk):
    import sys
    import serpent_man_eldritch_clips
    return serpent_man_eldritch_clips.clips(sk, sys.modules[__name__])
