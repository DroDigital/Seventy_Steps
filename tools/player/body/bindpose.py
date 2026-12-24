"""The bones his body hangs on, where each stands in the pose the body is modelled in, and which way it is turned there (docs/PLAYER.md, "The body").

The game's joints at rest hang the arms straight down with no rotation at all (tools/player/frame.py). A shoulder bound there has to unfold through a right angle
for every blow, and a shoulder bound in the Studio's T pose has to fold through one to stand still, so the body is bound half-way: arms out and down by `BIND`.
A bone's bind is then a place and a turn; the game's `inverseBind` holds both.
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import frame as F

BIND = 42.0  # degrees his arms are raised from hanging in the pose the body is bound in


def rz(deg):
    a = np.radians(deg)
    return np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1.0]])


SIDES = (('R', -1), ('L', 1))


def bind():
    """name -> 4 x 4: each joint of the frame where the body is bound (metres, +z ahead, his left at +x)."""
    out = {}
    for name, (parent, at) in F.JOINTS.items():
        m = np.eye(4)
        m[:3, 3] = at
        for side, sign in SIDES:
            if name == 'arm' + side:
                m[:3, :3] = rz(sign * BIND)
        out[name] = (out[parent] @ m) if parent else m
    return out


def rest():
    """The same joints as the game stands them with every turn at nothing."""
    out = {}
    for name, (parent, at) in F.JOINTS.items():
        m = np.eye(4)
        m[:3, 3] = at
        out[name] = (out[parent] @ m) if parent else m
    return out


def place(m, p):
    return np.asarray(p, float) @ m[:3, :3].T + m[:3, 3]


def unplace(m, p):
    return (np.asarray(p, float) - m[:3, 3]) @ m[:3, :3]


def ramp(a, b, x):
    """0 at a, 1 at b (either way about), eased."""
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)
