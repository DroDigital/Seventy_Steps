"""
Nyarlathotep, the Black Pharaoh ("a tall, slim figure with the young face of an antique Pharaoh, gay with prismatic robes and crowned with a golden pshent
that glowed with inherent light"): the skeleton of the first of his two bodies and what the game reads of it. Sheet: docs/creature_models/nyarlathotep.md,
table docs/CREATURE_REVIEWS.md §82 (Phase 20e). The other is nyarlathotep_eldritch.py.

Every piece of him was generated with Tripo AI, each apart (the sheet has the tasks); nyarlathotep_pieces.py cuts and lays them, nyarlathotep_rig.py has the
bones and what carries each point, nyarlathotep_pose.py how he is posed, _kit.py what his clips are keyed with, _ways.py, _shows.py and _change.py the clips,
_face.py what his face does, _paint.py the page, _veil.py and _screen.py the light in his robe. A biped (biped.py); his left is +x, he faces +z; metres.
"""

from __future__ import annotations

import sys

import numpy as np

import biped
import drape
import nyarlathotep_hands as hands
import nyarlathotep_pieces as at
import nyarlathotep_rig as rig_
import nyarlathotep_veil as veil
import shells
import tripo
from nyarlathotep_face import MORPHS  # noqa: F401
from rig import Skeleton

ID, PLAN, KIND = 'nyarlathotep', 'jointed', 'horror'
HEIGHT, RADIUS = 2.34, 0.468  # data/bodies.ts
OVER = 0.24  # his crown
TRIS = (17000, 8200, 3500)
PAGE = 1024
VEIL_PAGE, FORM = veil.PAGE, veil.FORM
OWN_MATTER = True
SKINS = ['base']
VIEW = (3.3, (0.0, 1.30, 0.0))
KEYED = ('ways', 'shows', 'change')  # the files his clips are in (nyarlathotep_<name>.py)
J = rig_.J
_FINGERS = lambda s: [f'{b}{s}' for f in hands.FINGERS.values() for b in f]  # noqa: E731
DENSITY = {
    'mask': 2.5, 'nape': 0.9, 'neck': 1.0, 'pshent': 1.25, 'instrument': 1.2, 'works': 1.25, **{b: 0.92 for b in ('hips', 'spine', 'chest', 'clavL', 'clavR', 'armL', 'armR')},
    **{b: 1.25 for s in 'LR' for b in ('fore' + s, 'hand' + s, *_FINGERS(s))}, **{b: 0.82 for b in (*drape.BONES, *rig_.CURT)}, **{b: 0.85 for b in rig_.SLEEVES},
}


def skeleton():
    return shells.skin(biped.skeleton(J, extra=rig_.bones), rig_.LAID)


body, few, twins, lighter = rig_.LAID.body, rig_.LAID.few, rig_.LAID.twins, rig_.LAID.lighter
LEGS = tuple(b + s for s in 'LR' for b in ('thigh', 'shin', 'foot', 'toe'))
_BARE = ('root', 'jaw', 'head', 'screen', *LEGS, *(d + s for d in biped.DIGITS for s in 'LR'), *rig_.CURT, *rig_.SLEEVES, *(f'{f}3{s}' for f in hands.FINGERS for s in 'LR'))


def clay():
    """A capsule about what each bone holds of him (build.py reads them as its parts' capsules); and his legs, that nobody sees, for the cloth to know of."""
    sk = skeleton()
    c = tripo.clay(sk, sk.body, skip=_BARE)
    for s in 'LR':
        f = lambda k, s=s: biped.side(J[k], s)  # noqa: E731
        c.cone('thigh' + s, f('thigh'), f('knee'), 0.075, 0.055)
        c.cone('shin' + s, f('knee'), f('ankle'), 0.055, 0.042)
        c.cone('foot' + s, f('ankle'), f('ball'), 0.042, 0.034)
        c.cone('toe' + s, f('ball'), f('toe'), 0.032, 0.026)
    return c


def ribbons(sk):
    return veil.ribbons(sk)


def veil_capsules(sk):
    return veil.capsules(sk)


# --- what the game reads ---


def _at(p):
    return tuple(float(round(v, 4)) for v in p)


