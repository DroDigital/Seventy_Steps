"""
Tsathoggua struck off its balance, and its fall (docs/creature_models/tsathoggua.md). Staggered, the bulk is rocked back onto its
haunches, the forefeet lifted and slapped down again, the lids squeezed shut. Its death (cutscenesFall.ts: "let the nearer eye be the last
to close, then let the belly spread"): the jaw goes slack and the head sinks, the left lid closes, then at last the right (the nearer to
the fall's first shot); the forefeet slide apart and the belly settles out between them. The spreading ooze, widened to 1.35 and flattened
to 0.45, is bossDeathsDeep.ts's, laid over the body after this: nothing here widens or flattens it again. Invented to fit.
"""

from __future__ import annotations

import numpy as np

from keykit import Clip

from tsathoggua_clips import CONTACTS, GAME, SHUT, rest


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk)
    c = Clip('stagger', f, base=b)
    r = rest(b)
    hl, hr = r['handL'], r['handR']
    c.key(0, **r)
    back = dict(r, hips=(0.0, 0.03, -0.12), hips_rot=(-4, 2, 0), chest=(-4, 2, 0), head=(-12, 5, 3), jaw=(12, 0, 0),
                lidL=(SHUT, 0, 0), lidR=(SHUT, 0, 0), handL=hl + [0.0, 0.22, -0.05], handR=hr + [0.0, 0.12, -0.08],
                handL_rot=(-30, 0, 0), handR_rot=(-16, 0, 0))
    c.key(8, ease='out', **back)
    c.key(17, ease='in', **dict(back, hips=(0.0, -0.04, -0.06), handL=hl, handR=hr, handL_rot=(0, 0, 0), handR_rot=(0, 0, 0),
                                head=(-4, -3, -2), lidL=(20, 0, 0), lidR=(26, 0, 0)))  # the forefeet slapped down again
    c.key(26, ease='smooth', **dict(r, hips=(0.0, -0.02, -0.02), jaw=(5, 0, 0)))
    c.key(f, ease='smooth', **r)
    c.plant('footL', 0, f)
    c.plant('footR', 0, f)
    c.plant('handL', 17, f)
    c.plant('handR', 17, f)
    return c


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = mod.base(sk)
    c = Clip('death', f, base=b)
    r = rest(b)
    hl, hr = r['handL'], r['handR']
    c.key(0, **r)
    slack = dict(r, hips=(0.0, -0.06, 0.0), chest=(3, 0, 0), head=(3, 0, 0), jaw=(12, 0, 0), lidL=(12, 0, 0), lidR=(8, 0, 0),
                 scale_throat=np.array([1.1, 1.1, 1.1]))
    c.key(12, ease='out', **slack)  # the jaw slack, the head sinking
    left = dict(slack, hips=(0.0, -0.12, 0.04), chest=(5, 0, 0), head=(4, 0, -2), jaw=(14, 0, 0), lidL=(SHUT, 0, 0), lidR=(14, 0, 0))
    c.key(30, ease='smooth', **left)  # the left eye closed
    last = dict(left, lidR=(SHUT, 0, 0), head=(4, 0, -3))
    c.key(46, ease='smooth', **last)  # the nearer, last
    spread = dict(last, hips=(0.0, -0.26, 0.1), hips_rot=(5, 0, 0), chest=(7, 0, 0), head=(5, 0, -4), jaw=(15, 0, 0),
                  handL=hl + [0.3, 0.0, 0.2], handR=hr + [-0.3, 0.0, 0.2], scale_belly=np.array([1.08, 0.92, 1.06]),
                  scale_cheekL=np.array([1.1, 1.1, 1.1]), scale_cheekR=np.array([1.1, 1.1, 1.1]))
    c.key(66, ease='smooth', **spread)  # the forefeet slid apart, the belly settled out between them
    c.key(f, ease='hold', **spread)
    c.plant('footL', 0, f)
    c.plant('footR', 0, f)
    return c


def made():
    return (stagger, death)
