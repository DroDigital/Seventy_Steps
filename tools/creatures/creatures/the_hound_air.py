"""
The Hound's dive (2026-12-04, asked: "shouldn't the hound ... have at least 1 flying attack"; the tale's "stealthy whirring and flapping
of those accursed web-wings"; its numbers data/bossMovesFirst.ts `hound_dive`). The game carries the body up through the move's `aloft`
frames (render/aloft.ts: 2.8 m, a blade passing beneath it), so the clip keeps its body where it is carried and gives it what the air
asks: gathered low with the wings raised, one hard beat at the take-off, then hanging head-down over its prey on beat after beat, the
legs let down under it; as the game drops it, the wings half shut and the forelegs reach, and it comes in flat along the ground on the
pounce's lines, forepaws and jaws leading through the hit; it lands on its forefeet.
"""

from __future__ import annotations

import numpy as np

from keykit import Clip

from the_hound_kit import GAME, base, carried, reachable, wings
from the_hound_rear import SHUT


def hound_dive(sk, mod):
    m = GAME['moves']['hound_dive']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    w0, w1 = m['motion']['window']
    a0, a1 = m['aloft']
    b = base(sk, mod)
    c = Clip('hound_dive', f, base=b)
    rest = carried(b)
    hl, hr, fl, fr_ = (np.asarray(b[k], float) for k in ('handL', 'handR', 'footL', 'footR'))
    c.key(0, **rest)
    crouch = dict(rest, hips=(0.0, -0.12, -0.06), hips_rot=(4, 0, 0), chest=(4, 0, 0), neck=(-4, 0, 0), head=(4, 0, 0), jaw=(8, 0, 0),
                  earL=(26, 0, 0), earR=(26, 0, 0), tail1=(8, 0, 0), **wings(lift=32, sweep=6, fan=-6))
    c.key(a0, ease='smooth', **crouch)  # gathered, the wings up and over
    hang = dict(rest, hips=(0.0, 0.0, 0.0), hips_rot=(12, 0, 0), chest=(4, 0, 0), neck=(-14, 0, 0), head=(16, 0, 0), jaw=(14, 0, 0),
                earL=(30, 0, 0), earR=(30, 0, 0), tail1=(14, 0, 0), tail2=(8, 0, 0))
    hang['handL'], hang['handR'] = hl + [0.02, 0.1, 0.1], hr + [-0.02, 0.1, 0.1]  # the forelegs let down and a little forward
    hang['footL'], hang['footR'] = fl + [0.0, 0.14, -0.16], fr_ + [0.0, 0.14, -0.16]  # the hind legs hanging back
    hang['footL_rot'] = hang['footR_rot'] = (40.0, 0.0, 0.0)
    up, down = wings(lift=34, sweep=6, fan=-6), wings(lift=-32, sweep=-8, fan=-14)
    c.key(a0 + 6, ease='in', **dict(hang, hips=(0.0, -0.04, 0.0), **down))  # the take-off's hard beat
    beat = a0 + 6
    while beat + 12 <= a1 - 12:  # beat on beat, hanging over its prey: the body rides each downstroke
        c.key(beat + 6, ease='smooth', **dict(hang, hips=(0.0, -0.02, 0.0), **up))
        c.key(beat + 12, ease='in', **dict(hang, hips=(0.0, 0.03, 0.0), **down))
        beat += 12
    stoop = dict(hang, hips_rot=(6, 0, 0), neck=(-8, 0, 0), head=(10, 0, 0), jaw=(30, 0, 0), earL=(36, 0, 0), earR=(36, 0, 0), **SHUT)
    c.key(a1 - 4, ease='smooth', **stoop)  # the game drops it: the wings half shut, the head down on its prey
    flight = dict(rest, hips=(0.0, 0.02, 0.06), hips_rot=(-3, 0, 0), chest=(-2, 0, 0), neck=(-2, 0, 0), head=(6, 0, 0), jaw=(42, 0, 0),
                  earL=(30, 0, 0), earR=(30, 0, 0), tail1=(-10, 0, 0), tail2=(-6, 0, 0), **wings(lift=-12, sweep=8, fan=10))
    flight['handL'], flight['handR'] = hl + [0.03, 0.4, 0.42], hr + [-0.03, 0.38, 0.44]  # in flat along the ground: forepaws and chest leading
    flight['handL_rot'] = flight['handR_rot'] = (-30.0, 0.0, 0.0)
    flight['footL'], flight['footR'] = fl + [0.0, 0.24, -0.34], fr_ + [0.0, 0.22, -0.36]
    flight['footL_rot'] = flight['footR_rot'] = (70.0, 0.0, 0.0)
    c.key(w0 + 4, ease='smooth', **flight)
    c.key(h1 - 3, ease='smooth', **dict(flight, hips=(0.0, -0.02, 0.06), **wings(lift=-4, sweep=10, fan=10)))
    land = dict(rest, hips=(0.0, -0.08, -0.02), hips_rot=(8, 0, 0), chest=(4, 0, 0), jaw=(26, 0, 0), **wings(lift=-14, sweep=4))
    land['handL'], land['handR'] = hl + [0.02, 0.0, 0.1], hr + [-0.02, 0.0, 0.1]  # down on its forefeet
    c.key(w1 + 4, ease='in', **land)
    c.key(w1 + 24, ease='smooth', **dict(land, hips=(0.0, -0.04, 0.0), jaw=(12, 0, 0)))
    c.key(f, ease='smooth', **rest)
    c.mark(hit0=h0, hit1=h1, cry=a0)
    return c.layer(reachable(mod, sk))


def blows():
    return (hound_dive,)
