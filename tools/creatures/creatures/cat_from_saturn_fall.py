"""
The cat from Saturn struck off its balance, and its fall (docs/creature_models/cat_from_saturn.md). Staggered, it is knocked back off
its forepaws onto its haunches, the head snapped up and away, the ears flat and the tail flung up; it comes down onto its forepaws again
and shakes its head as a cat shakes off a blow. Its death: struck, it arches with the jaw wide; the legs give, and it goes over onto its
right side, the forelegs stretched before it and the hind drawn up a little, the head laid down along the ground and the tail lying
out behind, its tip twitching once and still. None of it is in the tale: invented to fit.
"""

from __future__ import annotations

import numpy as np

from keykit import Clip
from rig import euler, qmat, qmul, qrot

from cat_from_saturn import J
from cat_from_saturn_clips import CONTACTS, GAME, ears, rest


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk)
    c = Clip('stagger', f, base=b)
    r = rest(b)
    hl, hr = r['handL'], r['handR']
    c.key(0, **r)
    back = dict(r, hips=(0.0, -0.03, -0.06), hips_rot=(-16, 5, -3), spine=(-3, 0, 0), chest=(-3, 4, 2), neck=(-14, 8, 0),
                head=(-10, 10, 8), jaw=(30, 0, 0), **ears(back=34, flat=24), tail1=(48, 0, 10), tail2=(16, 0, 6), tail4=(10, 0, 0),
                handL=hl + [0.0, 0.1, -0.02], handR=hr + [0.0, 0.13, 0.0], handL_rot=(36, 0, 0), handR_rot=(44, 0, 0))
    c.key(5, ease='out', **back)  # thrown back onto its haunches, the forepaws up off the ground
    c.key(11, ease='smooth', **dict(back, hips_rot=(-14, 8, -4), neck=(-10, 12, 0), head=(-8, 14, 8), jaw=(20, 0, 0),
                                    handL=hl + [0.0, 0.07, 0.0], handR=hr + [0.0, 0.09, 0.01]))
    down = dict(r, hips=(0.0, -0.035, 0.0), hips_rot=(5, 0, 0), chest=(3, 0, 0), neck=(6, -4, 0), head=(4, -6, 0), jaw=(8, 0, 0),
                **ears(back=16, flat=10), tail1=(30, 0, 0), handL=hl, handR=hr + [0.0, 0.0, 0.03],
                handL_rot=(0, 0, 0), handR_rot=(0, 0, 0))
    c.key(17, ease='in', **down)  # down on its forepaws again
    c.key(21, ease='smooth', **dict(down, neck=(6, 6, 0), head=(4, 10, 22)))  # it shakes its head
    c.key(24, ease='smooth', **dict(down, neck=(6, -5, 0), head=(4, -8, -20)))
    c.key(27, ease='smooth', **dict(down, neck=(5, 3, 0), head=(3, 4, 8), tail1=(20, 0, 0)))
    c.key(f, ease='smooth', **dict(r, handL=hl + [0.0, 0.0, 0.0], handR=hr))
    c.key(f - 4, ease='smooth', handL=hl, handR=hr + [0.0, 0.02, -0.015])  # the right forepaw set back under it
    c.plant('footL', 0, f)
    c.plant('footR', 0, f)
    c.plant('handL', 18, f)
    c.plant('handR', 18, f - 6)

    def lash(fr, ch):  # the tail lashes as it recovers
        if 4 < fr < f:
            k = min(1.0, (fr - 4) / 4.0, (f - fr) / 6.0)
            for i in range(3, 8):
                ch.add(f'tail{i}', (0.0, 0.0, 9.0 * k * np.sin(fr / 3.0 - 0.8 * i)))
    c.layer(lash)
    return c


def _yxz(q):
    """A turn as the solver's Euler angles (rig.euler: yaw, then pitch, then roll), degrees."""
    m = qmat(q)
    return (float(np.degrees(np.arcsin(-np.clip(m[1][2], -1.0, 1.0)))), float(np.degrees(np.arctan2(m[0][2], m[2][2]))),
            float(np.degrees(np.arctan2(m[1][0], m[1][1]))))


