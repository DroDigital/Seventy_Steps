"""
Hastur's bones (docs/creature_models/hastur.md, Phase 18c): where each joint is at rest, and what each piece of him rides.

He has no spine, for there is nobody in the mantle: his `chest` (the collar and the shoulders) hangs in the air by itself and everything else of him
hangs from it. The mantle is twelve columns of four bones round him, `c<ij><k>`, from the seam down the front round his left and his back to the
seam again. Fourteen long tatters of eight, `s<ij><k>`, fall over it and trail three metres behind; ten short ones of three, `t<ij><k>`, from under
the collar. The `hood` has its peak, brow, nape and two cheeks, the `dark` in it, and the `face` that comes out of that. An arm is two bones that are
never seen, in a sleeve with two more in its hanging mouth, and a hand of eleven. The `sign` is the clasp. Within the mantle hang the curtains of
the way down, `in<k><s>`, and the `light` at the end. His left is +x, he faces +z; metres.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import hastur_cloth as cloth
from hastur_cloth import radial, unit

AXIS = 0.27  # how far ahead of his ground point the mantle's middle line stands
CHEST = np.array([0.0, 5.45, AXIS])
HOOD = np.array([0.0, 5.72, 0.16])  # what the hood turns about
HOODS = {'peak': (0.0, 6.92, 0.20), 'brow': (0.0, 6.62, 0.95), 'nape': (0.0, 6.12, -0.12), 'cheekL': (0.44, 6.10, 0.66), 'cheekR': (-0.44, 6.10, 0.66)}
FACE = np.array([0.0, 6.14, 0.42])  # the middle of the face, come out of the dark
DARK = np.array([0.0, 6.12, 0.30])
SIGN = np.array([0.0, 5.30, 0.90])  # the clasp at his breast

COLUMN = np.radians(15.0 + 30.0 * np.arange(12))
COLUMN_BONES = (1.65, 1.60, 1.25, 1.05)
LONG = np.radians(27.0 + 306.0 / 13.0 * np.arange(14))
LONG_BONES = (1.0625,) * 8
SHORT = np.radians(42.0 + 276.0 / 9.0 * np.arange(10))
SHORT_BONES = (1.0, 1.0, 1.0)
TOPS = {'c': 5.20, 's': 5.60, 't': 5.62}  # how high each hangs from
OFFS = {'c': -0.05, 's': 0.05, 't': 0.10}  # how far off the crests of the mantle's folds each lies

SHOULDER = np.array([0.55, 5.46, 0.36])  # his left's
ARM, FORE = 1.52, 1.50
HANGS = unit(np.array([0.13, -0.93, 0.34]))  # the way his left arm hangs at rest
FINGERS = 5  # the thumb first
INNER = ('in0L', 'in0R', 'in1L', 'in1R')


def sign(s):
    return 1.0 if s[-1] == 'L' else -1.0


def name(kind, i, j):
    return f'{kind}{i:02d}{j}'


STRANDS = (('c', COLUMN, COLUMN_BONES), ('s', LONG, LONG_BONES), ('t', SHORT, SHORT_BONES))
NAMES = {kind: [[name(kind, i, j) for j in range(len(bones))] for i in range(len(at))] for kind, at, bones in STRANDS}


@lru_cache(maxsize=1)
def _crest():
    import hastur_cut as cut
    import hastur_robe as robe

    def make():
        ys, mid, ang, out = robe.round_()
        return {'ys': ys, 'mid': mid, 'ang': ang, 'out': out}
    d = cut.kept('round', (robe.K, robe.WIDE, robe.DEEP, robe.OFF), make)
    return d['ys'], d['mid'], d['ang'], d['out']


def around(theta, y, off=0.0):
    """The points on the crests of the mantle's folds at angles round him and heights, `off` metres further out."""
    from scipy.interpolate import RegularGridInterpolator
    ys, mid, ang, out = _crest()
    full = np.concatenate([out, out[:, :1]], 1)
    full = (np.roll(full[:, :-1], 1, 1) + 2 * full[:, :-1] + np.roll(full[:, :-1], -1, 1)) / 4
    full = np.concatenate([full, full[:, :1]], 1)
    f = RegularGridInterpolator((ys, np.concatenate([ang, [np.pi]])), full, bounds_error=False, fill_value=None)
    theta, y = np.broadcast_arrays(np.asarray(theta, float), np.asarray(y, float))
    a = (theta + np.pi) % (2 * np.pi) - np.pi
    r = f(np.stack([np.clip(y, ys[0], ys[-1]), a], -1)) + off
    p = radial(theta) * r[..., None]
    p[..., 1] = y
    p[..., 2] += np.interp(y, ys, mid)
    return p


