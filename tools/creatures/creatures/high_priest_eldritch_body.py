"""
What wore the High Priest's silk (docs/creature_models/high_priest.md; Phase 16c, 2026-12-22): the hide of his second body, made one
closed skin from the shape Tripo AI gave it (`build/high_priest_eldritch/body.npz`, unrigged; the sheet has the task), a seated hill of
greyish-white blubber with two thick forelimbs. The generated body wears a veil of its own, split before over a snout and two bead eyes,
and sits in a mound of silk of its own: both are cut away here. Its flanks, back and breast are Tripo's, their great folds deepened; what
the veil hid is a blunt, sloping, featureless head and nape, drawn to fill the mask it wears now from within (high_priest_mask.py, laid by
SEAT); what the silk hid is its haunch run on round and down to the floor, drawn in enough to lie in the slid robe. The forelimbs (high_priest_eldritch_limb.py)
grow out of the flanks in one mass with them.

All as distance fields on a grid (tripo_shaped.py's way), kept in the work folder. `source` says where on Tripo's body each point of the
skin takes its colour. Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

import hashlib
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..'))
import high_priest_eldritch_limb as limb  # noqa: E402
import high_priest_mask as mask  # noqa: E402
import tripo_field  # noqa: E402
from high_priest_eldritch_tripo import cut, ellipsoid, hide, made, sample, union  # noqa: E402,F401
from region_skin import smooth  # noqa: E402

WORK = 'high_priest_eldritch'
VOXEL = 0.013
SHAPE = 'v15'  # bumped when a field below changes
# height; how much of its width, and of its depth, the head keeps there: one blunt lump going in and up under the veil
LUMP = ((1.46, 1.0, 1.0), (1.56, 0.96, 1.0), (1.64, 0.88, 0.985), (1.72, 0.76, 0.95), (1.80, 0.62, 0.89), (1.88, 0.53, 0.86), (1.94, 0.59, 0.87),
        (2.00, 0.74, 0.91), (2.08, 0.90, 0.96), (2.18, 1.0, 1.0))
SEAT = (np.eye(3), np.array([0.0, 0.12, 0.10]))  # how the mask lies on it at rest: 12 cm higher than on the robed body, and 10 cm ahead, clear of the breast
MASK = np.array([0.02, 1.90, 0.12]) + SEAT[1]  # the crown bone's joint

BASE = {'at': (0.01, 0.41, -0.05), 'half': (0.45, 0.56, 0.505), 'under': 0.56}  # what lies in the silk: the haunch run on round and down to the floor, which it sits on
FLANK = {'at': (0.0, 0.92, -0.01), 'half': (0.455, 0.76, 0.49), 'arm': 0.235}  # what the forelimbs lay against, made good where they are taken off (`arm`: how much is)
PITS = ((0.31, 0.98, 0.24), (0.17, 0.22, 0.20))  # and the hollow before them: its middle, half its size (the left)
OTHER = (0.0, 0.045, 0.030)  # its right side is its left's, moved by this: Tripo's right is smooth
NARROW = (0.62, 1.0, 0.86)  # under the first height the trunk is this much of Tripo's width, whole again at the second
VEIL = 1.15  # above this Tripo's veil lies on the skin: smoothed away
TOP = (1.10, 1.24)  # over this height Tripo's trunk gives way to the nape, which fills the mask

SPREAD = 70  # how many times a forelimb's hold on the skin is evened over it: about a hand's breadth
_SKIN = []
_HELD = []


def as_left(p):
    """Points of the trunk's right side as places on its left, whose great folds it has too, not level with them."""
    p = np.asarray(p, float)
    return p * [-1.0, 1.0, 1.0] + OTHER


def _hill(q):
    """Tripo's left side: the veil smoothed away over it, the forelimb cut off."""
    veil = smooth(VEIL - 0.07, VEIL + 0.12, q[:, 1])
    f = sample('sharp', q) * (1.0 - veil) + (sample('softer', q) + 0.028) * veil
    return cut(f, FLANK['arm'] - limb.off(q), 0.13)


