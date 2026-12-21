"""
The zoog struck off its balance, and its fall (docs/creature_models/zoog.md). Staggered, it is knocked back onto its haunch, the hands
flung up off the ground and the head shaken, the crest flat, and it scrambles square again. Its death, as the sheet asks: it shudders,
the arms give and it tips over onto its left side, and curls there, the hands drawn in to the chest, the hind legs drawn up and the head
tucked down over them. None of it is in the tale: invented to fit.
"""

from __future__ import annotations

import numpy as np

from keykit import Clip
from rig import euler, qmat, qmul, qrot

from zoog import J
from zoog_clips import GAME, rest


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk)
    c = Clip('stagger', f, base=b)
    r = rest(b)
    hl, hr = np.asarray(r['handL']), np.asarray(r['handR'])
    c.key(0, **r)
    back = dict(r, hips=(0.0, 0.01, -0.06), hips_rot=(-16, 5, 3), spine=(-4, 0, 0), chest=(-4, 3, 0), neck=(-8, 6, 0), head=(-12, 10, 6),
                jaw=(18, 0, 0), crest=(18, 0, 0), throat=(6, 0, 0), handL=hl + [-0.02, 0.12, -0.03], handR=hr + [0.03, 0.08, -0.05],
                handL_rot=(-30, 0, 10), handR_rot=(-20, 0, -10))
    c.key(6, ease='out', **back)  # thrown back on its haunch, the hands up off the ground
    c.key(12, ease='smooth', **dict(back, hips_rot=(-12, -3, -2), neck=(-6, -8, 0), head=(-8, -12, -6), jaw=(10, 0, 0),
                                    handL=hl + [0.0, 0.05, -0.02], handR=hr + [0.0, 0.1, -0.02]))  # the head shaken
    c.key(18, ease='smooth', **dict(r, hips=(0.0, -0.02, -0.03), hips_rot=(4, 0, 0), neck=(4, 4, 0), head=(0, 6, 2), crest=(10, 0, 0),
                                    jaw=(6, 0, 0), handL=hl + [0.0, 0.0, -0.02], handR=hr + [0.0, 0.03, 0.0], handR_rot=(20, 0, 0)))
    c.key(24, ease='smooth', **dict(r, hips=(0.0, -0.01, 0.0), crest=(4, 0, 0), handL=hl + [0.0, 0.0, -0.02]))  # scrambled square
    c.key(f, ease='smooth', **r)
    c.plant('footL', 0, f)
    c.plant('footR', 0, f)
    c.plant('handL', 18, f)
    c.plant('handR', 24, f)
    return c


def _yxz(q):
    """A turn as the solver's Euler angles (rig.euler: yaw, then pitch, then roll), degrees."""
    m = qmat(q)
    return (float(np.degrees(np.arcsin(-np.clip(m[1][2], -1.0, 1.0)))), float(np.degrees(np.arctan2(m[0][2], m[2][2]))),
            float(np.degrees(np.arctan2(m[1][0], m[1][1]))))


FOLD = {'elbowL': (0.2, -0.6, -0.7), 'elbowR': (-0.2, -0.6, -0.7), 'kneeL': (0.05, 0.1, 1.0), 'kneeR': (-0.3, -0.2, 1.0)}  # curled: the elbows
# back along the flank, the knees forward to the chest


def _lying(mod, r, hips, turn, limbs, curl=0.0, fold=0.0):
    """A pose of the body turned over by `turn` (pitch, yaw, roll) about its hips, set `hips` from where they rest: each limb's target
    {limb: (place, its own pitch[, its turn on the ground])} given as it would lie on the body standing, carried round with it, and the elbows and knees turned
    with it, so that the limbs hold their fold as the body goes over."""
    root = np.asarray(J['hips'], float)
    at = root + np.asarray(hips, float)
    q = euler(*turn)
    out = dict(r, hips=np.asarray(hips, float), hips_rot=np.asarray(turn, float), spine=(6 + 0.6 * curl, 0, 0), chest=(6 + 0.6 * curl, 0, 0),
               neck=(8 + curl, 0, 0), head=(6 + curl, 0, 0))
    for limb, (place, pitch, *flat) in limbs.items():
        out[limb] = at + qrot(q, np.asarray(place, float) - root)
        out[limb + '_rot'] = flat[0] if flat else _yxz(qmul(q, euler(pitch, 0.0, 0.0)))  # (or laid on the ground as given)
    for k, v in FOLD.items():
        pole = np.asarray(r[k], float) / np.linalg.norm(r[k])
        out[k] = qrot(q, pole + (np.asarray(v, float) / np.linalg.norm(v) - pole) * fold)
    return out