@lru_cache(maxsize=None)
def rest(kind):
    """How a kind of strand hangs at rest: its tops, its feet, the way it stands off the straight line between them, and its headings on the ground."""
    theta = {k: t for k, t, _ in STRANDS}[kind]
    off, top = OFFS[kind], TOPS[kind]
    u = np.linspace(0.0, 1.0, cloth.HANG)
    y = top + (0.30 - top) * u
    p = np.stack([around(theta, h, off) for h in y], 1)
    if kind != 'c':  # (they come from inside the mantle's shoulders, out from under the collar's edge)
        under = cloth.smooth(_collar(theta)[:, None] - 0.42, _collar(theta)[:, None] - 0.02, y[None])
        p -= radial(theta)[:, None] * ((off + 0.10) * under)[:, :, None]
    foot = p[:, -1] + radial(theta) * 0.16
    foot[:, 1] = cloth.FLOOR + (0.05 if kind != 'c' else 0.0)
    p[:, -1] = foot
    line = p[:, :1] * (1 - u[None, :, None]) + foot[:, None] * u[None, :, None]
    r = radial(theta)
    side = np.cross(cloth.UP, r)
    v = p - line
    shape = np.stack([np.einsum('knd,kd->kn', v, r), v[:, :, 1], np.einsum('knd,kd->kn', v, side)], -1)
    return {'theta': theta, 'top': p[:, 0], 'foot': foot, 'shape': shape}


def _collar(theta):
    """How high the collar's edge is over each strand: lowest at the clasp."""
    a = np.abs(np.degrees((np.asarray(theta, float) + np.pi) % (2 * np.pi) - np.pi))
    return np.interp(a, (0.0, 30.0, 55.0, 85.0, 180.0), (5.05, 5.20, 5.40, 5.50, 5.46))


def headings(theta, drag=0.0, turn=0.0):
    """The ways K strands lie along the ground past their hems, (K, LIE, 3): out at first, then trailing round behind him: more so by `drag`
    (1: all of them straight back), and all of that swept round by `turn` radians."""
    a = (np.asarray(theta, float) + np.pi) % (2 * np.pi) - np.pi
    behind = np.where(a >= 0, np.pi, -np.pi)
    s = cloth.GROUND[None, :]
    share = (0.50 + 0.42 * np.asarray(drag, float)) * cloth.smooth(0.15, 2.6 - 1.2 * np.asarray(drag, float), s)
    way = a[:, None] + (behind - a)[:, None] * share + np.asarray(turn, float) * cloth.smooth(0.2, 4.0, s)
    return radial(way)


@lru_cache(maxsize=None)
def rest_joints(kind):
    """A kind of strand's joints at rest: (K, n + 1, 3), and the way out at each bone (K, n, 3)."""
    g = rest(kind)
    bones = {k: b for k, _, b in STRANDS}[kind]
    r = radial(g['theta'])
    along = headings(g['theta']) if kind == 's' else np.repeat(r[:, None], cloth.LIE, 1)
    points, outs = cloth.drape(g['top'], g['foot'], g['shape'], r, r, along, np.zeros(len(r)))
    joints, way = [], []
    for k in range(len(r)):
        j, at = cloth.march(points[k], bones)
        joints.append(j)
        mid = 0.5 * (at[:-1] + at[1:])
        way.append(unit(np.stack([np.interp(mid, np.arange(len(points[k])), outs[k][:, c]) for c in range(3)], -1)))
    return np.array(joints), np.array(way)


# -- the arms ------------------------------------------------------------------------------------------------------------------------------

