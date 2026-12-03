"""
The reanimated corpse's stagger and its fall (docs/CREATURE_MODELS.md §8), on the game's frames for them. Reeling, it is thrown back
on its heels with its head and its arms flung up (its painted hurt's first frame) and comes down doubled forward (its second). Its
death: struck, it stiffens; its knees go from under it; it kneels a moment, swaying; it pitches onto its face and lies with its head
turned to its right, and a last spasm closes its left hand. Lying, it rests on the ground and not in it (biped.lowest), and it lies
out of its stoop (uncarried): a body on its face lies flat, not hunched.
"""

from __future__ import annotations

import numpy as np

import biped
from biped_gait import Footwork
from keykit import Channels, Clip

from reanimated_corpse_clips import GAME, uncarried

ZERO = dict(hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0))


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk)
    hl, hr = b['hangL'], b['hangR']
    c = Clip('stagger', f, base=b)
    rest = dict(ZERO, hangL=hl, hangR=hr, curlL=b['curlL'], curlR=b['curlR'], wristL=b['wristL'], wristR=b['wristR'])
    c.key(0, **rest)
    c.key(6, ease='smooth', hips=(0.0, -0.012, -0.07), hips_rot=(-6, 3, 2), spine=(-6, 0, 0), chest=(-12, 5, -3), neck=(-8, 0, 0), head=(-20, 8, -6), jaw=(24, 0, 0),
          hangL=hl + [-0.06, 0.6, 0.24], hangR=hr + [-0.2, 0.3, -0.08], curlL=(42,), curlR=(46,), wristL=(-30, 0, 0), wristR=(-14, 0, 0))  # (the left up across its face)
    c.key(12, ease='smooth', hips=(0.0, -0.035, -0.09), hips_rot=(-7, 4, 3), spine=(-7, 0, 0), chest=(-13, 7, -4), neck=(-6, 2, 0), head=(-15, 12, -8), jaw=(20, 0, 0),
          hangL=hl + [-0.04, 0.56, 0.22], hangR=hr + [-0.22, 0.28, -0.1], curlL=(36,), curlR=(40,), wristL=(-24, 0, 0), wristR=(-10, 0, 0))
    c.key(20, ease='smooth', hips=(0.0, -0.06, 0.02), hips_rot=(4, 1, 0), spine=(8, 0, 0), chest=(12, 2, 1), neck=(6, 0, 0), head=(10, 3, 6), jaw=(16, 0, 0),
          hangL=hl + [0.0, 0.03, 0.12], hangR=hr + [0.0, 0.02, 0.12], curlL=(20,), curlR=(24,), wristL=(8, 0, 0), wristR=(10, 0, 0))
    c.key(27, ease='smooth', hips=(0.0, -0.022, 0.012), hips_rot=(1, 0, 0), spine=(2, 0, 0), chest=(3, 1, 0), neck=(1, 0, 0), head=(2, 1, 2), jaw=(9, 0, 0),
          hangL=hl + [0.0, 0.0, 0.03], hangR=hr + [0.0, 0.0, 0.03], curlL=b['curlL'], curlR=b['curlR'], wristL=(2, 0, 0), wristR=(6, 0, 0))
    c.key(f, ease='smooth', **rest)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    return c


