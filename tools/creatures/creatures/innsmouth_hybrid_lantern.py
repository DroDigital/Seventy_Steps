"""
The lantern the Innsmouth man carries (docs/creature_models/innsmouth_hybrid.md): "lanterns bobbing in the darkness" ("The Shadow over
Innsmouth": the hunt goes by lantern-light). The tale gives no lantern's shape; so (invented, fitting: the sheet) a tin hurricane lantern of
the time, its wire bail in the left hand, a cap, a smoked glass globe and a tank, made by hand on the finished body and rigid on a bone of
its own (`lantern`) that hangs from the hand by the bail, whatever way the hand is turned (`hung`). Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

from math import cos, sin, tau

import numpy as np

GRIP = np.array([0.647, 0.92, 0.008])  # the left palm, at rest (innsmouth_hybrid.py `_PALM`)
TOP, LONG = 0.06, 0.28  # the bail's height above the cap, and the lantern's from the cap to the tank's foot
BOTTOM = GRIP - [0.0, TOP + LONG, 0.0]
BONE = (tuple(GRIP), tuple(BOTTOM))  # the lantern's bone: from the hand down the bail to the tank's foot
GLASS = (0.25, 0.72)  # the globe, as shares of the way from the cap down


def _lathe(a, b, profile, sides):
    """A body of revolution from `a` toward `b`: `profile` (t along, radius) rings of `sides` points, closed at both ends."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = (b - a) / np.linalg.norm(b - a)
    u = np.cross(d, [0.0, 0.0, 1.0])
    u /= np.linalg.norm(u)
    v = np.cross(d, u)
    L = np.linalg.norm(b - a)
    pts = [a + d * profile[0][0] * L]
    for t, r in profile:
        for k in range(sides):
            ang = tau * k / sides
            pts.append(a + d * t * L + (u * cos(ang) + v * sin(ang)) * r)
    pts.append(a + d * profile[-1][0] * L)
    tris, n = [], len(profile)
    for k in range(sides):
        k1 = (k + 1) % sides
        tris.append((0, 1 + k1, 1 + k))
        for i in range(n - 1):
            p, q = 1 + i * sides, 1 + (i + 1) * sides
            tris += [(p + k, p + k1, q + k1), (p + k, q + k1, q + k)]
        last = 1 + (n - 1) * sides
        tris.append((len(pts) - 1, last + k, last + k1))
    return np.array(pts), np.array(tris)


def made():
    """The bail and the lantern, both on the lantern's bone."""
    cap = GRIP - [0.0, TOP, 0.0]
    bail_p, bail_t = _lathe(GRIP, cap, [(0.0, 0.004), (1.0, 0.004)], 4)
    body_p, body_t = _lathe(cap, BOTTOM, [(0.0, 0.012), (0.08, 0.036), (0.16, 0.046), (GLASS[0], 0.05), (0.48, 0.064), (GLASS[1], 0.052),
                                          (0.8, 0.066), (0.96, 0.066), (1.0, 0.05)], 8)
    return [{'points': bail_p, 'tris': bail_t, 'bones': ['lantern'] * len(bail_p)},
            {'points': body_p, 'tris': body_t, 'bones': ['lantern'] * len(body_p)}]


def stowed(p, n, bones, w):
    """The morph (morphs.py) that puts the lantern away once it is thrown (`hybrid_lantern`: the thrown lantern flies as the game's shot):
    every point of it, bail and all, drawn into the bail's top in the hand, so that nothing of it is drawn."""
    on = ((bones == 'lantern') * w).sum(1) > 0.99
    d = np.zeros_like(p)
    d[on] = GRIP - p[on]
    return d


def colour(pos):
    """The lantern's colours at its rest points: dull tin, and the globe's smoked glass with the flame's warmth behind it."""
    t = (GRIP[1] - TOP - pos[..., 1]) / LONG
    tin = np.array([0.24, 0.22, 0.19])
    glass = np.array([0.78, 0.58, 0.3])
    g = np.clip((t - GLASS[0]) / 0.04, 0, 1) * np.clip((GLASS[1] - t) / 0.04, 0, 1)
    return tin * (1.0 - g[..., None]) + glass * g[..., None]


def hung(mod, sk):
    """A clip's layer (`Clip.layer`): the lantern hangs from the hand by its bail. A clip keys `lantern` as its tilt from straight down
    in degrees (x toward the face, z toward its right) in the creature's own frame; this turns it into the bone's own turn on the hand."""
    from keykit import Channels
    from rig import euler, qinv, qrot
    hand = sk.index('handL')

    def layer(f, ch):
        tilt = ch.v('lantern')
        rot, pos, _ = mod.solve(sk, Channels(ch, lantern=np.zeros(3)))
        wq, _ = sk.world(rot, pos)
        down = qrot(euler(*ch.v('root_rot')), qrot(euler(tilt[0], 0.0, tilt[2]), np.array([0.0, -1.0, 0.0])))
        v = qrot(qinv(wq[hand]), down)
        ch['lantern'] = np.degrees([np.arctan2(-v[2], -v[1]), 0.0, np.arcsin(np.clip(v[0], -1.0, 1.0))])
    return layer
