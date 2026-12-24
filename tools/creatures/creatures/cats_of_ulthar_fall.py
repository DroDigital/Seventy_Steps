"""
The old general struck off his balance, and his death (docs/creature_models/cats_of_ulthar.md). Staggered, his forepaws go from under him and his chin
all but meets the ground; he gets them back one at a time, his ears flat, and shakes his head. Dying, he does what an old cat does: he turns half
round where he stands, looking for the place, lets himself down on his haunches and then his elbows, and curls, his tail brought round over his nose, his
head laid on it last, as if asleep. Invented to fit.
"""

from __future__ import annotations

import numpy as np

from keykit import Clip

from cats_of_ulthar_blows import but, home
from cats_of_ulthar_pose import CONTACTS, ERECT, FLAT, GAME, LASHED, LOW, ROUND, ears, lag, rest, tail, whiskers


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    r = rest(mod, sk)
    c = Clip('stagger', f, base=dict(mod.base(sk), **{k: r[k] for k in ('tailup', 'tailto')}))
    c.key(0, **r)
    splay = {'handL': r['handL'] + [0.075, 0.0, 0.050], 'handR': r['handR'] + [-0.055, 0.0, 0.085]}
    down = dict(r, hips=(0.006, -0.016, -0.030), hips_rot=(14, 4, 3), loin=(3, 0, 0), spine=(3, 0, 0), chest=(6, 5, 4), neck=(10, 8, 0), head=(-14, 8, 12), jaw=(18, 0, 0),
                morph_bristle=(0.9,), handL_rot=(0, 18, 0), handR_rot=(0, -14, 0), **splay, **FLAT, **tail(ERECT, up=-10, curl=40))
    c.key(6, ease='out', **down)
    c.key(11, ease='smooth', **dict(down, hips=(-0.006, -0.022, -0.026), hips_rot=(14, -3, -3), neck=(14, -8, 0), head=(-12, -8, -10), jaw=(8, 0, 0), **tail(LASHED, up=30, to=-20)))
    c.key(18, ease='smooth', **but(dict(down, hips=(0.0, -0.030, -0.010), hips_rot=(8, 0, 0), neck=(2, 0, 0), head=(-2, 0, 0), jaw=(0, 0, 0), **tail(LASHED, up=20)), 'hand'))
    for k, fr in enumerate((21, 24, 27)):
        side = 1.0 if k % 2 == 0 else -1.0
        c.key(fr, ease='smooth', **but(dict(r, hips=(0.0, -0.014, 0.0), neck=(2, 0, 5 * side), head=(4, 0, 18 * side), morph_bristle=(0.4,), **ears(back=14, flat=16), **tail(ERECT, up=-8)), 'hand', 'foot'))
    c.key(f, ease='smooth', **but(r, 'hand', 'foot'))
    home(c, r, 13, gap=5, limbs=('handR', 'handL'), where=splay)
    c.plant('footL', 0, f)
    c.plant('footR', 0, f)
    return lag(c, 0.7)


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    r = rest(mod, sk)
    c = Clip('death', f, base=dict(mod.base(sk), **{k: r[k] for k in ('tailup', 'tailto')}))
    c.key(0, **r)
    c.key(5, ease='out', **dict(r, hips=(-0.010, 0.006, -0.020), hips_rot=(-6, 4, 0), spine=(8, 0, 0), neck=(-14, -8, 0), head=(-10, -8, 0), jaw=(26, 0, 0), morph_bristle=(0.8,),
                                **ears(back=34, flat=28), **tail(ERECT)))
    # he turns half round to his left, stepping, looking for the place
    look = dict(r, hips=(0.0, -0.030, -0.010), hips_rot=(2, 14, 0), loin=(4, 10, 0), spine=(4, 12, 0), chest=(4, 12, 0), neck=(12, 14, 0), head=(14, 12, 6), jaw=(4, 0, 0),
                **ears(back=16, flat=14), **tail(LOW, to=20, curl=40))
    c.key(20, ease='smooth', **but(look, 'hand', 'foot'))
    steps = {'handL': ((9, 16), (0.150, 0.052, 0.120)), 'footR': ((11, 18), (-0.035, 0.036, -0.215)), 'handR': ((14, 22), (0.035, 0.052, 0.175)), 'footL': ((17, 25), (0.100, 0.036, -0.150))}
    for limb, ((a, z), to) in steps.items():
        yaw = 40 if limb.startswith('hand') else 26
        c.key(a, ease='smooth', **{limb: r[limb], limb + '_rot': (0, 0, 0)})
        c.key((a + z) / 2, ease='smooth', **{limb: (r[limb] + np.asarray(to)) / 2 + [0, 0.028, 0], limb + '_rot': (22, yaw / 2, 0)})
        c.key(z, ease='smooth', **{limb: to, limb + '_rot': (0, yaw, 0)})
        c.plant(limb, 0, a)
    haunch = dict(look, hips=(-0.010, -0.150, 0.000), hips_rot=(-22, 20, -8), loin=(8, 16, 0), spine=(8, 18, 0), chest=(8, 18, 0), neck=(14, 18, 0), head=(16, 14, 6), jaw=(0, 0, 0),
                  metaL=(84,), metaR=(84,), kneeL=(0.6, 0.7, 0.8), kneeR=(-0.6, 0.7, 0.8), **ears(back=14, flat=12), **tail(ROUND, to=10))
    c.key(36, ease='smooth', **but(dict(haunch, **{limb: v for limb, (_, v) in steps.items()}), 'hand'))
    curled = dict(haunch, hips=(-0.020, -0.180, 0.010), hips_rot=(-17, 26, -6), loin=(18, 26, 6), spine=(-4, 28, -26), chest=(8, 28, -6), neck=(20, 34, -2), head=(20, 26, 8),
                  footL=(0.120, 0.050, -0.060), footR=(0.010, 0.040, -0.030), footL_rot=(0, 60, 0), footR_rot=(0, 60, 0), handL=(0.170, 0.066, 0.020), handR=(0.120, 0.074, 0.060),
                  handL_rot=(30, 110, 0), handR_rot=(30, 110, 0), curlL=(30,), curlR=(30,), **ears(back=10, flat=16), **whiskers(-8), **tail(ROUND, to=26))
    c.key(50, ease='smooth', **dict(curled, neck=(8, 26, 0), head=(4, 18, 4)))
    c.key(62, ease='smooth', **curled)  # and his head laid down last
    c.key(70, ease='smooth', **dict(curled, spine=(-5.5, 28, -26), chest=(6.5, 28, -6)))  # one breath
    c.key(f, ease='smooth', **curled)
    return lag(c, 0.8)


MAKES = {'stagger': stagger, 'death': death}