def _rested(mod, sk, base, keys, lift=0.004):
    """A lying pose's hips raised or lowered so that its lowest point rests on the ground."""
    ch = Channels({k: np.asarray(v, float) for k, v in {**base, **keys}.items()})
    low = biped.lowest(mod, sk, ch)
    out = dict(keys)
    out['hips'] = np.asarray(keys['hips'], float) + [0.0, lift - low, 0.0]
    return out


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = mod.base(sk, hang=False)  # (it falls with its arms where they go, not where they would hang)
    hl, hr = b['handL'], b['handR']
    fl, fr = b['footL'], b['footR']
    yl, yr = b['footL_rot'][1], b['footR_rot'][1]
    wl, wr = Footwork(mod.J, 'L', fl), Footwork(mod.J, 'R', fr)
    up = lambda deg: dict(footL=wl.rolled(deg, yl), footR=wr.rolled(deg * 0.94, yr), footL_rot=(deg, yl, 0), footR_rot=(deg * 0.94, yr, 0),  # noqa: E731
                          toeL=(deg,), toeR=(deg * 0.94,))  # the feet rolled up onto their balls, the toes kept on the ground
    c = Clip('death', f, base=b)
    rest = dict(ZERO, clavL=(0, 0, 0), clavR=(0, 0, 0), handL=hl, handR=hr, footL=fl, footR=fr, footL_rot=b['footL_rot'], footR_rot=b['footR_rot'], curlL=b['curlL'], curlR=b['curlR'],
                wristL=b['wristL'], wristR=b['wristR'], elbowL=b['elbowL'], elbowR=b['elbowR'], kneeL=b['kneeL'], kneeR=b['kneeR'], toeL=(0,), toeR=(0,))
    c.key(0, **rest)
    # struck: it stiffens, the head thrown back, the hands come up clenched
    c.key(6, ease='out', **dict(rest, hips=(0.0, 0.01, -0.03), chest=(-8, -4, 3), neck=(-4, 0, 0), head=(-18, -8, -4), jaw=(26, 0, 0),
                                handL=hl + [0.06, 0.14, -0.02], handR=hr + [-0.04, 0.1, 0.0], curlL=(52,), curlR=(56,)))
    # its knees go: the heels come up off the ground, the knees fall forward, and it drops onto them
    kneel = dict(rest, hips=(0.0, -0.44, 0.36), hips_rot=(10, -3, 2), spine=(8, 0, 0), chest=(12, 2, 4), neck=(0, 0, 0), head=(8, 4, 9), jaw=(10, 0, 0),
                 handL=hl + [0.0, -0.38, 0.36], handR=hr + [-0.02, -0.4, 0.38], curlL=(20,), curlR=(26,), **up(76),
                 kneeL=(0.25, -0.6, 1.0), kneeR=(-0.25, -0.6, 1.0))
    kneel = _rested(mod, sk, b, kneel)
    c.key(16, ease='in', **dict(rest, hips=(0.0, -0.2, 0.16), hips_rot=(5, -1, 1), spine=(4, 0, 0), chest=(6, 0, 3), neck=(2, 0, 0), head=(4, -2, 6), jaw=(20, 0, 0),
                                handL=hl + [0.0, -0.16, 0.16], handR=hr + [-0.02, -0.18, 0.18], curlL=(30,), curlR=(34,), **up(44),
                                kneeL=(0.3, -0.3, 1.0), kneeR=(-0.3, -0.3, 1.0)))
    c.key(24, ease='out', **kneel)
    c.key(32, ease='smooth', **dict(kneel, hips_rot=(16, -4, 4), chest=(16, 3, 6), head=(10, 6, 12)))  # swaying on its knees
    # it pitches forward over its knees onto its face, the feet left where they were, the right arm flung out past its head
    prone = dict(rest, hips=(0.0, -0.75, 0.89), hips_rot=(84, -4, 6), spine=(4, 0, -2), chest=(5, -3, -3), neck=(-12, 0, 0), head=(-30, -48, -12), jaw=(22, 0, 0),
                 handL=np.array([0.31, 0.08, 1.0]), handR=np.array([-0.36, 0.07, 1.62]), curlL=(18,), curlR=(24,), wristL=(0, 0, 0), wristR=(0, 0, 0),
                 elbowL=(0.6, 0.6, 0.2), elbowR=(-0.4, 1.0, 0.3),
                 footL=fl + [0.03, -0.005, 0.105], footR=fr + [-0.02, -0.005, 0.095], footL_rot=(140, 4, -4), footR_rot=(136, 18, 6), toeL=(10,), toeR=(14,),
                 kneeL=(0.2, -1.0, 0.1), kneeR=(-0.2, -1.0, 0.1))
    prone = _rested(mod, sk, b, uncarried(mod, prone, hips=False))
    c.key(40, ease='in', **uncarried(mod, dict(kneel, hips=np.asarray(kneel['hips']) + [0.0, -0.08, 0.24], hips_rot=(42, -3, 5), spine=(8, 0, 0), chest=(14, 0, 4), neck=(0, 0, 0),
                                head=(-4, -10, 8), handL=hl + [0.0, -0.3, 0.62], handR=hr + [-0.04, -0.2, 0.74], kneeL=(0.2, -1.0, 0.4), kneeR=(-0.2, -1.0, 0.4)), 0.5, hips=False))
    c.key(48, ease='in', **prone)
    c.key(53, ease='out', **dict(prone, hips=np.asarray(prone['hips']) + [0.0, 0.008, -0.008], hips_rot=np.asarray(prone['hips_rot']) - [1, 0, 0], head=np.asarray(prone['head']) + [4, 2, 0]))  # it settles
    c.key(58, ease='smooth', **prone)
    c.key(64, ease='smooth', **dict(prone, curlL=(60,), wristL=(-14, 0, 0)))  # a last spasm closes its left hand
    c.key(72, ease='smooth', **dict(prone, curlL=(30,)))
    c.key(f, ease='hold', **dict(prone, curlL=(30,)))
    for a in ('ballL', 'ballR'):
        c.plant(a, 0, 30)
    return c