def _lying(r, hips, turn, limbs, curl=0.0):
    """A pose of the body turned over by `turn` (pitch, yaw, roll) about its hips, set `hips` from where they rest: each limb's target
    {limb: (place, its own pitch)} given as it would lie on the body standing, carried round with it, the elbows and the knees turned
    with it so the limbs keep their fold as the body goes over (the hind cannons laid along the ground: their lean is the model's)."""
    root = np.asarray(J['hips'], float)
    at = root + np.asarray(hips, float)
    q = euler(*turn)
    out = dict(r, hips=np.asarray(hips, float), hips_rot=np.asarray(turn, float), spine=(3 + 0.5 * curl, 0, 0), chest=(3 + 0.5 * curl, 0, 0))
    for limb, (place, pitch) in limbs.items():
        out[limb] = at + qrot(q, np.asarray(place, float) - root)
        out[limb + '_rot'] = _yxz(qmul(q, euler(pitch, 0.0, 0.0)))
    for k in ('elbowL', 'elbowR', 'kneeL', 'kneeR'):
        out[k] = qrot(q, np.asarray(r[k], float))
    return out


def death(sk, mod):
    """Struck, it arches with the jaw wide and the ears flat; the legs give, the forelegs first, and it sags to its right; it goes over
    onto its right side, the forelegs stretched before it, the hind drawn up a little, the head laid down; the tail's tip twitches once
    and it is still."""
    f = GAME['moves']['death']['frames']
    b = mod.base(sk)
    c = Clip('death', f, base=b)
    r = rest(b)
    hl, hr = r['handL'], r['handR']
    c.key(0, **r)
    struck = dict(r, hips=(0.0, 0.01, -0.03), hips_rot=(-8, 0, 0), spine=(-4, 0, 0), chest=(4, 0, 0), neck=(-26, 0, 0), head=(-14, 0, 0),
                  jaw=(40, 0, 0), **ears(back=36, flat=26), tail1=(56, 0, 0), tail2=(10, 0, 0))
    c.key(8, ease='out', **struck)
    c.key(14, ease='smooth', **dict(struck, neck=(-20, -4, 0), jaw=(30, 0, 0)))
    give = dict(r, hips=(-0.02, -0.11, 0.0), hips_rot=(8, 0, 8), chest=(8, 0, 4), neck=(8, -6, 0), head=(10, -6, 6), jaw=(18, 0, 0),
                **ears(back=20, flat=14), tail1=(24, 0, 0), handL=hl + [0.0, 0.0, 0.06], handR=hr + [-0.02, 0.0, 0.08],
                handL_rot=(-20, 0, 0), handR_rot=(-24, 0, 0), metaL=(55,), metaR=(58,))
    c.key(24, ease='in', **give)  # the forelegs give, it sinks and sags to its right
    lie = {'handL': ((0.07, 0.11, 0.42), -40), 'handR': ((-0.05, 0.06, 0.45), -50),
           'footL': ((0.11, 0.11, -0.02), 30), 'footR': ((-0.08, 0.07, 0.0), 40)}
    over = _lying(r, (0.0, -0.17, 0.02), (4, 0, 48), lie, curl=4)
    c.key(34, ease='in', **dict(over, neck=(10, -8, 0), head=(8, -6, 0), jaw=(14, 0, 0), metaL=(70,), metaR=(72,),
                                **ears(back=16, flat=10), tail1=(30, 0, 0)))  # going over onto its right side
    side = _lying(r, (0.0, -0.285, 0.02), (4, 0, 84), lie, curl=6)
    down = dict(side, neck=(6, -22, 0), head=(4, -12, 0), jaw=(10, 0, 0), metaL=(86,), metaR=(86,), **ears(back=14, flat=6),
                tail1=(70, 0, 0), tail2=(10, 0, 0), tail3=(6, 0, 0))
    c.key(44, ease='out', **down)  # down on its side, the tail laid out behind
    c.key(50, ease='smooth', **dict(down, hips=(0.0, -0.28, 0.02), neck=(5, -26, 0), head=(3, -14, 0)))
    c.key(62, ease='smooth', **dict(down, jaw=(8, 0, 0)))
    c.key(f, ease='hold', **dict(down, jaw=(8, 0, 0)))
    c.key(54, ease='smooth', tail6=(0, 0, 0), tail7=(0, 0, 0))
    c.key(58, ease='out', tail6=(0, 0, 22), tail7=(0, 0, 18))  # the tip twitches once
    c.key(64, ease='smooth', tail6=(0, 0, 0), tail7=(0, 0, 0))
    for limb in ('footL', 'footR'):
        c.plant(limb, 0, 14)
    return c


def made():
    return (stagger, death)
