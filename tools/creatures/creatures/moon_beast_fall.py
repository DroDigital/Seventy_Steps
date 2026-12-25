"""
The moon-beast struck off its balance, and its fall (docs/creature_models/moon_beast.md). Staggered, it is rocked back on its haunches,
the trunk drawn in at the blow and the fore paws thrown up, the feelers flared; it sways forward again over its paws and settles, the
trunk blowing out once as it gets its breath. Its death, as the sheet asks, is silent: the body contracts (the trunk drawn in hard, the
paws to the chest, the feelers clenched), then slumps: the hind legs give, it sinks onto its haunches and tips forward onto its belly,
the snout to the ground and the feelers spread limp on it. None of it is in the tale: invented to fit.
"""

from __future__ import annotations

import numpy as np

from keykit import Clip

from moon_beast_clips import FEELERS, GAME, alive, rest


def _fan(spread, pitch=0.0):
    """The feelers opened (`spread` degrees out from the axis, each sector its own way) or clenched (less than none)."""
    from math import cos, pi, sin
    out = {'feelC': np.array([pitch, 0.0, 0.0])}
    for k, name in enumerate(FEELERS[1:]):
        ang = 2 * pi * k / 6
        out[name] = spread * np.array([-sin(ang), cos(ang), 0.0]) + [pitch, 0.0, 0.0]
    return out


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk)
    c = Clip('stagger', f, base=b)
    r = rest(b)
    hl, hr = np.asarray(r['handL']), np.asarray(r['handR'])
    c.key(0, **r)
    back = dict(r, hips=(0.0, -0.02, -0.05), hips_rot=(-9, 4, 3), spine=(-4, 2, 0), chest=(-4, 3, 0), head=(-14, 8, 6),
                handL=hl + [0.02, 0.14, 0.04], handR=hr + [-0.03, 0.1, 0.06], handL_rot=(-30, 0, 0), handR_rot=(-25, 0, 0),
                morph_shrink=(0.8,), curlL=(-10,), curlR=(-10,), **_fan(16.0, -8.0))
    c.key(6, ease='out', **back)  # rocked back on its haunches, the paws flung up, the trunk drawn in
    c.key(13, ease='smooth', **dict(back, hips=(0.0, -0.025, -0.035), hips_rot=(-6, -3, -2), head=(-8, -8, -4),
                                    handL=hl + [0.0, 0.08, 0.03], handR=hr + [0.0, 0.12, 0.04], morph_shrink=(0.4,), **_fan(10.0)))
    c.key(20, ease='smooth', **dict(r, hips=(0.0, -0.02, 0.02), hips_rot=(4, 0, 0), chest=(2, 0, 0), head=(5, 3, 0),
                                    handL=hl + [0.0, 0.0, 0.03], handR=hr + [0.0, 0.02, 0.03], morph_swell=(0.6,), curlL=(20,), curlR=(20,)))
    c.key(27, ease='smooth', **dict(r, hips=(0.0, -0.008, 0.0), head=(2, 0, 0), morph_swell=(0.25,)))  # it gets its breath
    c.key(f, ease='smooth', **r)
    c.layer(alive(f, 1.5, 0.0, rate=1.5))
    c.plant('footL', 0, f)
    c.plant('footR', 0, f)
    return c


def death(sk, mod):
    """It contracts: the trunk drawn in hard and hunched, the paws to the chest, the head down and the feelers clenched; it holds so a
    moment, shaking; then it slumps: the hind legs give and it sinks, tips forward onto the belly, the snout to the ground, the paws
    slack beside it and the feelers spread limp; the trunk lets go its last breath and is still."""
    f = GAME['moves']['death']['frames']
    b = mod.base(sk)
    c = Clip('death', f, base=b)
    r = rest(b)
    hl, hr, fl, fr = (np.asarray(r[k]) for k in ('handL', 'handR', 'footL', 'footR'))
    c.key(0, **r)
    tight = dict(r, hips=(0.0, -0.02, 0.0), hips_rot=(6, 0, 0), spine=(6, 0, 0), chest=(8, 0, 0), head=(16, 0, 0),
                 handL=hl + [-0.06, 0.12, 0.08], handR=hr + [0.06, 0.12, 0.08], handL_rot=(-30, 0, 0), handR_rot=(-30, 0, 0),
                 curlL=(50,), curlR=(50,), morph_shrink=(1.0,), **_fan(-14.0, 10.0))
    c.key(12, ease='out', **tight)  # contracted
    c.key(22, ease='smooth', **dict(tight, hips_rot=(7, 0, 0), head=(18, 0, 0), curlL=(55,), curlR=(55,)))
    sink = dict(r, hips=(0.0, -0.12, 0.05), hips_rot=(14, 0, 0), spine=(10, 0, 0), chest=(8, 0, 0), head=(10, 0, 0),
                handL=hl + [0.02, -0.02, 0.12], handR=hr + [-0.02, -0.02, 0.12], handL_rot=(10, 0, 0), handR_rot=(10, 0, 0),
                kneeL=(0.8, 0.0, 0.6), kneeR=(-0.8, 0.0, 0.6), curlL=(30,), curlR=(30,), morph_shrink=(0.5,), **_fan(0.0, 6.0))
    c.key(36, ease='in', **sink)  # the hind legs give: it sinks on its haunches
    over = dict(sink, hips=(0.0, -0.2, 0.16), hips_rot=(30, 0, 4), spine=(16, 0, 2), chest=(12, 0, 0), head=(-6, 4, 6),
                handL=hl + [0.06, -0.3, 0.32], handR=hr + [-0.04, -0.3, 0.3], handL_rot=(40, 0, 0), handR_rot=(40, 0, 0),
                curlL=(10,), curlR=(10,), morph_shrink=(0.0,), morph_swell=(0.2,), **_fan(18.0, 14.0))
    c.key(50, ease='in', **over)  # tipped forward onto the belly, the snout to the ground
    still = dict(over, hips=(0.0, -0.21, 0.16), hips_rot=(31, 0, 4), head=(-4, 6, 8), morph_swell=(0.0,), morph_shrink=(0.15,),
                 **_fan(22.0, 18.0))
    c.key(60, ease='smooth', **still)  # the last breath let go, the feelers limp
    c.key(f, ease='hold', **still)
    c.plant('footL', 0, 30)
    c.plant('footR', 0, 30)
    return c


def made():
    return (stagger, death)
