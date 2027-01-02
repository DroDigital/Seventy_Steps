"""
The bat at roost (docs/FAUNA_MODELS.md): the same sculpt as flies (fliers.py), hung head down by its feet with its wings wound about it like a cloak, the
one over the other. Joints made for flying cannot shut a wing so far; the skin itself is carried round the body instead, every inch of it kept. It hangs
from the origin, its belly toward +z, and sways a little on its hold, shivers, looks about and settles its wings (`hang`).
"""

from __future__ import annotations

import numpy as np

import fliers
import small
from bake import Kind
from small import TAU, ramp, wander

SPAN = 0.92  # metres, tip to tip, had it its wings spread: a little more than the one that flies, or the vault swallows it
MIDDLE = (-0.030, 0.185)  # (y, z) of its body's middle in the sculpt, in spans, laid prone
ROOT = 0.052  # |x| in spans past which the skin is the wing's
ROUND = 0.060  # spans from its body's axis to its wings, where they begin to go round...
WINDS = 0.0105  # ...and how much farther out for each radian on
OUTER = 0.010  # the left wing lies over the right
SHUT = 0.80  # how far its wings are drawn in along it
NECK, SKULL = 0.045, 0.080
AXIS = -0.004  # its body's axis, up from its middle, in spans


def wound(p):
    """Laid prone about its middle, in spans: its wings carried round it."""
    q = fliers.PRONE(np.asarray(p, float)) - (0.0, *MIDDLE)
    x = np.abs(q[:, 0])
    side = np.where(q[:, 0] > 0, 1.0, -1.0)
    on = ramp(ROOT - 0.012, ROOT + 0.012, x)
    turn = np.maximum(0.0, x - ROOT) / ROUND
    turn = turn / (1 + 0.075 * turn)  # (a spiral's own length)
    far = ROUND + WINDS * turn + np.where(side > 0, OUTER * ramp(0.6, 1.8, turn), 0.0)
    skin = 0.036 + 0.02 * ramp(0.05, 0.4, x)  # how high the wing lies there, spread
    off = np.clip(q[:, 1] - skin, -0.02, 0.012)
    around = np.stack([side * (far + off * 0.6) * np.cos(turn - 0.55), AXIS - (far + off * 0.6) * np.sin(turn - 0.55), -0.018 + (q[:, 2] - 0.0) * (1 - (1 - SHUT) * ramp(0.05, 0.3, x))], 1)
    return q * (1 - on)[:, None] + around * on[:, None]


def hung(q):
    """From its middle, prone, to its hold, head down, its belly ahead: metres."""
    return np.stack([-q[:, 0], -q[:, 2] - TOP, -q[:, 1]], 1) * SPAN


TOP = 0.176  # spans its feet are over its middle


def placed(p):
    return hung(wound(p))


def skeleton():
    at = lambda y, z: tuple(hung(np.array([[0.0, y, z]]))[0])  # noqa: E731
    return small.skeleton([('root', None, (0.0, 0.0, 0.0)), ('body', 'root', at(0.0, -0.06)), ('neck', 'body', at(0.0, NECK)), ('head', 'neck', at(0.0, SKULL)),
                           ('cloakL', 'body', tuple(np.add(at(0.0, 0.03), (ROUND * SPAN, 0.0, 0.0))))])


def weights(p, tris, sk):
    s = small.Shares(sk, len(p))
    down = -p[:, 1] / SPAN - TOP  # (as z was)
    out = np.hypot(p[:, 0], p[:, 2] + AXIS * SPAN) / SPAN
    s.take('body', ramp(-0.13, -0.06, down))
    inner = ramp(ROUND - 0.004, ROUND - 0.016, out)
    s.take('neck', ramp(NECK - 0.02, NECK + 0.02, down) * inner)
    s.take('head', ramp(SKULL - 0.015, SKULL + 0.015, down) * np.maximum(inner, ramp(0.125, 0.140, down)))
    wing = ramp(ROUND - 0.012, ROUND, out) * ramp(-0.12, -0.04, down)
    s.take('cloakL', wing * ramp(-0.01, 0.01, p[:, 0] / SPAN) * 0.8)
    s.take('cloakR', wing * ramp(0.01, -0.01, p[:, 0] / SPAN) * 0.8)
    return s.mixed(tris, 3)


def hang(sk):
    n = 720

    def pose(f):
        u = f / n
        shiver = small.swing(u * 9 - 2.0) * np.sin(TAU * f / 5.0)  # a shiver, a third of the way through...
        settle = small.swing(u * 6 - 3.9)  # ...and its wings shrugged closer
        sway = wander(u, 0.4, ((2, 1.0), (3, 0.6), (5, 0.35)))
        out = {'root': (3.0 * wander(u, 1.9, ((2, 1.0), (3, 0.5))), 5.0 * wander(u, 2.6), 3.5 * sway)}
        breath = np.sin(TAU * 12 * u)
        out['body'] = (0.8 * breath, 1.2 * shiver, 0.0)
        out['neck'] = (6 * wander(u, 3.3), 10 * wander(u, 0.7, ((1, 1.0), (3, 0.8), (4, 0.5))), -2.0 * sway)
        out['head'] = (9 * wander(u, 4.1, ((2, 1.0), (5, 0.7))) + 4 * settle, 16 * wander(u, 0.9, ((1, 1.0), (3, 0.8), (4, 0.5))), 5 * wander(u, 5.0))
        for side, m in (('L', 1.0), ('R', -1.0)):
            open_ = 7 * settle * (1.0 if m > 0 else 0.6) + 1.5 * breath + 1.6 * shiver
            out['cloak' + side] = (0.0, m * open_, m * 3 * settle)
        return out
    return small.solved(sk, 'hang', n, pose, loop=True)


def kind(name):
    ahead, aside, back = (0.25, 0.05), (1.4, 0.05), (2.9, 0.1)
    return Kind(size=1.0, placed=placed, skeleton=skeleton, weights=weights, clips=lambda sk: [hang(sk)],
                sheet=[('hang', 0, ahead), ('hang', 0, aside), ('hang', 0, back), ('hang', 180, ahead), ('hang', 270, aside), ('hang', 520, ahead), ('hang', 640, (0.8, -0.4))],
                limits=(3600, 1300, 460), height=0.32, grounded=False, sculpt='bat')
