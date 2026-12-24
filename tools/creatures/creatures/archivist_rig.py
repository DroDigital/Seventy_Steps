"""
The archivist's bones and where his things hang at rest (docs/creature_models/yithian_archivist.md): the Yithian's own cone, members and organs
(yithian_rig.py, read and never changed: "they are one race"), but for the weapon, and what is his. Three satchels hang on two straps that lie
crossed about the cone, where it widens under them and holds them up; the front one's flap falls open and the mirror-machine stands up out of it;
a book in its metal case lies in the right nipper; and one of the feelers under the globe holds the pen.
"""

from __future__ import annotations

import numpy as np

import archivist_pieces as pieces
import yithian_rig as race
from pieces import unit
from shelled import Skin
from yithian_whole import WALL

WALLS = np.array(WALL)
SCALE = np.array([3.30, 3.30, 4.40])  # a satchel's size, of Orne's: 42 cm wide, 47 tall and 22 deep, for "great" books
BAGS = ((4.0, 1.290, -2.0), (74.0, 1.175, 3.0), (-77.0, 1.145, -4.0))  # which way round each hangs (degrees, by his left), how high its top is, how it tips
STRAPS = ((74.0, 1.115, 1.485), (-77.0, 1.085, 1.500))  # each strap: which way round it is lowest, how high it is there and across from there
STRAP = (0.036, 0.006)  # half its width and half its thickness
HOLD = np.array([0.47, 0.56, 0.0])  # in the nipper as generated: between its jaws, where the case is gripped
CASE = np.array([0.56, 0.420, 0.112])  # how long, how wide and how thick
GRIP = 0.17  # how far in from its near end it is held
PEN = (0.36, 0.0135)  # how long, and half through
MACHINE = {'mirror': 0.30, 'wheel': 0.185, 'axle': 0.40, 'stay': 0.30}  # the mirror through, a wheel through, the lengths of the rods
AXLE, FACE, DEEP = 0.115, 0.265, 0.105  # above the satchel's bottom: the wheels' axle and the mirror's middle; and out from its back


def wall(y):
    return np.interp(np.asarray(y, float) / race.CONE_H, *WALLS.T)


# -- the satchels ----------------------------------------------------------------------------------------------------------------------------------


def _bag(k):
    """A satchel's frame (columns across, up, out) and where the middle of its back's bottom edge is."""
    az, top, tip = BAGS[k]
    a = np.radians(az)
    out, across = np.array([np.sin(a), 0.0, np.cos(a)]), np.array([np.cos(a), 0.0, -np.sin(a)])
    tall = pieces.SIZE[1] * SCALE[1]
    low = top - tall
    slope = np.arctan2(wall(low) - wall(top), tall)
    up = unit(np.array([0.0, np.cos(slope), 0.0]) - out * np.sin(slope))
    r = np.radians(tip)
    x, y = across * np.cos(r) + up * np.sin(r), up * np.cos(r) - across * np.sin(r)
    return np.stack([x, y, np.cross(x, y)], 1), out * (wall(low) + 0.012) + [0.0, low, 0.0]


FRAMES = [_bag(k) for k in range(3)]
AXES = [f for f, _ in FRAMES]  # (columns: across the bag, up it, and out from him)


def bag_place(k, q):
    f, at = FRAMES[k]
    return at + (np.asarray(q, float) * SCALE) @ f.T


def in_bag(k, p):
    """A place told in metres in a satchel's frame."""
    f, at = FRAMES[k]
    return at + np.asarray(p, float) @ f.T


HINGE = (0.0, 0.129, 0.004)  # the flap's, in the satchel's own size


# -- the machine, in the front satchel's frame -------------------------------------------------------------------------------------------------------