def _trunk(g):
    """Flanks, back and breast as Tripo made them, the forelimbs, the veil and the silk cut off, drawn in toward the base."""
    x, y, z = g.T
    k = NARROW[2] + (1.0 - NARROW[2]) * smooth(NARROW[0], NARROW[1], y)
    q = np.stack([x / k, y, (z + 0.04) / k - 0.04], 1)
    left = smooth(-0.10, 0.10, x)
    f = _hill(q) * left + _hill(as_left(q)) * (1.0 - left)
    hull = ((np.abs(x) / 0.50) ** 2.6 + (np.abs(z + 0.03) / 0.57) ** 2.6) ** (1 / 2.6)  # (what stands out beyond it at the sides is a forelimb)
    f = cut(f, (hull - 1.0) * 0.5, 0.08)
    down = smooth(0.78, 0.50, y)
    low = np.hypot(x / (0.50 - 0.03 * down), (z + 0.03) / (0.56 - 0.035 * down))
    f = cut(f, (low - 1.0) * 0.5 + 0.4 * smooth(0.72, 1.0, y), 0.08)  # (its haunch made round: Tripo's stands out in a corner behind)
    f = union(f, ellipsoid(g, FLANK['at'], FLANK['half']), 0.09)
    f = union(f, ellipsoid(np.stack([np.abs(x), y, z], 1), *PITS), 0.12)
    f = cut(f, BASE['under'] - y, 0.14)
    return cut(union(f, ellipsoid(g, BASE['at'], BASE['half']), 0.16), 0.004 - y, 0.05)


NAPE = (1.05, 2.262)  # the heights between which the skin is drawn to the mask
MIDDLE = ((1.05, 0.0, 0.0), (1.25, 0.0, 0.0), (1.60, 0.01, 0.05), (1.90, 0.02, 0.18), (2.10, 0.035, 0.30), (2.28, 0.035, 0.33))  # height, x, z: the middle of the nape and the head
ROLLS = (0.050, 0.185)  # the rolls of blubber round it: how deep the crease between two, how far apart
GREAT = 1.15  # how much deeper than Tripo made them the great folds of its flanks and its haunch are
HEAD = ((0.020, 1.80, 0.165), (0.285, 0.44, 0.285))  # the blunt head that fills the mask and bulges behind the fall before: its middle, half its size
TURN = 2.0  # degrees


def _middle(y):
    m = np.asarray(MIDDLE)
    return np.interp(y, m[:, 0], m[:, 1]), np.interp(y, m[:, 0], m[:, 2])


def _drape():
    """The mask's inside but for its fall before, as it lies on the head: how far from the middle at each turn and height, or nan."""
    import high_priest_cloth as cloth
    p, _, _ = cloth.piece('mask')
    p = mask.carried(p[~((p[:, 2] > 0.36) & (p[:, 1] < 2.0))], SEAT)
    cx, cz = _middle(p[:, 1])
    r = np.hypot(p[:, 0] - cx, p[:, 2] - cz)
    j = np.round((np.degrees(np.arctan2(p[:, 0] - cx, p[:, 2] - cz)) + 180.0) / TURN).astype(int) % int(360 / TURN)
    i = np.round((p[:, 1] - NAPE[0]) / 0.01).astype(int)
    rows, cols = int(round((NAPE[1] - NAPE[0]) / 0.01)) + 1, int(360 / TURN)
    out = np.full((rows, cols), np.nan)
    order = np.argsort(i * cols + j, kind='stable')
    key = (i * cols + j)[order]
    start = np.flatnonzero(np.r_[True, key[1:] != key[:-1]])
    for a, b in zip(start, np.r_[start[1:], len(key)]):
        if 0 <= key[a] < rows * cols and b - a >= 3:
            out[divmod(key[a], cols)] = np.percentile(r[order[a:b]], 20)
    return out


