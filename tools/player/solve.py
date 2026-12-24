"""What the clips are solved with (motion/take.py) that is no field of a performance: the boot's own measures and the small turns and moves of one frame.

Axes are the game's (y up, +z ahead, the figure's right at -x). The ground is where a standing foot's sole is: GROUND metres above the figure's root.
"""
import numpy as np
import frame as F

THIGH, SHANK = F.THIGH, F.SHIN - F.ANKLE  # hip to knee, knee to ankle (0.41)
SOLE, HEEL, BALL, TOE = 0.080, -0.062, 0.135, 0.230  # the boot below the ankle joint, how far behind and before it the sole rests, and where its tip is
GROUND = F.REST['footR'][1] - SOLE  # 0.010: where a standing sole is, over the figure's root
BEND = 62.0  # degrees the toes give at the ball of the foot, at the most


def rot(m3):
    m = np.eye(4)
    m[:3, :3] = m3
    return m


def move(v):
    m = np.eye(4)
    m[:3, 3] = v
    return m


def unit(v, fallback=(0.0, 0.0, 1.0)):
    v = np.asarray(v, float)
    n = np.linalg.norm(v)
    return v / n if n > 1e-9 else np.asarray(fallback, float)


def ry(a):
    c, s = np.cos(a), np.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


def rz(a):
    c, s = np.cos(a), np.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])


def tip_of(rig, side, length):
    """Where a weapon of `length` held in the `side` hand points to, and its grip: (grip, tip, edge direction) in the frame the pose is in."""
    W = rig.world['weaponR' if side == 'R' else 'hand' + side]
    return W[:3, 3] + W[:3, 2] * 0.02, W[:3, 3] + W[:3, 2] * 0.02 - W[:3, 1] * length, W[:3, 2]
