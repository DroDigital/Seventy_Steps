"""
What the Haunter's clips are keyed with (its sheet, docs/creature_models/haunter_of_the_dark.md): its wings' poses, the heap's channels
at rest, what never rests (the heave of the blackness, its shudder, the smoke streaming off its edge, the strands under it), the beat of
its wings, and when its eye opens (`opens`: the three lobes one after another, as each wind-up begins; render/models/modelShows.ts).
The game's frame data is build/game.json. Its left is +x; degrees and metres.
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

import haunter_of_the_dark_clay as body
import haunter_of_the_dark_wings as wings
from motion import wander

HERE = os.path.dirname(os.path.abspath(__file__))
MOVES = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['haunter_of_the_dark']['moves']
ZERO = (0.0, 0.0, 0.0)
LUMPS = ('hood', 'fore', 'back', 'sideL', 'sideR', 'skirt')
EYE_PARTS = ('eye', 'eye2', 'eye3')
INNER = ((90.0, 90.0), (90.0, 90.0), (20.0, 18.0), (8.0, 10.0))  # the most each finger and its end close in (degrees), the first finger outermost


def smooth(lo, hi, x):
    t = min(1.0, max(0.0, (x - lo) / (hi - lo)))
    return t * t * (3 - 2 * t)


def wing(lift=0.0, sweep=0.0, twist=0.0, fold=0.0, fan=0.0, curl=0.0, right=None):
    """Both wings, each as the left is given (the right mirrored, or as `right` gives it): `lift` raises the arm (- lowers it), `sweep`
    carries it back (- forward), `twist` tips the web's leading edge down (- up), `fold` closes the forearm and the fingers down and back
    in the web's face (- opens them past rest), `fan` spreads the fingers apart (- draws them together), `curl` bends their ends in."""
    def one(s, lift, sweep, twist, fold, fan, curl):
        m = 1.0 if s == 'L' else -1.0
        out = {f'wing{s}1': (twist, m * sweep, m * lift), f'wing{s}2_fold': 0.55 * fold}
        for k, (a, b) in enumerate(wings.finger_bones(s)):  # (the lower fingers close in toward its side: held off it)
            out[a + '_fold'] = min(0.6 * fold + fan * (k - 1.5) / 1.5, INNER[k][0])
            out[b + '_fold'] = min(curl * (0.6 + 0.25 * k), INNER[k][1])
        return out
    r = right or (lift, sweep, twist, fold, fan, curl)
    return {**one('L', lift, sweep, twist, fold, fan, curl), **one('R', *r)}


def heap(at=ZERO, turn=ZERO, quiver=0.0, loom=0.0, spread=0.0, sag=0.0, **lobes):
    """The heap's channels: the whole mass moved and turned, its morphs, and any lobe's own (`hood=...`, `fore_at=...`)."""
    out = {'mass_at': at, 'mass': turn, 'morph_quiver': quiver, 'morph_loom': loom, 'morph_spread': spread, 'morph_sag': sag}
    for name in LUMPS:
        out.setdefault(name, ZERO)
        out.setdefault(name + '_at', ZERO)
    out.update(lobes)
    return out


def rest(**more):
    """The carried pose: the heap as it rests, the wings half spread as they rest."""
    return {**heap(), **wing(), **more}


def alive(period, rate=1.0, size=1.0, ends=0):
    """What never stops: the blackness heaves in its own uneven time, shudders, rolls on itself; the smoke streams off its edge and the
    strands under it sway. `period` frames close a loop; a one-shot of `ends` frames has it swell in and die away at its ends."""
    whole = size

    def layer(f, ch):
        size = whole * (sin(pi * f / ends) ** 2 if ends else 1.0)
        u = (f % period) / period
        q = max(1, round(2 * rate))
        ch.add('morph_quiver', size * (0.5 * wander(u, q, 0.4) + 0.3 * wander(u, 2 * q + 1, 2.1)))
        ch.add('mass_at', (0.0, 0.05 * size * wander(u, 1, 0.3), 0.0))
        ch.add('mass', (1.5 * size * wander(u, 1, 2.0), 1.2 * size * wander(u, 1, 0.6), 1.5 * size * wander(u, 2, 0.7)))
        for j, lump in enumerate(LUMPS):  # each lump late behind the one before: the blackness rolling on itself
            beat = wander(u, 2, 1.3 * j, uneven=0.4)
            ch.add(lump + '_at', (0.03 * size * wander(u, 1, 0.9 * j + 0.5), 0.04 * size * beat, 0.03 * size * wander(u, 2, 1.7 * j)))
            ch.add(lump, (2.5 * size * beat, 0.0, 2.0 * size * wander(u, 1, j + 0.2)))
        for j, w in enumerate(body.WISPS):  # the smoke off its edge, writhing
            ch.add(w, (8.0 * size * wander(u, 2 + j % 2, 0.7 * j), 10.0 * size * wander(u, 1 + j % 3, 1.1 * j + 0.4), 6.0 * size * wander(u, 2, 2.3 * j)))
        for j, d in enumerate(body.DRIPS):
            ch.add(d, (5.0 * size * wander(u, 1, 0.8 * j), 0.0, 4.0 * size * wander(u, 1, 1.9 * j + 1.0)))
    return layer


def beating(period, beats, depth=1.0, ends=0, sweep=0.0):
    """Its wings beating, `beats` to a loop of `period` frames: down and a little forward, then up half folded; the heap borne up on each
    downstroke ("a vibration as of flapping wings")."""
    whole = depth

    def layer(f, ch):
        depth = whole * (sin(pi * f / ends) ** 2 if ends else 1.0)
        a = tau * beats * (f % period) / period
        down = cos(a)  # +1 at the top of the stroke, -1 at its foot
        up = max(0.0, sin(a))  # the upstroke: the hand folded in
        for k, v in wing(lift=34.0 * depth * down, sweep=depth * (sweep + 6.0 * down), twist=-8.0 * depth * sin(a), fold=26.0 * depth * up,
                         curl=10.0 * depth * up).items():
            ch.add(k, v)
        ch.add('mass_at', (0.0, 0.07 * depth * sin(a + 1.2), 0.0))
        ch.add('mass', (2.0 * depth * sin(a + 0.6), 0.0, 0.0))
    return layer


def opens(start, held=None, close=24, most=1.0, gap=6):
    """The eye opening on a wind-up: its three lobes lit one after another from `start`, `gap` frames apart; shut over `close` frames
    from `held` (part, in from, in by, out from, out by, how opaque)."""
    end = held if held is not None else start + 40
    return [(p, start + gap * i, start + gap * i + 8, end + 2 * i, end + close + 2 * i, most) for i, p in enumerate(EYE_PARTS)]
