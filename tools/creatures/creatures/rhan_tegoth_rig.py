"""
Rhan-Tegoth's bones (docs/creature_models/rhan_tegoth.md, Phase 18b): where each joint is at rest, and what each piece of him rides.

His globe of a body is `root`, with `low` (the haunches, which it sits back on) and `breast` (the upper front, which the head is thrust from) for
its give; `head` bulges forward from the breast with the `prob` of five joints, three eyes (each sinks into its folds and comes up again, and
turns) and three folds of gill a side. Six limbs alike, `fL fR` the front pair, `mL mR` the central, `hL hR` the hind: each five joints of one
length (rhan_tegoth_arc.py), a `paw` and the two jaws of its claw. Eight locks of four joints on the head and under the proboscis. The fur rides
four bones of its own, over the globe and the head, so that it is combed over the skin as he turns. The `hide` he feeds on has five along it.
His left is +x, he faces +z; metres.
"""

from __future__ import annotations

from math import cos, pi, sin

import numpy as np

import rhan_tegoth_arc as arc
from rhan_tegoth_arc import unit

MIDDLE = np.array([0.0, 1.60, -0.16])  # the globe's middle
GLOBE = np.array([0.975, 1.05, 0.98])  # its half size
LOW, BREAST = np.array([0.0, 1.10, -0.42]), np.array([0.0, 1.92, 0.24])
HEAD = np.array([0.0, 2.10, 0.66])  # what the head turns about, in the neck that is hardly one
FACE = np.array([0.0, 2.26, 1.00])  # the middle of its ball
HEAD_K = 1.10  # metres to the height of the head as it was generated

PROB = 5
EYES = ('eye0', 'eye1', 'eye2')  # the high one, his left's, his right's
GILLS = tuple(f'gill{i}{s}' for i in range(3) for s in 'LR')

LIMBS = ('fL', 'fR', 'mL', 'mR', 'hL', 'hR')
BONE = 0.414  # each of a limb's five bones
CLAW = 0.68  # metres to the height of the claw as it was generated
WRIST_AT, TIPS_AT = np.array([-0.02, 0.785, -0.095]), np.array([0.0, 0.012, 0.115])  # in the claw's own frame: the ring it is cut at, the points of its jaws
HINGE = {'A': np.array([0.262, 0.475, 0.060]), 'B': np.array([-0.262, 0.460, 0.060])}  # what each jaw turns about (A is on its +x)
PAIR = {  # each pair's left: the shoulder in the globe; the points of its claw on the ground; the way it bows; the way the claw points; the way the palm faces
    'f': ((0.65, 1.74, 0.30), (1.05, 0.0, 1.38), (0.12, 1.00, 0.33), (0.17, -0.87, 0.47), (-0.35, -0.40, -0.94)),
    'm': ((0.79, 1.40, -0.06), (1.70, 0.0, 0.10), (0.34, 1.00, 0.06), (0.46, -0.88, 0.08), (-0.98, -0.40, -0.17)),
    'h': ((0.62, 1.24, -0.57), (1.20, 0.0, -1.40), (0.20, 1.00, -0.29), (0.27, -0.88, -0.39), (-0.57, -0.40, 0.82)),
}
CURL = -0.50  # how a limb hangs: its inner half bent the more, so that it comes down straight to its claw
ODD = {'fR': (0.03, -0.05), 'mR': (-0.04, 0.06), 'hR': (0.02, 0.05)}  # so that no pair stands like a mirror: the claw further out, and ahead

LOCKS = 8
LOCK_BONES = 4
LOCK = 0.80  # how long one is
FURS = {'furT': 'breast', 'furM': 'root', 'furB': 'low', 'furH': 'head'}
HIDE_BONES = 5
HIDE = (1.22, 0.86)  # the hide's length, from hand to hand, and its breadth


def sign(s):
    return 1.0 if s[-1] == 'L' else -1.0


def limb(s):
    """A limb as it stands: its shoulder, the points of its claw, the way it bows, the way the claw points and the way the palm faces."""
    m = np.array([sign(s), 1.0, 1.0])
    shoulder, claw, bow, aim, palm = (np.asarray(v, float) * m for v in PAIR[s[0]])
    out, ahead = ODD.get(s, (0.0, 0.0))
    aim = unit(aim)
    return shoulder, claw + [sign(s) * out, 0.0, ahead], bow, aim, arc.square(palm, aim)


def frame(aim, palm):
    """A claw's turn from its own frame (its points down -y, its palm to +z), its columns."""
    palm = arc.square(palm, aim)
    return np.stack([np.cross(-aim, palm), -aim, palm], 1)


def paw_place(q, aim, palm, tips):
    """Points of the claw's own frame set in the world, the points of its jaws at `tips`."""
    return tips + (np.asarray(q, float) - TIPS_AT) * CLAW @ frame(aim, palm).T


def chain(s):
    """A limb's six joints at rest, and the way square to the plane it bends in."""
    shoulder, claw, bow, aim, palm = limb(s)
    return arc.curve(shoulder, paw_place(WRIST_AT, aim, palm, claw), bow, BONE, curl=CURL)