def _head(y, turn, cx, cz):
    """How far from the nape's middle the blunt head stands at a height, at each turn round it: under its middle it only widens, down into
    the shoulders, for it has no neck; before, it keeps clear of the fall."""
    below, y = max(0.0, HEAD[0][1] - 0.04 - y), max(y, HEAD[0][1] - 0.04)
    at, half = np.asarray(HEAD[0]), np.asarray(HEAD[1])
    across, ahead = np.sin(turn), np.cos(turn)
    a = (across / half[0]) ** 2 + (ahead / half[2]) ** 2
    b = across * (cx - at[0]) / half[0] ** 2 + ahead * (cz - at[2]) / half[2] ** 2
    c = ((cx - at[0]) / half[0]) ** 2 + ((cz - at[2]) / half[2]) ** 2 + ((y - at[1]) / half[1]) ** 2 - 1.0
    out = np.maximum((-b + np.sqrt(np.maximum(b * b - a * c, 0.0))) / a, 0.05) * (1.0 + 0.75 * below)
    return np.where(ahead > 0.6, np.minimum(out, (at[2] + half[2] - 0.01 - cz) / np.maximum(ahead, 0.6)), out)


def _profile():
    """The nape's and the head's distance from their middle at each height and turn: the smoothest skin that runs from the trunk below up
    under the mask, lying close beneath it wherever it covers and nowhere through it."""
    from scipy.sparse import coo_matrix, diags, eye, kron
    from scipy.sparse.linalg import spsolve
    ys = np.arange(NAPE[0], NAPE[1] + 0.005, 0.01)
    turn = np.radians(np.arange(0, 360, TURN) - 180.0)
    rows, cols = len(ys), len(turn)
    cx, cz = _middle(ys)
    known, hold = np.zeros((rows, cols)), np.zeros((rows, cols))
    reach = np.linspace(0.05, 0.85, 161)
    for i in np.flatnonzero(ys < 1.17):  # the trunk, as it is
        at = np.stack([cx[i] + reach[:, None] * np.sin(turn), np.full((len(reach), cols), ys[i]), cz[i] + reach[:, None] * np.cos(turn)], -1)
        inside = _trunk(at.reshape(-1, 3)).reshape(len(reach), cols) < 0
        known[i], hold[i] = reach[np.argmin(inside, 0)], 1.0
    cloth_in = _drape()[:rows] - 0.02
    over = np.isfinite(cloth_in)
    known[over], hold[over] = cloth_in[over], 0.6
    wide = np.abs(np.abs(np.degrees(turn)) - 92.0) < 38.0
    for i in np.flatnonzero((ys >= 1.17) & (ys < 1.62)):  # the shoulders' slope, as Tripo made it under its veil
        at = np.stack([cx[i] + reach[:, None] * np.sin(turn), np.full((len(reach), cols), ys[i]), cz[i] + reach[:, None] * np.cos(turn)], -1)
        inside = sample('softer', at.reshape(-1, 3)).reshape(len(reach), cols) < -0.035
        far = np.minimum(reach[np.maximum(np.argmin(inside, 0), 1)], 0.33 + 0.60 * (1.72 - ys[i]))  # (one slope from the head to the forelimb: it has no neck and no shoulders)
        free = wide & ~over[i]
        known[i, free], hold[i, free] = far[free], 0.35 * float(smooth(1.62, 1.45, ys[i]))
    for i in np.flatnonzero((ys > 1.18) & (ys < 2.10)):  # the head, wherever the mask hangs clear of it
        ramp = float(smooth(1.18, 1.45, ys[i]) * smooth(2.10, 2.00, ys[i]))
        free = ~over[i] & (np.abs(turn) < np.radians(100.0))
        known[i, free], hold[i, free] = _head(ys[i], turn[free], cx[i], cz[i]), 0.6 * ramp
    lap_y = diags([np.ones(rows - 1), -2 * np.ones(rows), np.ones(rows - 1)], [-1, 0, 1]).tolil()
    lap_y[0, 0], lap_y[-1, -1] = -1.0, -1.0
    ring = coo_matrix((np.r_[np.ones(cols), np.ones(cols), -2 * np.ones(cols)],
                       (np.tile(np.arange(cols), 3), np.r_[(np.arange(cols) + 1) % cols, (np.arange(cols) - 1) % cols, np.arange(cols)])), (cols, cols))
    lap = kron(lap_y.tocsr(), eye(cols)) + kron(eye(rows), ring)
    stiff = 160.0 * (lap.T @ lap)
    r, w = known.copy(), hold.copy()
    for _ in range(6):  # (held down where it would come through the mask, let go where it hangs clear of it)
        r = spsolve((stiff + diags(w.ravel())).tocsc(), (w * known).ravel()).reshape(rows, cols)
        w = np.where(over, np.where(r > known, hold * 12.0, hold * 0.15), hold)
    return ys, r


