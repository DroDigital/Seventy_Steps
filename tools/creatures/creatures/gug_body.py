"""
The gug's pieces laid where they stand (docs/creature_models/gug.md, Phase 16b): the body, the forearm four times and the head, each made
by Tripo AI alone (the sheet names the takes) and brought unrigged to build/gug, build/gug_arm and build/gug_head (tripo_body.py --ahead).

The body came as a great black ape with an ape's head and two ape's arms: here it is grown so its shoulders stand at 4.5 m, its elbows are
straightened (the great arm runs on through the ape's elbow into half of the ape's forearm, so that it is long and the forked forearms
short, as the tale has them) and what lies past the fork is cut away with its head (gug_field.py, on a distance field). At the fork two
forearms are laid side by side, elbow to elbow, in a narrow V: the outer one (A) and the inner (B), the one the other's mirror, so the two
paws of a pair face each other as two hands do and can close on one another; the right arm's outer paw is a right hand, as Tripo made it.
The head, a barrel split from crown to chin into two halves, sits on the neck's stump. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import region_skin as rs
import tripo

GROWN = 5.6  # the ape's crown before its head is cut off: its shoulders come to 4.5 m
ARM = 2.0  # the forearm part's length, the cut fur's end to the middle talon's tip: the paw is 0.76 m across (the tale: "two feet and a half")
HEAD = 1.25  # the head's height ("large as a barrel")

SHOULDER = np.array([1.16, 4.15, -0.20])
CROOK = np.array([1.66, 3.32, -0.48])  # the ape's own elbow, the middle of the gug's great arm
_FORE = np.array([0.443, -0.457, 0.771])  # the way the ape's forearm went from it
KEEP = 0.16  # how much of the ape's own bend is left in the great arm
RUN = 0.50  # how far past the ape's elbow the fork is, metres
SPLIT = 0.21  # how far each forearm's own elbow is from the fork's middle
SPLAY = 12.0  # how far each forearm leans out of the pair's line, degrees
ELBOW_AT = 0.87  # where along the forearm part its elbow is (0 the talon's tip, 1 the cut end)
WRIST_AT = 0.445
HEAD_AT = np.array([0.0, 4.40, 0.25])  # where the head's lowest point and its middle stand


def unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


UPPER = unit(CROOK - SHOULDER)
LOWER = unit((1.0 - KEEP) * UPPER + KEEP * unit(_FORE))  # the great arm past the ape's elbow, straightened
FORK = CROOK + RUN * LOWER
AXIS = unit((0.22, -0.88, 0.42))  # the way the pair of forearms hangs from the fork at rest: down and ahead
ACROSS = unit(np.array([1.0, 0.0, 0.0]) - AXIS[0] * AXIS)  # from the inner forearm to the outer
BACK = np.cross(AXIS, ACROSS)  # the way both palms face when the pair is turned palms down (behind it, as the arms hang)
BACK = BACK * (1.0 if BACK[2] < 0 else -1.0)
_BODIES = {}


def body(name):
    """A piece as generated and grown (read once)."""
    if name not in _BODIES:
        _BODIES[name] = tripo.Body(*{'trunk': ('gug', GROWN), 'arm': ('gug_arm', ARM), 'head': ('gug_head', HEAD)}[name])
    return _BODIES[name]


def turn_between(a, b):
    """The least rotation (a matrix) that takes the unit way `a` to the unit way `b`."""
    v, c = np.cross(a, b), float(a @ b)
    k = np.array([[0.0, -v[2], v[1]], [v[2], 0.0, -v[0]], [-v[1], v[0], 0.0]])
    return np.eye(3) + k + k @ k / (1.0 + c)


def is_arm(p, s):
    """The points of the ape's arm on side `s` (1 its left, -1 its right), from the armpit out."""
    x, y = p[:, 0] * s, p[:, 1]
    return (x > 1.24) & (y > 1.6) & ((y < 3.55) | (x > 1.24 + 0.5 * np.clip(y - 3.55, 0.0, 1.0)))


def straighten(p):
    """The trunk's points with both of the ape's elbows straightened: what lies past each elbow turned about it, eased in across it."""
    out = np.asarray(p, float).copy()
    R = turn_between(unit(_FORE), LOWER)
    plane = unit(UPPER + unit(_FORE))
    for s in (1.0, -1.0):
        m = np.array([s, 1.0, 1.0])
        q = out * m
        on = is_arm(out, s)
        w = rs.smooth(-0.30, 0.42, (q - CROOK) @ plane) * on
        go = w > 0
        half = w[go][:, None]
        turned = CROOK + (q[go] - CROOK) @ R.T
        out[go] = (q[go] * (1.0 - half) + turned * half) * m
    return out


def frame(which):
    """A left forearm's place: (its elbow, the way it points, the way its palm faces) for `which`, 'A' the outer, 'B' the inner."""
    side = 1.0 if which == 'A' else -1.0
    a = np.radians(SPLAY)
    way = unit(np.cos(a) * AXIS + np.sin(a) * side * ACROSS)
    palm = unit(BACK - side * ACROSS)  # half turned to its fellow
    palm = unit(palm - (palm @ way) * way)
    return FORK + side * SPLIT * ACROSS, way, palm


def lay(which, s):
    """The forearm part's own points to where they stand: a matrix and a shift, for forearm `which` on side `s` (1 left, -1 right). The part
    is a right hand (palm +z, thumb -x, talons down): the left arm's outer and the right arm's inner are its mirror."""
    at, way, palm = frame(which)
    up = -way
    across = np.cross(up, palm)
    M = np.stack([across, up, palm], 1)  # (the part's x, y and z as they stand on the left side, for a right hand)
    if which == 'A':
        M = M @ np.diag([-1.0, 1.0, 1.0])  # the left arm's outer paw is a left hand
    M = np.diag([s, 1.0, 1.0]) @ M  # (the right arm is the left's mirror)
    root = np.array([0.0, ELBOW_AT * ARM, 0.0])
    return M, np.array([s, 1.0, 1.0]) * at - M @ root


def placed(which, s, points):
    M, t = lay(which, s)
    return np.asarray(points, float) @ M.T + t


def spot(which, s, own):
    """A point of the forearm part (its own frame, as grown) where it stands."""
    return placed(which, s, np.asarray(own, float).reshape(1, 3))[0]
