"""
The Crawling Chaos ("the horror of infinite shapes and evil, the blind, faceless"... "hands that are not hands"): what Nyarlathotep is from three tenths of
him on, when he has taken his face off. The skeleton of the second of his two bodies and what the game reads of it. Sheet: docs/creature_models/nyarlathotep.md,
table docs/CREATURE_REVIEWS.md §82 (Phase 20e). The first is nyarlathotep.py.

A torn wet robe five metres tall, stooped, with a hollow in it where a head would be; ten arms, none with five fingers; a hem that crawls. Every piece was
generated with Tripo AI (the sheet has the tasks): _pieces.py cuts and lays them, _rig.py has the bones and what carries each point, _pose.py the solver,
_kit.py what its clips are keyed with, _ways.py, _blows.py and _change.py the clips, _paint.py the page, _veil.py what turns in the hollow.
"""

from __future__ import annotations

import sys

import numpy as np

import drape
import nyarlathotep_eldritch_pieces as at
import nyarlathotep_eldritch_rig as rig_
import nyarlathotep_eldritch_veil as veil
import nyarlathotep_pieces as man
import shells
import tripo
from rig import Skeleton

ID, PLAN, KIND = 'nyarlathotep_eldritch', 'jointed', 'horror'
HEIGHT, RADIUS = 4.20, 1.20  # data/bodies.ts
OVER = 2.6
TRIS = (17000, 8200, 3500)
PAGE = 1024
VEIL_PAGE, FORM = veil.PAGE, veil.FORM
OWN_MATTER = True
SKINS = ['base']
VIEW = (6.6, (0.0, 2.35, 0.3))
KEYED = ('ways', 'blows', 'change')  # the files its clips are in (nyarlathotep_eldritch_<name>.py)
_ARMS = range(at.COUNT)
DENSITY = {
    'hood': 1.25, 'mask': 2.2, 'pshent': 1.0, 'lobes': 1.0, **{b: 0.62 for b in ('hips', 'spine', 'chest', *drape.BONES, *rig_.CAPES)}, 'whirl': 1.0,
    **{f'up_{k}': 0.35 for k in _ARMS}, **{f'fore_{k}': 0.9 for k in _ARMS}, **{b: 1.25 for h in rig_.HANDS for b in h}, **{b: 0.8 for c in rig_.CREEPS for b in c},
}


def skeleton():
    return shells.skin(rig_.bones(Skeleton()), rig_.LAID)


body, few, twins, lighter = rig_.LAID.body, rig_.LAID.few, rig_.LAID.twins, rig_.LAID.lighter
_BARE = ('root', 'whirl', 'lobes', *(b for h in rig_.HANDS for b in h if '2_' in b))


def clay():
    """A capsule about what each bone holds of it (build.py reads them as its parts' capsules)."""
    sk = skeleton()
    return tripo.clay(sk, sk.body, skip=_BARE)


# --- what the game reads ---


def _at(p):
    return tuple(float(round(v, 4)) for v in p)


def _anchors():
    out = {'hollow': ('hood', _at(at.HOLLOW)), 'deep': ('whirl', _at(at.DEEP)), 'rim': ('hood', _at(at.spot(at.MID, 0.985, 0.05))), 'heart': ('chest', _at(at.spot(at.MID, 0.60, 0.10))),
           'hem': ('hips', _at(at.spot(at.MID, 0.02, 0.10))), 'eyes': ('hood', _at(at.HOLLOW))}
    for k in _ARMS:
        palm = at.arm_place(np.array([(0.030, 0.745, 0.030)]), k)[0]
        out[f'palm{k}'], out[f'tip{k}'] = (f'hand_{k}', _at(palm)), (rig_.digit(k, 'mi', 2), _at(at.line(k, 'mi')[3]))
        out[f'wrist{k}'] = (f'hand_{k}', _at(rig_.arm_joints(k)[2]))
    out['hands'], out['fist'], out['hand_l'], out['hand_r'] = out['palm1'], out['palm1'], out['palm0'], out['palm1']
    out['face'] = ('mask', _at(at.on_palm(man.head_place(np.array([(0.0, 0.50, 0.30)])))[0]))
    return out