def death(sk, mod):
    """It shudders, the crest up and the jaw open; the arms give and it sags to its left; it goes over onto its left side, the left
    hand slipping forward under its chin and the right drawn up; then it curls there, the head tucked down to the belly, the hind legs
    drawn up and the right hand in to the chest, and is still."""
    f = GAME['moves']['death']['frames']
    b = mod.base(sk)
    c = Clip('death', f, base=b)
    r = rest(b)
    hl, hr, fl, fr = (np.asarray(r[k]) for k in ('handL', 'handR', 'footL', 'footR'))
    c.key(0, **r)
    c.key(6, ease='out', **dict(r, hips=(0.0, 0.0, -0.02), hips_rot=(-6, 0, 0), neck=(-10, 0, 0), head=(-10, 0, 0), jaw=(22, 0, 0),
                                crest=(-20, 0, 0), throat=(10, 0, 0)))  # the shudder
    give = dict(r, hips=(0.01, -0.05, 0.01), hips_rot=(6, 0, -8), chest=(6, 0, -3), neck=(6, 0, 0), head=(6, 0, -4), jaw=(14, 0, 0),
                crest=(10, 0, 0), handL=hl + [0.01, 0.0, 0.0], handR=hr + [0.0, 0.0, 0.0])
    c.key(18, ease='smooth', **give)  # the arms give, it sags to its left
    over = _lying(mod, r, (0.02, 0.01, 0.0), (6, 0, -50), {  # (the hips ride up over the flank it rolls onto)
        'handL': ((0.1, 0.19, 0.24), -10), 'handR': ((-0.17, 0.1, 0.2), 30),  # (the left limbs drawn up the flank going under: kept above
        'footL': ((0.06, 0.14, 0.0), 10), 'footR': ((-0.085, 0.08, 0.02), 20)}, curl=4, fold=0.25)  # the ground as it rolls onto them)
    c.key(30, ease='in', **dict(over, jaw=(10, 0, 0), crest=(10, 0, 0)))  # going over onto its left side
    lie = {'handL': ((0.03, 0.15, 0.25), 30, (0, 20, -65)), 'handR': ((-0.08, 0.16, 0.2), 20), 'footL': ((0.07, 0.09, 0.02), 20, (0, 0, -15)),
           'footR': ((-0.075, 0.11, 0.05), 30)}
    side = _lying(mod, r, (0.0, -0.02, 0.0), (6, 0, -86), lie, curl=8, fold=1.0)
    c.key(38, ease='out', **dict(side, jaw=(16, 0, 0), crest=(12, 0, 0), throat=(4, 0, 0)))  # on its side
    lie['handR'] = ((-0.06, 0.18, 0.18), 25)
    lie['footR'] = ((-0.07, 0.12, 0.07), 35)
    curl = _lying(mod, r, (0.0, -0.02, 0.0), (8, 0, -86), lie, curl=18, fold=1.0)
    c.key(56, ease='smooth', **dict(curl, jaw=(10, 0, 0), crest=(18, 0, 0)))  # curled: the head tucked, the legs drawn up
    still = dict(curl, jaw=(6, 0, 0), crest=(20, 0, 0), throat=(2, 0, 0))
    c.key(70, ease='smooth', **still)
    c.key(f, ease='hold', **still)
    c.plant('footL', 0, 18)
    c.plant('footR', 0, 18)
    return c


def made():
    return (stagger, death)