_PROFILE = []


def _nape(g):
    """What the veil hid: shoulders, nape and a blunt head, sloping forward: the mask lies on it as cloth lies on what it covers."""
    from scipy import ndimage
    if not _PROFILE:
        _PROFILE.append(_profile())
    ys, r = _PROFILE[0]
    cx, cz = _middle(g[:, 1])
    x, z = g[:, 0] - cx, g[:, 2] - cz
    row = np.clip((g[:, 1] - ys[0]) / 0.01, 0, len(ys) - 1)
    col = (np.degrees(np.arctan2(x, z)) + 180.0) / TURN
    slope = np.gradient(r, axis=0) / 0.01
    wide = np.concatenate([r, r[:, :1]], 1)
    lean = np.concatenate([slope, slope[:, :1]], 1)
    f = np.hypot(x, z) - ndimage.map_coordinates(wide, [row, col], order=1, mode='nearest')
    f = f / np.sqrt(1.0 + ndimage.map_coordinates(lean, [row, col], order=1, mode='nearest') ** 2)
    return cut(f, g[:, 1] - NAPE[1], 0.05)


def rolls(g):
    """How far in the hide goes at each place, where one roll of its blubber lies on the next: round it, sagging before, none of them
    level; most about the nape, the breast and the roots of the forelimbs, less down the back, none under the mask or in the silk."""
    x, y, z = g.T
    a = np.arctan2(x, z - 0.02)
    at = (y + 0.075 * np.cos(a) + 0.026 * np.sin(2 * a + 0.4) + 0.032 * np.sin(3 * a + 0.8) + 0.020 * np.sin(5 * a - 1.1) + 0.025 * np.sin(6.0 * y + 2 * a)) / ROLLS[1]
    crease = 1.0 - np.abs(np.sin(np.pi * at)) ** 0.62
    where = smooth(0.74, 1.00, y) * smooth(1.74, 1.54, y) * (0.78 + 0.22 * smooth(-0.6, 0.5, np.cos(a)))
    uneven = 0.76 + 0.24 * np.sin(2 * a + 9.0 * y)
    return ROLLS[0] * crease * where * uneven


def creased(g):
    """The rolls as the hide has them: run out down the forelimbs, whose own wrinkles take over."""
    left, right = limb.along(g), limb.along(g * [-1.0, 1.0, 1.0])
    down = np.maximum(np.where(left[1] < 0.34, left[0], 0.0), np.where(right[1] < 0.34, right[0], 0.0))
    return rolls(g) * smooth(0.55, 0.0, down)


def folds(g):
    """The great folds Tripo gave its left flank and its haunch, over both its sides, not alike: how far out of the smooth hill the hide
    stands at each place, or in."""
    y, z = g[:, 1], g[:, 2]
    left = smooth(-0.10, 0.10, g[:, 0])
    out = np.zeros(len(g))
    for q, much in ((g, left), (as_left(g), 1.0 - left)):
        clear = smooth(0.26, 0.38, limb.off(q)) * smooth(1.22, 1.02, y) * smooth(0.42, 0.55, y)
        out += np.clip(sample('sharp', q) - sample('broad', q), -0.05, 0.05) * clear * much
    return GREAT * out * (0.30 + 0.70 * smooth(0.32, 0.02, z))


def _lump(p):
    """The head rounded in and up where it goes into the veil, so that no corner of it stands under the silk's edge."""
    from scipy.interpolate import PchipInterpolator
    at, wide, deep = np.asarray(LUMP).T
    y = np.clip(p[:, 1], at[0], at[-1])
    cx, cz = _middle(p[:, 1])
    return np.stack([cx + (p[:, 0] - cx) * PchipInterpolator(at, wide)(y), p[:, 1], cz + (p[:, 2] - cz) * PchipInterpolator(at, deep)(y)], 1)


def skin():
    """The hide, one closed skin, dense: points, triangles."""
    if not _SKIN:
        p, t = _grown()
        _SKIN.append((_lump(p), t))
    return _SKIN[0]


