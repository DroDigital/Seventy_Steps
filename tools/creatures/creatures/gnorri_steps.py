"""
Where the gnorri's feet go in its blows, its stagger and its fall (docs/creature_models/gnorri.md, Phase 16b): each foot is told the prints it
stands on and when, in the world; between two prints it swings. While the simulation carries the body (`gone`: how far, frame by frame), a
foot on its print goes back under it, its heel rising off the ball as the leg is drawn out behind, so nothing slides. (Its walk, its run and
its turn are biped_gait.py's.) Its left is +x, it faces +z; metres, degrees.
"""

from __future__ import annotations

from math import pi, sin

import numpy as np

from gnorri_poses import smooth
from gnorri_rig import LIMIT, SIGN
from rig import euler, qrot


def carried(window, distance):
    """How far the simulation has carried the body by a frame (systems/movement.ts: evenly over the window)."""
    (a, b) = window
    return lambda f: distance * min(1.0, max(0.0, (f - a) / (b - a)))


def tiptoe(mod, b, s, up, turned=0.0):
    """The foot rolled up onto its ball by `up` degrees and turned `turned` about it, the ball kept on the print it has in the pose `b`:
    channels."""
    m = np.array([SIGN[s], 1.0, 1.0])
    ankle, ball = np.asarray(mod.J['ankle']) * m, np.asarray(mod.J['ball']) * m * [1.0, 0.0, 1.0]
    home = np.asarray(b['foot' + s], float)
    yaw = float(np.asarray(b['foot' + s + '_rot'], float)[1])
    print_ = home + qrot(euler(0.0, yaw, 0.0), ball - ankle)
    return {'foot' + s: print_ + qrot(euler(up, yaw + turned, 0.0), ankle - ball), 'foot' + s + '_rot': np.array([up, yaw + turned, 0.0]),
            'toe' + s: np.array([max(0.0, up)])}


def plan(c, mod, prints, gone=None, lift=0.07, push=36.0, slack=0.10, turned=None, raised=None):
    """The feet of clip `c` on their `prints`: {side: [(from, to, (across, ahead)), ...]}, each print's place against where the foot
    stands in the carried pose, `ahead` along the ground the clip has covered; the first from frame 0, the last to the end. A foot left
    more than `slack` behind rises onto its ball, by `push` degrees at 0.45 m; `turned` {side: f -> degrees} turns it about
    its ball and `raised` lifts its heel off it besides."""
    b = c.base
    gone = gone or (lambda f: 0.0)
    turned, raised = turned or {}, raised or {}

    def on(s, spot, f):
        back = gone(f) - spot[1]
        up = push * smooth((back - slack) / 0.40)
        return np.array([spot[0], 0.0, -back]), up

    def layer(f, ch):
        for s, holds in prints.items():
            spin = turned[s](f) if s in turned else 0.0
            at = next((h for h in holds if h[0] <= f <= h[1]), None)
            if at is not None:
                off, up = on(s, at[2], f)
                lifted = 0.0
            else:
                one = max((h for h in holds if h[1] < f), key=lambda h: h[1])
                two = min((h for h in holds if h[0] > f), key=lambda h: h[0])
                t = (f - one[1]) / (two[0] - one[1])
                was, up0 = on(s, one[2], one[1])
                spot = np.asarray(one[2], float) + (np.asarray(two[2], float) - np.asarray(one[2], float)) * smooth(t)
                off = np.array([spot[0], 0.0, spot[1] - gone(f)])
                far = abs(two[2][1] - one[2][1])
                lifted = lift * (1.0 + 0.5 * min(1.0, far)) * sin(pi * t) ** 0.9
                up = up0 * (1.0 - smooth(t / 0.55)) - 13.0 * sin(pi * smooth((t - 0.35) / 0.65)) * min(1.0, far / 0.3)
            foot = tiptoe(mod, b, s, up + (raised[s](f) if s in raised else 0.0), spin)
            ch['foot' + s] = foot['foot' + s] + off + [0.0, lifted, 0.0]
            ch['foot' + s + '_rot'] = foot['foot' + s + '_rot']
            ch['toe' + s] = foot['toe' + s]
    c.layer(layer)
    for s, holds in prints.items():
        for a, z, _ in holds:
            still = [f for f in range(int(a), int(z) + 1) if abs(gone(f) - gone(z)) < 1e-9]  # (keykit's check knows no carried ground)
            if len(still) > 3:
                c.plant('ball' + s, still[0], still[-1])
            early = [f for f in range(int(a), int(z) + 1) if abs(gone(f) - gone(a)) < 1e-9]
            if len(early) > 3 and early != still:
                c.plant('ball' + s, early[0], early[-1])
    return c


def off_ground(mod, sk, deep=-0.022):
    """A layer: no hand's claws go more than `deep` under the ground (a flat hand's thumb, which hangs lower, 4 cm more). A hand set down
    comes heel first and leaves it heel first, so its wrist bends back as far as that needs; past what a wrist can do, the arm lifts it."""
    rig = mod.rig(sk)
    tips = {s: [(sk.index(mod.ANCHORS[a + s][0]), np.asarray(mod.ANCHORS[a + s][1], float), more)
                for a, more in (('claw', 0.0), ('claws', 0.0), ('thumb', 0.04))] for s in 'LR'}

    def low(ch, s):
        rot, pos, _ = rig.solve(ch)
        wq, wp = sk.world(rot, pos)
        return min(float((wp[b] + qrot(wq[b], at - sk.head[b]))[1]) + more for b, at, more in tips[s])

    def layer(f, ch):
        for s in 'LR':
            under = deep - low(ch, s)
            if under <= 0.0:
                continue
            was = np.array(ch.v('wrist' + s), float)
            few, most = 0.0, max(0.0, was[0] - LIMIT['flex'][0])
            ch['wrist' + s] = was - [most, 0.0, 0.0]
            short = deep - low(ch, s)
            if short > 0.0:
                ch['hang' + s] = ch.v('hang' + s) + [0.0, short, 0.0]
                continue
            for _ in range(7):
                k = 0.5 * (few + most)
                ch['wrist' + s] = was - [k, 0.0, 0.0]
                few, most = (k, most) if low(ch, s) < deep else (few, k)
            ch['wrist' + s] = was - [most, 0.0, 0.0]
    return layer