def disc_place(name, q):
    """The clasp as generated (one high, its faces along z), as the mirror or as a wheel: metres in the satchel's frame."""
    q = np.asarray(q, float) - [0.0, 0.5, 0.0]
    if name == 'mirror':
        d = MACHINE['mirror']
        return q * [d, d, 0.30 * d] + [0.0, FACE, DEEP + 0.012]
    d, s = MACHINE['wheel'], {'wheelL': 1.0, 'wheelR': -1.0}[name]
    p = q * [d, d, 0.22 * d]
    return np.stack([s * p[:, 2] if p.ndim > 1 else s * p[2], p[..., 1], -s * p[..., 0]], -1) + [s * 0.168, AXLE, DEEP]


RODS = {'axle': ((-0.200, AXLE, DEEP), (0.200, AXLE, DEEP)), 'stayL': ((0.118, AXLE - 0.05, DEEP + 0.028), (0.128, FACE + 0.125, DEEP - 0.010)),
        'stayR': ((-0.118, AXLE - 0.05, DEEP + 0.028), (-0.128, FACE + 0.125, DEEP - 0.010))}


def along(a, b, thick, q):
    """The tube as generated (one long, along y), laid from `a` to `b`, `thick` half through."""
    a, b, q = np.asarray(a, float), np.asarray(b, float), np.asarray(q, float)
    y = unit(b - a)
    x = unit(np.cross(y, [0.31, 0.17, 0.93]))
    k = thick / 0.0215
    return a + (q[..., 1:2] * (b - a)) + (q[..., :1] * k) * x + (q[..., 2:3] * k) * np.cross(x, y)


def rod_place(name, q):
    a, b = RODS[name]
    return along(a, b, 0.0105, q)


# -- the case, in the right nipper -------------------------------------------------------------------------------------------------------------------


def case_place(q):
    """The box as generated (one high, .8 through both ways, one plate of its front slanted), drawn flat: its length on from the claw."""
    q = (np.asarray(q, float) - [0.0, 0.5, 0.0]) / [0.8, 1.0, 0.8]
    f = race.CLAWS['R']
    at = race.claw_place('R', HOLD) + f[:, 0] * (0.5 * CASE[0] - GRIP)
    return at + (q[..., 1:2] * CASE[0]) * f[:, 0] + (q[..., 2:3] * CASE[2]) * f[:, 1] + (q[..., :1] * CASE[1]) * f[:, 2]


BOOKS = {1: ((0.03, 0.262, 0.105), (0.30, 0.50, 0.085), 5.0), 2: ((-0.04, 0.240, 0.100), (0.27, 0.46, 0.095), -7.0)}  # the case that stands up out of each side satchel: its middle there, its size, how it leans


def book_place(k, q):
    """The same box in a side satchel, its top edge up out of it."""
    at, size, lean = BOOKS[k]
    q = (np.asarray(q, float) - [0.0, 0.5, 0.0]) / [0.8, 1.0, 0.8] * size
    r = np.radians(lean)
    return in_bag(k, np.stack([q[..., 0] * np.cos(r) - q[..., 1] * np.sin(r), q[..., 0] * np.sin(r) + q[..., 1] * np.cos(r), q[..., 2]], -1) + at)

# -- the pen, at the end of the feeler before the globe

PEN_LINE = race.FEELER_LINES[0]
PEN_WAY = unit([0.30, -0.62, 0.66])


def pen_place(q):
    end = PEN_LINE.P[-1]
    return along(end - PEN_WAY * 0.60 * PEN[0] + [0.0, 0.01, 0.0], end + PEN_WAY * 0.40 * PEN[0] + [0.0, 0.01, 0.0], PEN[1], q)


# -- the bones ---------------------------------------------------------------------------------------------------------------------------------------


class Unarmed(Skin):
    """The race's skeleton without the army's weapon."""

    def bone(self, name, parent, head, tail=None, kin=()):
        if name == 'weapon':
            self.kin['weapon'] = set()  # (yithian_rig.py tells its creases by name)
            return None
        return super().bone(name, parent, head, tail, kin)


