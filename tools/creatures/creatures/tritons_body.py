"""
The triton's body as generated, its hip made one and its fluke grown, and its skin's weights (docs/creature_models/tritons.md, Phase 21a).
Tripo AI made it from the sheet's prompt: a grown man to the hips and one long scaled tail from there down, arms held out level, palms down.
tripo_body.py brought it unrigged to build/tritons/body.npz (`--ahead x`). Here it stands 1.98 m from the fluke's tips to the crown (H of
data/bodies.ts). Two things Tripo made are changed: the tail ended at the waist in an edge that stood out from the skin like a belt, so the
trunk's roundness there is evened over a hand's breadth; and the fluke, narrower than his hips are strong, is widened to a third more.

The weights are laid by where a point is on the body: the column (tail, trunk, neck, head) by its height with a soft joint at each bone's
root, an arm's from the shoulder out, the fingers' by the nearest, the fluke's by its two lobes, and his short curls loose on the skull.
Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import hashlib
import os

import numpy as np

import region_skin as rs
import tripo

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(os.path.dirname(HERE), 'build', 'tritons')
HIGH = 1.98
KEEP = 60000  # triangles: the working density (the build's collapse takes it to the budget)
SHAPE = 'v1'
WAIST = 1.265  # where Tripo's tail ended, metres up
FLUKE_WIDE = 0.36  # how much wider the fluke is made

TAILS = 10
TAIL = np.array([(1.135, -0.005), (1.057, 0.004), (0.979, 0.010), (0.901, 0.013), (0.823, 0.012), (0.745, 0.008), (0.667, 0.002),  # its joints: (up, ahead)
                 (0.589, -0.002), (0.511, 0.003), (0.433, 0.015), (0.355, 0.026)])
FINGERS = {  # the left hand's: knuckle, middle joint, tip
    'f1': ((0.715, 1.722, 0.022), (0.766, 1.722, 0.021), (0.815, 1.708, 0.021)),
    'f2': ((0.720, 1.727, 0.000), (0.773, 1.721, -0.002), (0.820, 1.705, -0.004)),
    'f3': ((0.715, 1.723, -0.020), (0.765, 1.715, -0.022), (0.808, 1.700, -0.019)),
    'f4': ((0.704, 1.716, -0.040), (0.748, 1.708, -0.042), (0.782, 1.694, -0.038)),
}
THUMB = ((0.668, 1.692, 0.020), (0.704, 1.692, 0.052), (0.742, 1.672, 0.073))
LOBE = ((0.030, 0.325, 0.018), (0.135, 0.250, -0.005), (0.225, 0.155, -0.034), (0.300, 0.030, -0.046))  # the left lobe's, as widened

_BODY, _SHAPED, _SOURCE = [], [], []


def widened(p):
    """The fluke's points as widened: from the tail's end down."""
    out = np.array(p, float)
    out[:, 0] *= 1.0 + FLUKE_WIDE * rs.smooth(0.40, 0.20, out[:, 1])
    return out


def _round(p):
    """(the angle about the trunk's middle, how far from it) for points near the waist."""
    return np.arctan2(p[:, 0], p[:, 2]), np.hypot(p[:, 0], p[:, 2])


def _evened(P):
    """The step at the waist taken out: each side's distance from the middle line eased along its height."""
    lo, hi, rows, turns = WAIST - 0.20, WAIST + 0.20, 80, 48
    near = (P[:, 1] > lo) & (P[:, 1] < hi) & (np.abs(P[:, 0]) < 0.2)
    a, r = _round(P[near])
    i = np.clip(((P[near, 1] - lo) / (hi - lo) * rows).astype(int), 0, rows - 1)
    j = ((a / (2 * np.pi) + 0.5) * turns).astype(int) % turns
    total, count = np.zeros((rows, turns)), np.zeros((rows, turns))
    np.add.at(total, (i, j), r)
    np.add.at(count, (i, j), 1)
    table = total / np.maximum(count, 1)
    from scipy.ndimage import gaussian_filter1d
    table = gaussian_filter1d(table, 1.0, axis=1, mode='wrap')
    flat = gaussian_filter1d(table, 0.045 / ((hi - lo) / rows), axis=0, mode='nearest')
    y = (P[near, 1] - lo) / (hi - lo) * rows - 0.5
    y0 = np.clip(np.floor(y).astype(int), 0, rows - 2)
    ty = np.clip(y - y0, 0, 1)
    x = (a / (2 * np.pi) + 0.5) * turns - 0.5
    x0 = np.floor(x).astype(int)
    tx = x - x0
    d = flat - table
    at = lambda q, w: d[q, w % turns]  # noqa: E731
    move = (at(y0, x0) * (1 - tx) + at(y0, x0 + 1) * tx) * (1 - ty) + (at(y0 + 1, x0) * (1 - tx) + at(y0 + 1, x0 + 1) * tx) * ty
    move *= rs.smooth(0.085, 0.045, np.abs(P[near, 1] - WAIST))
    out = P.copy()
    out[near, 0] += np.sin(a) * move
    out[near, 2] += np.cos(a) * move
    return out


def made():
    """The body as made, evened and widened (its texture read for the page; read once)."""
    if not _BODY:
        b = tripo.Body('tritons', HIGH)
        b.P = widened(_evened(b.P))
        _BODY.append(b)
    return _BODY[0]


def shaped():
    """The body to build on, at its working density: points, triangles (cached in build/tritons)."""
    if not _SHAPED:
        tag = hashlib.sha1(repr((SHAPE, KEEP, HIGH, WAIST, FLUKE_WIDE)).encode()).hexdigest()[:12]
        path = os.path.join(WORK, f'working_{tag}.npz')
        if not os.path.exists(path):
            import mesh_ops
            P, T = mesh_ops.decimate(*made().welded(), KEEP)
            np.savez(path, P=P, T=T)
        d = np.load(path)
        _SHAPED.append((d['P'], np.asarray(d['T'], int)))
    return _SHAPED[0]


def tail_at(y):
    """How far ahead the tail's middle is at height `y`."""
    return np.interp(y, TAIL[::-1, 0], TAIL[::-1, 1])


COLUMN = [f'tail{k}' for k in range(TAILS, 0, -1)] + ['hips', 'spine', 'chest', 'neck', 'head']


def _column(p, joints):
    """The column's shares, bottom to top: each joint a smooth step from the bone below it to the one above."""
    y = p[:, 1]
    above = []
    for name, at in joints:
        if name == 'head':  # (its plane leans: the chin is the skull's, the nape the neck's)
            t, soft = y + 0.6 * (p[:, 2] + 0.03), 0.030
        elif name == 'neck':
            t, soft = y - 0.25 * p[:, 2], 0.040
        else:
            t, soft = y, 0.040 if name.startswith('tail') else 0.055
        above.append(rs.smooth(at - soft, at + soft, t))
    w = np.zeros((len(p), len(COLUMN)))
    w[:, 0] = 1.0
    for k, s in enumerate(above):
        w[:, k + 1] = w[:, k] * s
        w[:, k] -= w[:, k + 1]
    return w


def _near(p, bones, seg, fall):
    d = np.stack([seg[b] for b in bones], 1)
    k = np.exp(-((d - d.min(1, keepdims=True)) / fall) ** 2)
    return k / k.sum(1, keepdims=True)


def weights(names, sk, points):
    """Per-point skin weights over the body's bones (the conch is rigid on its own: tritons_conch.py)."""
    p = np.asarray(points, float)
    x, y, z = p.T
    col = {n: k for k, n in enumerate(names)}
    head = lambda n: sk.head[sk.index(n)]  # noqa: E731
    w = np.zeros((len(p), len(names)))
    joints = [(n, float(head(n)[1])) for n in COLUMN[1:]]
    joints = [(n, float(TAIL[int(n[4:]), 0]) if n.startswith('tail') else (float(TAIL[0, 0]) if n == 'hips' else at)) for n, at in joints]
    for k, share in enumerate(_column(p, joints).T):
        w[:, col[COLUMN[k]]] = share
    seg = rs.segments(sk, [n for n in names if n not in ('root', 'conch')], p)

    # the fluke, off the tail's last bone
    low = rs.smooth(0.375, 0.315, y)
    for s, m in (('L', 1.0), ('R', -1.0)):
        side = rs.smooth(-0.03, 0.03, x * m)
        lobe = _near(p, [f'fluke{s}{k}' for k in (1, 2, 3)], seg, 0.045)
        for k in range(3):
            w[:, col[f'fluke{s}{k + 1}']] += low * side * lobe[:, k]
    w[:, [col[n] for n in COLUMN]] *= (1.0 - low)[:, None]

    # the curls, loose on the skull
    skull = rs.smooth(1.80, 1.86, y) * w[:, col['head']]
    out = np.linalg.norm((p - [0.0, 1.875, -0.005]) / [0.086, 0.098, 0.108], axis=1)
    hair = skull * rs.smooth(0.88, 1.02, out) * np.where(z > 0.045, rs.smooth(1.925, 1.945, y), 1.0)
    locks = [f'hair{k}' for k in 'FBLR']
    share = _near(p, locks, seg, 0.035)
    for k, n in enumerate(locks):
        w[:, col[n]] += 0.7 * hair * share[:, k]
    w[:, col['head']] *= 1.0 - 0.7 * hair / np.maximum(w[:, col['head']], 1e-6) * (w[:, col['head']] > 1e-6)

    for s, m in (('L', 1.0), ('R', -1.0)):
        side = x * m
        high = rs.smooth(1.50, 1.58, y)
        lo = np.interp(y, [1.56, 1.62, 1.72], [0.150, 0.114, 0.092])
        arm = rs.smooth(lo, lo + np.interp(y, [1.58, 1.70], [0.095, 0.150]), side) * high * (y < 1.80)
        clav = rs.smooth(0.045, 0.125, side) * rs.smooth(1.585, 1.665, y) * (y < 1.80) * (1.0 - arm)
        w *= (1.0 - arm - 0.8 * clav)[:, None]
        w[:, col['clav' + s]] += 0.8 * clav
        out = {}
        fore = rs.smooth(0.375, 0.465, side)
        hand = rs.smooth(0.612, 0.660, side)
        out['arm' + s] = 1.0 - fore
        out['fore' + s] = fore * (1.0 - hand)
        out['hand' + s] = hand
        digits = rs.smooth(0.692, 0.730, side)
        thumb = rs.smooth(0.024, 0.042, z - 0.35 * (side - 0.70)) * (side > 0.655) * (y < 1.716)
        hold = out['hand' + s].copy()
        out['hand' + s] = hold * (1.0 - np.maximum(digits, thumb))
        d = np.stack([np.minimum(seg[f'{f}a{s}'], seg[f'{f}b{s}']) for f in FINGERS], 1)
        which = d.argmin(1)
        for k, f in enumerate(FINGERS):
            mine = (which == k) * hold * digits * (1.0 - thumb)
            bend = rs.smooth(-0.013, 0.013, side - FINGERS[f][1][0])
            out[f'{f}a{s}'] = mine * (1.0 - bend)
            out[f'{f}b{s}'] = mine * bend
        tip = rs.smooth(-0.011, 0.011, (np.stack([side, y, z], 1) - THUMB[1]) @ _unit(np.subtract(THUMB[2], THUMB[0])))
        out['tha' + s] = hold * thumb * (1.0 - tip)
        out['thb' + s] = hold * thumb * tip
        for b, v in out.items():
            w[:, col[b]] += arm * v
    return w / np.maximum(w.sum(1, keepdims=True), 1e-9)


def _unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)
