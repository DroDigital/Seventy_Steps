"""
How the bhole is stopped, and how it ends (docs/creature_models/dhole.md, Phase 16b). Struck out of a blow it is thrown back on itself, reels
round over its coil, and draws up again. Dying, the slackness begins at the mouth and comes down it: the end droops, then the neck of it, the
length folds and falls slumped along its own coil, one last swelling goes along it and stops, and the whole sinks back into the burrow it
came out of, the coil last. (Its sinking is wanted, and is the picture's, not the tale's: the vale's floor is their burrows.)
"""

from __future__ import annotations

from math import sin

import numpy as np

from dhole_blows import WHOLE, tremble
from dhole_clips import MOVES
from dhole_reach import QUICK, flow, held, hump, lump_at, pose, reach, rest, swell
from keykit import Clip


def stagger(sk):
    """Thrown back from the foot up, the end snapped after it; it reels over to its right and round, and is still again."""
    r = rest()
    c = Clip('stagger', MOVES['stagger']['frames'], base=r)
    flow(c, 0, r)
    thrown = held(pose(r, by=[(4, -20), (8, -36), (8, -46), (6, -40), (0, -12), (-8, 34)], base=(0.05, -0.06, -0.2), nuzzle=(0, 12), coil=1.05, purse=1.0,
                       w={3: (6, 6), 4: (24, 26)}))
    reels = held(pose(r, by=[(-10, -4), (-20, -4), (-30, 0), (-36, 8), (-34, 20), (-20, 40)], base=(-0.08, -0.1, 0.04), purse=0.0, gape=0.7,
                      w={3: (-8, 2), 4: (-22, 8)}))
    sinks = held(pose(r, by=[(6, 10), (12, 18), (16, 24), (16, 30), (12, 40), (4, 50)], base=(0.05, -0.12, 0.08), purse=0.4, gape=0.2, w={3: (4, 0), 4: (12, 4)}))
    flow(c, 5, thrown, 'out', 0.6)
    flow(c, 13, reels, 'cr', 0.7)
    flow(c, 21, sinks, 'cr', 0.7)
    flow(c, 34, r, 'smooth')
    tremble(c, 6, 32, 2.6, 0.23)
    c.layer(lambda f, ch: lump_at(ch, 4.6 - 0.3 * (f - 3), 0.8 * hump(f, 2, 8, 22)))
    swell(c, 1, lambda f: QUICK + 0.5 * hump(f, 0, 10, 34))
    return c


def death(sk):
    n = MOVES['death']['frames']
    r = rest()
    c = Clip('death', n, base=r)
    flow(c, 0, r)
    jolt = held(pose(r, by=[(2, -12), (4, -18), (4, -22), (2, -18), (0, 4), (0, 30)], base=(0.0, 0.03, -0.08), purse=0.0, gape=1.0, w={3: (6, 6), 4: (20, 24)}))
    hangs = held(pose(r, by=[(0, -6), (-4, -4), (-8, 6), (-10, 34), (-6, 70), (0, 88)], base=(0.0, -0.04, -0.03), gape=0.5, purse=0.0, w={3: (2, 0), 4: (6, 4)}))
    folds = reach(pose(r, gape=0.35, purse=0.0, slump=0.3),
                  [(1.4, (0.1, 1.75, -0.35), 0.5), (2.5, (-0.35, 1.3, 0.55), 0.7), (WHOLE, (-0.6, 0.75, 1.35), 0.7)],
                  ((-30, 150), 0.4), foot=0.3, near=0.12)
    lies = reach(pose(r, gape=0.3, purse=0.0, slump=1.0),
                 [(1.3, (0.0, 0.95, -0.2), 0.6), (2.4, (-0.55, 0.72, 0.8), 0.7), (WHOLE, (-0.95, 0.34, 1.9), 0.8)],
                 ((-34, 96), 0.5), foot=0.4, near=0.08)
    flow(c, 5, jolt, 'out', 0.4)
    # the slackness comes from the mouth down: the end's places go first, the foot's last
    for k in range(6):
        early = 16 - 1.1 * k
        c.key(early, **{f't{k}': hangs[f't{k}']})
        c.key(27 - 0.6 * k, ease='smooth', **{f't{k}': folds[f't{k}']})
    others = {k: v for k, v in hangs.items() if not (k[0] == 't' and k[1:].isdigit())}
    flow(c, 14, others, 'smooth')
    flow(c, 26, {k: v for k, v in folds.items() if k in others}, 'smooth')
    flow(c, 37, lies, 'in', -0.4)
    flow(c, 43, pose(lies, by=[(0, -1), (-1, -3), (-2, -4), (-2, -3), (-2, 0), (0, 0)]), 'out')
    flow(c, 48, lies, 'smooth')
    c.key(80, ease='smooth', **{k: v for k, v in pose(lies, coil=1.0, gape=0.1).items() if k != 'under'})

    def sinks(f, ch):
        ch['under'] = np.array([1.72 * max(0.0, (f - 42.0) / (n - 42.0)) ** 1.6])
        ch['w4'] = ch['w4'] + [18.0 * hump(f, 34, 48, 78) * sin(0.42 * f), 12.0 * hump(f, 36, 42, 54)]  # (the tail's end curls a while yet)
        lump_at(ch, 5.0 - 0.17 * (f - 40), 0.75 * hump(f, 40, 52, 72))
        ch.add('base', [0.0, -0.08 * hump(f, 34, 39, 48), 0.0])
    c.layer(sinks)
    swell(c, 1, lambda f: QUICK * max(0.0, 1.0 - f / 62.0) + 0.4 * hump(f, 0, 8, 30))
    return c


def made(sk):
    return [stagger(sk), death(sk)]
