"""
The Exham troglodyte's rig at its extremes, before its clips are keyed (docs/CREATURE_MODELS.md, "What the ghoul's faults taught":
every rig posed so, no hard edge of weight at a bend): its own list, for a body whose rest is on all fours (biped.extremes is an upright
body's). `check.py exham_troglodyte --clip extremes --frames 0,1,..` draws them.
"""

from __future__ import annotations

import numpy as np

from keykit import Clip

EXTREMES = ('carried on all fours', 'reared up on its knees, the arms raised before it', 'both hands thrown forward to seize',
            'a hand thrown underhand', 'crouched flat, the belly on the ground', 'a hind leg drawn up under it', 'a hind leg thrust back',
            'the trunk twisted, a hand across', 'the head turned and the jaw wide', 'fallen on its side')


def extremes(mod, sk):
    b = mod.base(sk)
    hl, hr, fl, fr = (np.asarray(b[k], float) for k in ('handL', 'handR', 'footL', 'footR'))
    rest = dict(hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0),
                handL=hl, handR=hr, footL=fl, footR=fr, curlL=b['curlL'], curlR=b['curlR'], wristL=b['wristL'], wristR=b['wristR'],
                elbowL=b['elbowL'], elbowR=b['elbowR'], kneeL=b['kneeL'], kneeR=b['kneeR'], footL_rot=b['footL_rot'], footR_rot=b['footR_rot'])
    reared = dict(rest, hips=(0.0, -0.12, -0.12), hips_rot=(-58, 0, 0), spine=(-10, 0, 0), chest=(-8, 0, 0), neck=(30, 0, 0), head=(30, 0, 0),
                  kneeL=(0.6, 0.0, 1.0), kneeR=(-0.6, 0.0, 1.0), footL_rot=(30, 6, 0), footR_rot=(30, -4, 0))
    poses = [
        rest,
        dict(reared, handL=np.array([0.24, 1.25, 0.36]), handR=np.array([-0.24, 1.25, 0.36]), curlL=(30,), curlR=(30,), wristL=(0, 0, 0), wristR=(0, 0, 0),
             elbowL=(0.8, -0.2, -0.4), elbowR=(-0.8, -0.2, -0.4)),
        dict(rest, hips=(0.0, 0.0, 0.1), chest=(-12, 0, 0), neck=(4, 0, 0), handL=np.array([0.2, 0.62, 0.75]), handR=np.array([-0.2, 0.62, 0.75]),
             curlL=(20,), curlR=(20,), wristL=(0, 0, 0), wristR=(0, 0, 0), elbowL=(0.8, 0.0, -0.5), elbowR=(-0.8, 0.0, -0.5)),
        dict(rest, hips_rot=(-14, -10, 0), chest=(-10, -14, 0), handR=np.array([-0.18, 0.85, 0.6]), curlR=(50,), wristR=(-30, 0, 0), elbowR=(-0.8, -0.3, -0.4)),
        dict(rest, hips=(0.0, -0.22, 0.0), hips_rot=(4, 0, 0), chest=(4, 0, 0), neck=(-14, 0, 0), head=(-12, 0, 0), kneeL=(0.9, 0.0, 0.5), kneeR=(-0.9, 0.0, 0.5),
             elbowL=(1.0, 0.0, -0.2), elbowR=(-1.0, 0.0, -0.2)),
        dict(rest, footL=fl + [0.0, 0.22, 0.24], footL_rot=(-20, 6, 0), hips_rot=(0, 0, 4)),
        dict(rest, footR=fr + [0.0, 0.18, -0.36], footR_rot=(50, -4, 0), hips_rot=(0, 0, -4)),
        dict(rest, spine=(0, 16, 6), chest=(0, 22, 8), neck=(0, 10, 0), head=(0, 12, 0), handR=np.array([0.05, 0.25, 0.42]), curlR=(30,), elbowR=(-0.4, 0.2, -1.0)),
        dict(rest, neck=(-16, -30, 6), head=(-18, -40, 14), jaw=(34, 0, 0)),
        dict(rest, hips=(0.25, -0.5, 0.0), hips_rot=(0, 0, 84), spine=(0, 0, 4), chest=(0, 0, 6), neck=(0, 0, -20), head=(0, 0, -20), jaw=(20, 0, 0),
             handL=np.array([0.7, 0.5, 0.3]), handR=np.array([0.55, 0.12, 0.42]), footL=np.array([0.75, 0.3, -0.45]), footR=np.array([0.45, 0.06, -0.5]),
             curlL=(40,), curlR=(40,), wristL=(0, 0, 0), wristR=(0, 0, 0)),
    ]
    c = Clip('extremes', len(poses), base=b)
    for f, keys in enumerate(poses):
        c.key(f, ease='hold', **keys)
    return c