HAND = 1.38  # metres to the height of the hand as it was generated
LONGER = 1.28  # how much longer its fingers are drawn than they were
WRIST = np.array([0.02, 0.10, 0.0])  # in the hand's own frame (the right's: fingers +y, palm +z, thumb +x), one high: where it joins the arm
KNUCKLE = {0: ((0.16, 0.26, 0.02), (0.36, 0.42, 0.02)), 1: ((0.10, 0.50, 0.0), (0.13, 0.72, 0.0)), 2: ((0.02, 0.53, 0.0), (0.02, 0.77, 0.0)),
           3: ((-0.06, 0.51, 0.0), (-0.09, 0.74, 0.0)), 4: ((-0.13, 0.45, 0.0), (-0.19, 0.63, 0.0))}  # each finger's two joints (thumb, fore, ..., little)
TIP = {0: (0.47, 0.50, 0.02), 1: (0.15, 0.90, 0.0), 2: (0.03, 1.0, 0.0), 3: (-0.11, 0.95, 0.0), 4: (-0.24, 0.80, 0.0)}
KNUCKLES = 0.46  # past this height the fingers are drawn out


def drawn_out(q):
    """A place in the hand's own frame with its fingers drawn out."""
    q = np.array(q, float)
    q[..., 1] = q[..., 1] + np.maximum(q[..., 1] - KNUCKLES, 0.0) * (LONGER - 1.0)
    return q


def mirrored(v, s):
    return np.asarray(v, float) * [1.0 if s == 'L' else -1.0, 1.0, 1.0]


def arm(s):
    """An arm at rest: its shoulder, elbow, wrist, the way its fingers point and the way its palm faces."""
    root, way = mirrored(SHOULDER, s), mirrored(HANGS, s)
    palm = np.array([-sign(s), 0.0, 0.0])
    return root, root + way * ARM, root + way * (ARM + FORE), way, unit(palm - way * (palm @ way))


def hand_frame(aim, palm, s):
    """A hand's turn from its own frame, its columns; the left is the right's looking-glass self."""
    aim = unit(aim)
    palm = unit(np.asarray(palm, float) - aim * (np.asarray(palm, float) @ aim))
    return np.stack([np.cross(aim, palm) * (1.0 if s == 'R' else -1.0), aim, palm], 1)


def hand_place(q, s, wrist=None, aim=None, palm=None):
    """Points of the hand's own frame where they are at rest (or for a wrist, an aim and a palm)."""
    _, _, w, a, p = arm(s)
    f = hand_frame(a if aim is None else aim, p if palm is None else palm, s)
    return (w if wrist is None else wrist) + (drawn_out(q) - WRIST) * HAND @ f.T


def bones(sk):
    sk.bone('root', None, (0.0, 0.0, 0.0))
    sk.bone('chest', 'root', CHEST)
    sk.bone('hood', 'chest', HOOD)
    for n, at in HOODS.items():
        sk.bone(n, 'hood', at)
    sk.bone('dark', 'hood', DARK)
    sk.bone('face', 'hood', FACE)
    sk.bone('sign', 'chest', SIGN)
    for kind, theta, lengths in STRANDS:
        joints, _ = rest_joints(kind)
        for i in range(len(theta)):
            for j in range(len(lengths)):
                sk.bone(NAMES[kind][i][j], 'chest' if j == 0 else NAMES[kind][i][j - 1], joints[i, j], joints[i, j + 1])
    for s in 'LR':
        root, elbow, wrist, way, _ = arm(s)
        sk.bone('arm' + s, 'chest', root, elbow)
        sk.bone('fore' + s, 'arm' + s, elbow, wrist)
        sk.bone('cuff0' + s, 'fore' + s, wrist - way * 0.35, wrist + way * 0.15)
        sk.bone('cuff1' + s, 'cuff0' + s, wrist + way * 0.15, wrist + way * 0.65)
        sk.bone('palm' + s, 'fore' + s, wrist, hand_place(KNUCKLE[2][0], s))
        for k in range(FINGERS):
            a, b = KNUCKLE[k]
            sk.bone(f'f{k}a{s}', 'palm' + s, hand_place(a, s), hand_place(b, s))
            sk.bone(f'f{k}b{s}', f'f{k}a{s}', hand_place(b, s), hand_place(TIP[k], s))
    sk.bone('grasp', 'chest', 0.5 * (hand_place(KNUCKLE[2][0], 'L') + hand_place(KNUCKLE[2][0], 'R')))
    for n in INNER:
        sk.bone(n, 'chest', (0.45 * sign(n), 4.95, 0.45 if n[2] == '0' else 0.12))
    sk.bone('light', 'chest', (0.0, 3.0, -0.10))
    return sk