def _soles():
    """Where each of the hands it goes on bears: on the ground under the wrist, as the hand is set down."""
    import nyarlathotep_eldritch_kit as kit
    from nyarlathotep_eldritch_pose import facing
    from rig import qinv, qrot
    out = {}
    for k in kit.FLOOR:
        _, line, palm, _ = at.frame(k)
        set_down = facing(line, palm, kit.REST[k]['p'], kit.REST[k]['n'])
        out[f'sole{k}'] = (f'hand_{k}', _at(rig_.arm_joints(k)[2] + qrot(qinv(set_down), np.array([0.0, -kit.WRIST, 0.0]))))
    return out


ANCHORS = {**_anchors(), **_soles()}
PARTS = {
    'robe': ['root', 'hips', 'spine', 'chest'], 'hood': ['hood', 'whirl', 'lobes'], 'skirt': [*drape.BONES], 'cape': [*rig_.CAPES],
    **{f'arm{k}': [f'up_{k}', f'fore_{k}'] for k in _ARMS}, **{f'hand{k}': rig_.HANDS[k] for k in _ARMS},
    'creeps': [b for c in rig_.CREEPS for b in c], 'face': ['mask', 'pshent'],
}
CLOTH = ('skirt', 'cape')
LOOSE_PARTS = ('skirt', 'cape', 'creeps', 'face', 'robe', 'hood', *(f'arm{k}' for k in _ARMS))  # cloth with nobody in it, and arms that come out of holes in it: what goes through it is what it is
SEVER = {}
SCALES = [b for names in PARTS.values() for b in names if b != 'root']
STRIKES = {
    'nyar_chaos': tuple(f'tip{k}' for k in _ARMS), 'nyar_grip': ('palm0', 'palm1', 'tip0', 'tip1'),
    'nyar_maw_burst': tuple(f'palm{k}' for k in _ARMS), 'nyar_fist': ('fist', 'palm0', 'palm2', 'palm3'),
}
LOOSES = {}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}
ADRIFT = {'clip': 'drift', 'rates': {'nyar_howl': 5.0, 'nyar_maw': 7.0, 'nyar_maw_burst': 4.0, 'nyar_stars': 3.0}}  # what is in the hollow goes on turning
_ROWS = [(y, *rig_.outline(y)[:2]) for y in (1.62, 1.30, 0.95, 0.60, 0.25, 0.010)]
DRAPE = {**drape.record(_ROWS, 0.0, stiff=34.0, weight=0.9, sway=(0.5, 0.09), stretch=0.3, legs=()), 'hems': [[round(float(v), 5) for v in low] for _, _, low in rig_.TAILS]}
CHAINS = [{'bones': [f'cape{s}2'], 'stiff': 44.0, 'damp': 7.0, 'weight': 0.35, 'sway': [0.5, 0.10]} for s in 'LR']
CADENCE = 1.5
RUN = (1.9, 3.0)
_POSED, _CLIPS = {}, []


def poser(sk):
    if id(sk) not in _POSED:
        import nyarlathotep_eldritch_pose
        _POSED[id(sk)] = nyarlathotep_eldritch_pose.Poser(sk)
    return _POSED[id(sk)]


def ribbons(sk):
    return veil.ribbons(sk)


def veil_capsules(sk):
    return veil.capsules(sk)


def solve(sk, ch):
    return poser(sk).solve(ch)


def base(sk=None, mod=None, hang=True):
    import nyarlathotep_eldritch_kit
    return nyarlathotep_eldritch_kit.rest()


def paint(*a):
    import nyarlathotep_eldritch_paint
    return nyarlathotep_eldritch_paint.paint(*a)


def clips(sk):
    if not _CLIPS:
        import importlib
        for name in KEYED:
            _CLIPS.extend(importlib.import_module(f'nyarlathotep_eldritch_{name}').clips(sk, sys.modules[__name__]))
    return list(_CLIPS)
