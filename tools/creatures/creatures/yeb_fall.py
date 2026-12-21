"""
Yeb struck off its balance, and its fall (docs/creature_models/yeb.md). Staggered, the pod is rocked back and up, the plates flung open
and the cleft gaping, the lashes thrown up and out; the front supports lose their hold and are snatched up, and all of it is slapped
down again and settles. Its death (bossDeathsDeep.ts `yeb`: it drains from the rim): a convulsion with the plates flung wide, the cleft
gaping and the lashes thrashing; the supports give way one after another, their claws sliding out from under it, the lashes falling
slack along the ground, and the pod sinks onto the ground between them last, tipping forward with the plates hung open. Invented to
fit; the dying body is judged by eye (the author, 2026-12-20).
"""

from __future__ import annotations

import numpy as np

from keykit import Clip

from yeb_clips import CONTACTS, GAME, ONE, carried, rest, smooth, spread


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = carried(sk, mod)
    c = Clip('stagger', f, base=b)
    r = rest(b)
    fl, fr = np.asarray(r['foreL'], float), np.asarray(r['foreR'], float)
    c.key(0, **r)
    back = dict(r, hips=(0.0, 0.12, -0.22), hips_rot=(-10, 2, 2), core=(-5, 2, 0), crown=(-7, -2, 2), **spread(16.0, 12.0), scale_cleft=ONE * 1.2,
                crestL=(-10, 0, 8), crestR=(-10, 0, -8), lashL=(1.9, 1.6, 3.9), lashR=(-1.9, 1.4, 3.95), foreL=fl + [0.05, 0.3, -0.12],
                foreR=fr + [-0.05, 0.22, -0.1])
    c.key(7, ease='out', **back)  # rocked back and up, the front claws snatched up
    c.key(11, ease='smooth', **dict(back, hips=(0.0, 0.14, -0.24), crown=(-6, 2, 1), foreR=fr + [-0.05, 0.3, -0.12], lashR=(-1.9, 1.6, 3.9)))
    slap = dict(r, hips=(0.0, -0.1, 0.06), hips_rot=(4, -1, 0), core=(2, -1, 0), crown=(3, 1, -1), **spread(-4.0, -3.0), scale_cleft=ONE * 0.9,
                lashL=(1.6, 0.15, 3.85), lashR=(-1.6, 0.15, 3.85))
    c.key(17, ease='in', **dict(slap, foreR=fr + [0.0, 0.08, -0.03]))  # slapped down, the left first
    c.key(20, ease='in', **slap)
    c.key(26, ease='smooth', **dict(r, hips=(0.0, -0.03, 0.02), hips_rot=(1, 0, 0), **spread(1.0, 0.5)))
    c.key(f, ease='smooth', **r)
    c.plant('footL', 0, f)
    c.plant('footR', 0, f)
    c.plant('foreL', 17, f)
    c.plant('foreR', 20, f)
    c.mark(foreL=17, foreR=20)
    return c


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = carried(sk, mod)
    c = Clip('death', f, base=b)
    r = rest(b)
    c.key(0, **r)
    seize = dict(r, hips=(0.0, 0.12, -0.06), hips_rot=(-8, 0, 0), core=(-6, 0, 0), crown=(-8, 0, 0), **spread(24.0, 18.0), scale_cleft=ONE * 1.45,
                 crestL=(-12, 0, 10), crestR=(-12, 0, -10), lashL=(2.0, 2.0, 4.0), lashR=(-2.0, 2.2, 3.9))
    c.key(10, ease='out', **seize)  # the convulsion
    c.key(22, ease='smooth', **dict(seize, hips=(0.0, -0.05, 0.0), hips_rot=(-3, 2, 2), crown=(-5, 3, 0), scale_cleft=ONE * 1.3,
                                     lashL=(2.4, 0.4, 3.7), lashR=(-2.3, 0.9, 3.8)))
    c.key(34, ease='in', **dict(seize, hips=(0.0, -0.3, 0.04), hips_rot=(3, 2, 4), core=(2, 0, 2), crown=(0, 2, 3), **spread(26.0, 20.0),
                                 scale_cleft=ONE * 1.15, lashL=(2.5, 0.04, 3.6), lashR=(-2.6, 0.1, 3.5)))  # the lashes fall
    c.key(50, ease='in', **dict(seize, hips=(0.0, -0.62, 0.08), hips_rot=(7, 3, 6), core=(4, 0, 3), crown=(6, 2, 4), **spread(28.0, 21.0),
                                 scale_cleft=ONE, crestL=(10, 0, 6), crestR=(10, 0, -6), lashL=(2.7, 0.03, 3.4), lashR=(-2.8, 0.03, 3.3)))
    c.key(66, ease='out', **dict(seize, hips=(0.0, -0.9, 0.1), hips_rot=(10, 3, 7), core=(7, 0, 4), crown=(11, 2, 6), **spread(30.0, 22.0),
                                  scale_cleft=ONE * 0.9, crestL=(14, 0, 8), crestR=(14, 0, -8), lashL=(2.75, 0.03, 3.35), lashR=(-2.85, 0.03, 3.25)))  # down last
    c.key(f, ease='smooth', **dict(seize, hips=(0.0, -0.92, 0.1), hips_rot=(11, 3, 7), core=(7, 0, 4), crown=(12, 2, 6), **spread(30.0, 22.0),
                                    scale_cleft=ONE * 0.88, crestL=(15, 0, 8), crestR=(15, 0, -8), lashL=(2.75, 0.03, 3.35), lashR=(-2.85, 0.03, 3.25)))
    gives = {'foreL': (16, 30), 'foreR': (20, 34), 'footL': (24, 38), 'footR': (28, 42)}  # each support's claws slide out from under it

    def slide(fr, ch):
        for k, (a, z) in gives.items():
            home = np.asarray(b[k], float)
            way = np.array([home[0], 0.0, home[2]]) / np.hypot(home[0], home[2])
            ch[k] = home + way * 0.75 * smooth(a, z, fr)
    c.layer(slide)
    for k, (a, z) in gives.items():
        c.plant(k, 0, a)
    c.plant('lashL', 66, f)
    c.plant('lashR', 66, f)
    return c


def made():
    return (stagger, death)