def _grown():
    """The skin of the fields above, as they make it; kept in the work folder."""
    import sdf
    from scipy import ndimage
    key = repr((SHAPE, VOXEL, limb.shape(), ROLLS, GREAT, PITS, OTHER, HEAD, sorted(BASE.items()), NARROW, VEIL, TOP, sorted(FLANK.items()), SEAT[1].tolist()))
    path = os.path.join(HERE, '..', 'build', WORK, f'skin_{hashlib.sha1(key.encode()).hexdigest()[:12]}.npz')
    if os.path.exists(path):
        d = np.load(path)
        return d['P'], d['T']
    lo = np.array([-1.02, -0.06, -0.80])
    n = tuple(np.ceil((np.array([1.02, 2.36, 1.10]) - lo) / VOXEL).astype(int) + 1)
    g = tripo_field.grid(lo, n, VOXEL)
    high = smooth(TOP[0], TOP[1], g[:, 1])
    f = _trunk(g) * (1.0 - high) + _nape(g) * high + folds(g)
    left, right = limb.field(g), limb.field(g * [-1.0, 1.0, 1.0])
    f = union(f, np.minimum(left, right), limb.JOINED) + creased(g)
    f = ndimage.gaussian_filter(np.asarray(f, np.float32).reshape(n), 0.7)
    p, q = sdf.surface_nets(f, lo, VOXEL)
    p, q = tripo_field.largest(p, q)
    t = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
    np.savez(path, P=p, T=t)
    return p, t


def _held():
    """How much of the dense skin at each of its points the left and the right forelimb hold: all of it where the skin is the limb's own and
    not the trunk's, run out over a hand's breadth of hide along the skin, so that what lies close beside a limb is not dragged by it."""
    if not _HELD:
        from scipy.sparse import coo_matrix, diags
        from scipy.spatial import cKDTree
        P, T = skin()
        high = smooth(TOP[0], TOP[1], P[:, 1])
        trunk = _trunk(P) * (1.0 - high) + _nape(P) * high
        e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
        a = coo_matrix((np.ones(2 * len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (len(P), len(P))).tocsr()
        a = diags(1.0 / np.maximum(np.asarray(a.sum(1)).ravel(), 1e-9)) @ a
        shares = []
        for s in (1.0, -1.0):
            q = P * [s, 1.0, 1.0]
            w = smooth(-0.05, 0.05, trunk - limb.field(q)) * smooth(-0.55, 0.25, limb.along(q)[0]) * (q[:, 0] > 0.2)
            for _ in range(SPREAD):
                w = a @ w
            shares.append(w)
        _HELD.append((cKDTree(P), *shares))
    return _HELD[0]


def limb_share(p):
    """How much each point is a forelimb's and not the trunk's, and how far down it: (left share, right share, down it)."""
    p = np.asarray(p, float).reshape(-1, 3)
    tree, *shares = _held()
    d, i = tree.query(p, k=4)
    w = 1.0 / np.maximum(d, 1e-4)
    w /= w.sum(1, keepdims=True)
    left, right = ((v[i] * w).sum(1) for v in shares)
    return left, right, limb.along(p * np.stack([np.sign(p[:, 0]) + (p[:, 0] == 0), np.ones(len(p)), np.ones(len(p))], 1))[0]


def source(p):
    """Where on Tripo's body each point of the skin takes its colour, as the trunk's and as a forelimb's, and how much it is the limb's: the
    limb's from where Tripo made that part of it; under the veil the flanks' mirrored upward; in the silk the rim's; all on Tripo's left."""
    p = np.asarray(p, float).reshape(-1, 3)
    left, right, _ = limb_share(p)
    q = np.where(p[:, :1] < 0.0, as_left(p), p)
    high = p[:, 1] > 1.42
    q[high, 1] = np.maximum(2.84 - p[high, 1], 0.95)
    q[:, 1] = np.maximum(q[:, 1], 0.64)
    part = np.maximum(left, right)
    on = part > 0.02
    arm = q.copy()
    if on.any():
        arm[on] = limb.back(p[on] * np.stack([np.where(left[on] >= right[on], 1.0, -1.0), np.ones(on.sum()), np.ones(on.sum())], 1))
    return q, arm, part