OWN = ('satchel0', 'flap0', 'satchel1', 'flap1', 'satchel2', 'flap2', 'mirror', 'wheelL', 'wheelR', 'case', 'pen')


def bones():
    sk = race.bones(Unarmed())
    del sk.kin['weapon']
    for name, near in sk.kin.items():
        near.discard('weapon')
    for k in range(3):
        sk.bone(f'satchel{k}', 'coneHi', bag_place(k, (0.0, 0.118, 0.0)), bag_place(k, (0.0, 0.0, 0.025)), kin=('coneMid', 'coneLo', 'apex'))
        sk.bone(f'flap{k}', f'satchel{k}', bag_place(k, HINGE), bag_place(k, (0.0, 0.080, 0.050)), kin=('coneHi', 'apex'))
    at = [0.0, AXLE, DEEP]
    sk.bone('mirror', 'satchel0', in_bag(0, at), in_bag(0, [0.0, FACE + 0.13, DEEP]), kin=('flap0', 'coneHi', 'coneMid'))
    for s, x in (('L', 0.168), ('R', -0.168)):
        sk.bone('wheel' + s, 'mirror', in_bag(0, [x, AXLE, DEEP]), in_bag(0, [x, AXLE + 0.09, DEEP]), kin=('satchel0', 'flap0'))
    sk.bone('case', 'wristR', race.claw_place('R', HOLD), case_place(np.array([0.0, 1.0, 0.0])), kin=('pincerAR', 'pincerBR', 'armR4'))
    sk.bone('pen', 'tendEnd0', PEN_LINE.P[-1], pen_place(np.array([0.0, 1.0, 0.0])), kin=('tendTip0', *(f'{n}{k}' for n in ('tendEnd', 'tendTip') for k in (1, 7))))
    return sk


# -- the straps --------------------------------------------------------------------------------------------------------------------------------------


def loop(k, P, T, n=30):
    """A strap at rest: drawn tight about the cone in its own tilted plane (the hull of the skin `P`, `T` there). Its places and three ways at
    each: along it, across it, and off the hide."""
    from scipy.spatial import ConvexHull
    az, low, high = STRAPS[k]
    a = np.radians(az)
    out = np.array([np.sin(a), 0.0, np.cos(a)])
    p, q = out * wall(low) + [0.0, low, 0.0], -out * wall(high) + [0.0, high, 0.0]
    x, side = unit(p - q), np.cross([0.0, 1.0, 0.0], out)
    m = unit(np.cross(side, x))
    d = (P - p) @ m
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
    e = e[d[e[:, 0]] * d[e[:, 1]] < 0.0]
    t = (d[e[:, 0]] / (d[e[:, 0]] - d[e[:, 1]]))[:, None]
    c = P[e[:, 0]] * (1 - t) + P[e[:, 1]] * t
    c = c[np.hypot(c[:, 0], c[:, 2]) < 0.50]
    flat = np.stack([(c - p) @ x, (c - p) @ side], 1)
    ring = flat[ConvexHull(flat).vertices]
    ring = np.concatenate([ring, ring[:1]])
    s = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(ring, axis=0), axis=1))])
    u = np.linspace(0.0, s[-1], n, endpoint=False)
    r = np.stack([np.interp(u, s, ring[:, j]) for j in range(2)], 1)
    for _ in range(2):  # (leather does not turn a corner)
        r = 0.25 * np.roll(r, 1, 0) + 0.5 * r + 0.25 * np.roll(r, -1, 0)
    at = p + r[:, :1] * x + r[:, 1:] * side
    way = unit(np.roll(at, -1, 0) - np.roll(at, 1, 0))
    flat = unit(np.stack([at[:, 0], np.zeros(n), at[:, 2]], 1))
    off = unit(flat * 0.96 + [0.0, 0.28, 0.0])
    off = unit(off - way * (off * way).sum(1, keepdims=True))
    return at + off * 0.016, way, np.cross(off, way), off
