"""
The curve one of Rhan-Tegoth's limbs takes ("six long, sinuous limbs": docs/creature_models/rhan_tegoth.md, Phase 18b): five bones of one length
bent as a rope with a spine in it is, never at an elbow. The bend is shared over the joints and found so that the end comes where it is
wanted; a ripple may run down it, in the plane it bends in and across it. Used for the rest pose (rhan_tegoth_rig.py) and for every frame
(rhan_tegoth_solve.py), so the two agree.
"""

from __future__ import annotations

import numpy as np

BONES = 5
SHARE = (0.0, 0.30, 0.27, 0.23, 0.20)  # how much of the whole bend each joint takes, from the root out
MOST = 5.2  # the most it bends in all, radians: it cannot lie across itself
SLOW, FAR = 0.93, 0.992  # from this share of its length it is slow to straighten, and it never does beyond the other


def unit(v):
    return v / max(float(np.linalg.norm(v)), 1e-9)


def square(v, axis):
    """`v` square to `axis`, one long."""
    return unit(v - axis * float(v @ axis))


def _laid(bone, bend, inplane, across):
    """The limb bent by `bend` in its own plane (it sets out along x, and bows toward +y): its six points."""
    a = np.cumsum(-bend * np.asarray(SHARE) + inplane)
    way = np.stack([np.cos(a) * np.cos(across), np.sin(a) * np.cos(across), np.sin(across)], 1)
    return np.concatenate([[np.zeros(3)], np.cumsum(way * bone, 0)])


def reach(d, whole):
    """A distance made slow to use up the limb's whole length."""
    near = SLOW * whole
    if d <= near:
        return d
    left = FAR * whole - near
    return near + left * (1.0 - np.exp(-(d - near) / left))


def curve(root, end, bow, bone, ripple=(0.0, 0.0), sway=(0.0, 0.0), curl=0.0):
    """The limb from `root` to `end`, bowed toward `bow`: (its six points, the way square to its plane). `ripple` and `sway` are waves along it
    in its plane and across it (radians, turns); `curl` bends its outer half more and its inner half less."""
    whole = BONES * bone
    to = np.asarray(end, float) - root
    d = max(reach(float(np.linalg.norm(to)), whole), 0.18 * whole)
    i = np.arange(BONES)
    inplane = ripple[0] * np.sin(2 * np.pi * (ripple[1] - 0.21 * i)) * np.minimum(1.0, 0.35 + 0.3 * i) - curl * np.array([0.0, -0.45, -0.15, 0.25, 0.45])
    across = sway[0] * np.sin(2 * np.pi * (sway[1] - 0.19 * i)) * np.minimum(1.0, 0.3 + 0.25 * i)
    lo, hi = 0.0, MOST
    for _ in range(30):
        mid = 0.5 * (lo + hi)
        if float(np.linalg.norm(_laid(bone, mid, inplane, across)[-1])) > d:
            lo = mid
        else:
            hi = mid
    p = _laid(bone, 0.5 * (lo + hi), inplane, across)
    u = unit(p[-1])
    off = p - np.outer(p @ u, u)
    y = square(np.array([0.0, 1.0, 0.0]) if hi < 0.05 else off.mean(0) * [1.0, 1.0, 0.0] + [0.0, 1e-6, 0.0], u)
    z = np.cross(u, y)
    axis = unit(to)
    side = square(np.asarray(bow, float), axis)
    turn = np.stack([axis, side, np.cross(axis, side)], 1) @ np.stack([u, y, z], 0)
    return root + p @ turn.T, turn @ np.array([0.0, 0.0, 1.0])