_HEAD = lambda *p: _at(at.head_place(np.array([p]))[0])  # noqa: E731
_IN = _at(rig_.HOLD + rig_.STAFF * (0.74 - at.GRIP) * at.ROD)  # the middle of the glass
_PALM = at.arm_place(np.array([(0.030, 0.760, 0.040)]))[0]
ANCHORS = {  # a named point on a bone, in the rest pose
    'instrument': ('works', _IN), 'eyes': ('mask', _HEAD(0.0, 0.635, 0.30)), 'crown': ('pshent', _at(at.BROW + [0.0, 0.30, -0.12])),
    'hand_l': ('handL', _at(_PALM)), 'hand_r': ('handR', _at(_PALM * [-1.0, 1.0, 1.0])), 'mouth': ('mask', _HEAD(0.0, 0.39, 0.32)), 'muzzle': ('mask', _HEAD(0.0, 0.50, 0.37)),
    'screen': ('screen', _at(rig_.SCREEN + [0.0, 0.10, 0.02])), 'heart': ('chest', (0.0, 1.62, 0.10)), 'hem': ('hips', (0.0, 0.06, 0.0)), **{'foot' + s: ('foot' + s, _at(np.array(rig_.J['ball']) * [k, 0.0, 1.0])) for s, k in (('L', 1.0), ('R', -1.0))}, 'collar': ('chest', (0.0, 1.80, 0.02)),
}
PARTS = {
    'robe': ['root', 'hips', 'spine', 'chest', 'clavL', 'clavR'], 'skirt': [*drape.BONES], 'curtain': [*rig_.CURT], 'sleeves': ['armL', 'armR', *rig_.SLEEVES],
    'head': ['neck', 'head', 'jaw', 'mask', 'nape'], 'crown': ['pshent'], 'instrument': ['instrument', 'works'], 'screen': ['screen'],
    'armL': ['foreL'], 'armR': ['foreR'], 'handL': ['handL', *(d + 'L' for d in biped.DIGITS), *_FINGERS('L')], 'handR': ['handR', *(d + 'R' for d in biped.DIGITS), *_FINGERS('R')],
    'legs': [*LEGS],
}
CLOTH = ('skirt', 'curtain', 'sleeves')  # what a limb may press (selfhit.py)
LOOSE_PARTS = ('skirt', 'curtain', 'sleeves', 'instrument', 'crown', 'legs')  # cloth lies on itself, and what he holds lies in his fist
SEVER = {}  # (his fall is his own, data/bossDeathsDeep.ts: nothing parts him)
SCALES = [b for names in PARTS.values() for b in names if b not in ('root', 'jaw', *LEGS)]  # (he can be drawn small, all of him: nyarlathotep_pose.py's `size`)
STRIKES = {}  # he shows things, and touches nobody
LOOSES = {}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}
STAGES = {'phase@1': (0, 1), 'phase': (1, 1), 'arrive': (0, 0), 'summon': (0, 0), 'nyar_instruments': (0, 0), 'nyar_sparks': (0, 0),
          'nyar_fan': (1, 1), 'nyar_fan_2': (1, 1), 'nyar_eye': (1, 1), 'nyar_screen': (1, 1), 'nyar_dream': (1, 1)}
ADRIFT = {'clip': 'drift', 'rates': {'nyar_instruments': 5.0, 'nyar_sparks': 6.0, 'nyar_fan': 4.0, 'summon': 3.0}}  # what he holds goes on turning, whatever he does
_ROWS = [(y, *rig_.outline(y)[:2]) for y in (1.255, 0.95, 0.65, 0.35, 0.012)]
DRAPE = {**drape.record(_ROWS, 0.0, stiff=46.0, weight=0.9, sway=(0.25, 0.10), stretch=0.3), 'hems': [[round(float(v), 5) for v in low] for _, _, low in rig_.TAILS]}
CHAINS = [{'bones': [f'slv{a}{s}2'], 'stiff': 60.0, 'damp': 9.0, 'weight': 0.35, 'sway': [0.4, 0.12]} for s in 'LR' for a in 'ab']
CADENCE = 1.15
RUN = (2.4, 3.6)
_POSED, _CLIPS = {}, []


def capsules(sk):
    return {f'slv{a}{s}2': [_at(rig_.sleeve_line(a, s)[1]), _at(rig_.sleeve_line(a, s)[2]), 0.05] for s in 'LR' for a in 'ab'}


def poser(sk):
    if id(sk) not in _POSED:
        import nyarlathotep_pose
        _POSED[id(sk)] = nyarlathotep_pose.Poser(sk)
    return _POSED[id(sk)]


def solve(sk, ch):
    return poser(sk).solve(ch)


def base(sk=None, mod=None, hang=True):
    import nyarlathotep_kit
    return nyarlathotep_kit.rest()


def paint(*a):
    import nyarlathotep_paint
    return nyarlathotep_paint.paint(*a)


def clips(sk):
    if not _CLIPS:
        import importlib
        for name in KEYED:
            _CLIPS.extend(importlib.import_module(f'nyarlathotep_{name}').clips(sk, sys.modules[__name__]))
    return list(_CLIPS)