def prob_line():
    """The proboscis's joints, from its root in the face to its mouth: read off the piece (rhan_tegoth_pieces.py `PROB_LINE`)."""
    import rhan_tegoth_pieces as pieces
    return pieces.head_place(np.asarray(pieces.PROB_LINE))


def lock_root(k):
    """Where a lock leaves the head: the way out from the ball's middle, and how the rest of it is thrown. Five on the crown and behind the
    ears it has not, three under the proboscis."""
    crown = [(-92, 30), (-40, 58), (8, 66), (52, 54), (100, 26)]
    beard = [(-34, -46), (3, -58), (37, -44)]
    yaw, pitch = np.radians((crown + beard)[k])
    if k < 5:  # (about the back of the head: yaw 0 straight back)
        out = np.array([-sin(yaw) * cos(pitch), sin(pitch), -cos(yaw) * cos(pitch)])
        fall = unit(np.array([1.05 * out[0], -0.52 + 0.10 * sin(2.3 * k), -0.42 + 0.35 * abs(sin(yaw))]))
    else:
        out = np.array([-sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch)])
        fall = unit(np.array([0.75 * out[0], -0.95, 0.30 + 0.08 * sin(1.9 * k)]))
    return out, fall


def lock(k):
    """A lock's joints: up out of the head and over, as a snake lies."""
    out, fall = lock_root(k)
    ball = np.array([0.40, 0.43, 0.42]) if k < 5 else np.array([0.36, 0.36, 0.36])
    root = FACE + [0.0, 0.0, -0.06] + ball * out
    long = LOCK * (1.0 + 0.10 * sin(2.7 * k + 0.4)) * (1.0 if k < 5 else 0.82)
    side = np.cross(out, fall)
    pts = [root - 0.05 * out]
    for i in range(LOCK_BONES):
        t = (i + 0.5) / LOCK_BONES
        way = unit(out * (1.0 - t) ** 1.4 * 1.1 + fall * t ** 0.8 + side * 0.55 * sin(2 * pi * t + 1.7 * k))
        pts.append(pts[-1] + way * long / LOCK_BONES)
    return np.array(pts)


def hide_at(k):
    """Where a bone of the hide is at rest: along it from his left hand to his right, before the breast."""
    t = (k + 0.5) / HIDE_BONES
    return np.array([HIDE[0] * (0.5 - t), 1.28, 1.36])


def bones(sk):
    """The skeleton filled: parents before children."""
    import rhan_tegoth_pieces as pieces
    sk.bone('root', None, MIDDLE, MIDDLE + [0.0, 0.0, 0.5])
    sk.bone('low', 'root', LOW, LOW + [0.0, -0.3, -0.2], kin=('breast',))
    sk.bone('breast', 'root', BREAST, BREAST + [0.0, 0.15, 0.3], kin=('low',))
    sk.bone('head', 'breast', HEAD, FACE, kin=('root',))
    line = prob_line()
    for i in range(PROB):
        sk.bone(f'prob{i}', 'head' if i == 0 else f'prob{i - 1}', line[i], line[i + 1], kin=('head',) if i < 2 else ())
    for i, n in enumerate(EYES):
        at = pieces.head_place(np.asarray(pieces.EYES[i][0]))
        sk.bone(n, 'head', at, at + unit(at - FACE) * 0.12)
    for i in range(3):
        for s in 'LR':
            a, b = pieces.gill_line(i, s)
            sk.bone(f'gill{i}{s}', 'head' if i == 0 else 'breast', a, b, kin=('root', 'head', 'breast'))
    for s in LIMBS:
        up = {'f': 'breast', 'm': 'root', 'h': 'low'}[s[0]]
        near = ('root', 'low', 'breast')
        p, _ = chain(s)
        for i in range(arc.BONES):
            sk.bone(f'{s}{i}', up if i == 0 else f'{s}{i - 1}', p[i], p[i + 1], kin=near if i < 2 else (f'{s}{i - 2}',))
        _, claw, _, aim, palm = limb(s)
        sk.bone('paw' + s, f'{s}{arc.BONES - 1}', p[-1], paw_place([0.0, 0.36, 0.05], aim, palm, claw), kin=(f'{s}{arc.BONES - 2}',))
        for j, at in HINGE.items():
            sk.bone('jaw' + j + s, 'paw' + s, paw_place(at, aim, palm, claw), paw_place([0.06 if j == 'A' else -0.06, 0.0, 0.11], aim, palm, claw))
    for k in range(LOCKS):
        p = lock(k)
        for i in range(LOCK_BONES):
            sk.bone(f'lock{k}{"abcd"[i]}', 'head' if i == 0 else f'lock{k}{"abcd"[i - 1]}', p[i], p[i + 1], kin=('breast', 'root', 'head') if i < 2 else ())
    for n, on in FURS.items():
        sk.bone(n, on, sk.head[sk.index(on)] if on == 'head' else MIDDLE, None, kin=('root', 'low', 'breast', 'head'))
    for k in range(HIDE_BONES):
        sk.bone(f'hide{k}', 'root', hide_at(k), hide_at(k) + [-0.12, 0.0, 0.0], kin=(f'hide{k - 1}',) if k else ())
    return sk
