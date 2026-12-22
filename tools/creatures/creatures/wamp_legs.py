"""
The wamp's eight legs (docs/creature_models/wamp.md, Phase 16b): eight copies of one leg generated alone with Tripo AI (the sheet's part
p2, brought by tripo_body.py to build/wamp_leg): a straight column that opens at its foot into a wide pleated web on six blunt toes. Its
top came out as a bird's head, so the column is cut under it and closed; what is left is laid eight times: the web and the ankle carried
whole, only turned and sized, and the column drawn out along the line of its leg, up from the ankle to a knee that stands above the back
and down to the hip, which is sunk in the flank. Each leg is collapsed once to a working density where it stands, bent already (a straight
column collapses to long splinters, and a knee bent of those breaks), and kept beside the body. The pairs differ in size, in the web's
bearing and in which way round the web is (the one part read as a left or as a right), and the right side is the left mirrored with small
differences of its own, so that they are not one leg stamped eight times.

A leg is named by its side and its pair from the front: `L`, `L1`, `L2`, `L3`. Every point keeps its place in the part as generated
(`raw`), which says what bone carries it: the web to its three rays, the foot to the ankle, the column to the shin and the thigh by how
far up its line it lies, and the end sunk in the flank to the trunk itself. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import hashlib
import os
from math import cos, radians, sin

import numpy as np

import region_skin as rs
import tripo

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(os.path.dirname(HERE), 'build', 'wamp')

CUT = 0.70  # the part's height (of one) under the bird's head: the column above it is left out
ANKLE = 0.215  # and where the web gathers into the column: the ankle's joint
TRIS = 9000  # what each leg is collapsed to where it stands (the body's own collapse takes it on from there)
RELIEF = 0.3  # the share of the column's own warts kept on it (drawn out, they would stand off it as splinters)
THICK = 0.006  # the web given this much more on each side (of the part's height): a membrane of 4 mm would fight itself once collapsed
CLOUD = 26000  # the points of the part kept for its colour and its weights
AXIS = ((0.20, 0.190, -0.155), (0.26, 0.210, -0.176), (0.30, 0.219, -0.193), (0.40, 0.221, -0.195), (0.50, 0.2275, -0.190),
        (0.60, 0.230, -0.183), (0.70, 0.234, -0.172))  # the column's middle at each height: height, x, z
GIRTH = ((0.20, 0.092), (0.26, 0.070), (0.30, 0.066), (0.40, 0.065), (0.50, 0.067), (0.60, 0.075), (0.66, 0.086), (0.70, 0.092))  # and its radius
FAN = -46.0  # the bearing of the web's middle as generated, degrees from ahead toward its left
RAYS = (-52.0, 0.0, 52.0)  # the three rays that spread and cup the web, degrees off its middle
RAY = (0.13, 0.50)  # a ray's root and its tip, from the ankle's foot along the web (of the part's height)

SIDES = ('L', 'L1', 'L2', 'L3', 'R', 'R1', 'R2', 'R3')
PAIR = {'': 0, '1': 1, '2': 2, '3': 3}
HIP = ((0.100, 0.312, 0.235), (0.130, 0.330, 0.085), (0.128, 0.325, -0.075), (0.098, 0.305, -0.225))  # each pair's joints, the left's
KNEE = ((0.285, 0.575, 0.350), (0.335, 0.605, 0.128), (0.330, 0.592, -0.132), (0.280, 0.555, -0.350))
FOOT = ((0.340, 0.0, 0.405), (0.400, 0.0, 0.145), (0.395, 0.0, -0.158), (0.340, 0.0, -0.415))  # under each ankle
SIZE = (0.385, 0.362, 0.350, 0.340)  # each pair's web: the part's height as laid, metres
BEARING = (24.0, 50.0, 74.0, 100.0)  # and where its middle points, degrees from ahead out to its side
OTHER_WAY = (False, True, False, True)  # the web read the other way round
ODD = {'R': (0.97, 5.0, (0.006, 0.0, -0.012)), 'R1': (1.03, -6.0, (-0.008, 0.0, 0.010)), 'R2': (0.98, 5.0, (0.008, 0.0, 0.012)),
       'R3': (1.03, -5.0, (-0.006, 0.0, -0.010))}  # the right side's own: its web's size, its bearing, its foot's place
LINE = ((0.0, 0.032), (0.07, 0.0255), (0.16, 0.0265), (0.32, 0.0345), (0.44, 0.0395), (0.54, 0.0350), (0.62, 0.0390), (0.70, 0.0375),
        (0.82, 0.0510), (0.92, 0.0590), (1.0, 0.0600))  # a leg's girth from the ankle over the calf and the knee to the thick of the thigh
SINK = 0.045  # how far past the hip's joint the column runs on into the flank
BEND = 0.085  # the length on each side of the knee over which the line turns
BOW = (0.016, 0.014)  # the shin bowed out and the thigh bowed up off their straight lines, metres
_RAW, _WHOLE, _LAID, _CLOUD = [], [], [], []


def pair(side):
    return PAIR[side[1:]]


def sign(side):
    return 1.0 if side[0] == 'L' else -1.0


def source():
    """The leg as generated, one high (its texture read from it)."""
    if not _RAW:
        _RAW.append(tripo.Body('wamp_leg', 1.0))
    return _RAW[0]


def _capped(P, T):
    """The part under the cut alone, its open end closed by a fan about its middle."""
    below = P[:, 1] < CUT
    keep = below[T].all(1)
    T = T[keep]
    used, T = np.unique(T, return_inverse=True)
    P, T = P[used], T.reshape(-1, 3)
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
    _, first, count = np.unique(np.sort(e, 1), axis=0, return_index=True, return_counts=True)
    rim = e[first[count == 1]]
    middle = P[np.unique(rim)].mean(0)
    cap = np.stack([rim[:, 1], rim[:, 0], np.full(len(rim), len(P))], 1)
    return np.concatenate([P, middle[None]]), np.concatenate([T, cap])


def _smoothed(P):
    """The column's surface smoothed about its axis (its warts kept by RELIEF), so that it can be drawn out into a limb."""
    from scipy import ndimage
    on = P[:, 1] > ANKLE - 0.01
    p = P[on]
    d = p[:, [0, 2]] - _axis(p[:, 1])
    r = np.hypot(d[:, 0], d[:, 1])
    a = np.arctan2(d[:, 1], d[:, 0]) / (2 * np.pi) * 36.0
    h = (p[:, 1] - ANKLE + 0.01) / 0.008
    n = (36, int(h.max()) + 2)
    ia, ih = np.floor(a).astype(int) % 36, np.floor(h).astype(int)
    total, count = np.zeros(n), np.zeros(n)
    side = r > 0.35 * np.interp(p[:, 1], *np.asarray(GIRTH).T)  # (not the cap across its end)
    np.add.at(total, (ia[side], ih[side]), r[side])
    np.add.at(count, (ia[side], ih[side]), 1.0)
    blur = lambda v: ndimage.gaussian_filter(v, (1.6, 2.5), mode=('wrap', 'nearest'))  # noqa: E731
    mean = blur(total) / np.maximum(blur(count), 1e-9)
    even = ndimage.map_coordinates(mean, [a - 0.5, h - 0.5], order=1, mode='grid-wrap')
    want = np.where(side, even + RELIEF * (r - even), r)
    w = rs.smooth(ANKLE - 0.01, ANKLE + 0.04, p[:, 1])
    k = (r + (want - r) * w) / np.maximum(r, 1e-9)
    out = P.copy()
    out[on, 0] = _axis(p[:, 1])[:, 0] + d[:, 0] * k
    out[on, 2] = _axis(p[:, 1])[:, 1] + d[:, 1] * k
    return out


def whole():
    """The part cut and closed, its web thickened and its column smoothed, at the density it was generated: (points, tris), its own frame."""
    if not _WHOLE:
        import mesh_ops
        P, T = _capped(*source().welded())
        P = _smoothed(P + mesh_ops.normals(P, T) * (THICK * rs.smooth(0.17, 0.09, P[:, 1]))[:, None])
        _WHOLE.append((P, T))
    return _WHOLE[0]


def cloud():
    """Points of the part as generated, under the cut, with the way they face and their texture's colour: (points, normals, rgb)."""
    if not _CLOUD:
        import mesh_ops
        body = source()
        uv = np.zeros((len(body.P), 2))
        uv[np.asarray(body.T).ravel()] = np.asarray(body.UV, float).reshape(-1, 2)
        nrm = mesh_ops.normals(body.P, np.asarray(body.T, int))
        h, w = body.tex.shape[:2]
        rgb = body.tex[np.clip(((1 - uv[:, 1]) * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * w).astype(int), 0, w - 1), :3] / 255.0
        pick = np.flatnonzero(body.P[:, 1] < CUT)
        pick = np.random.default_rng(7).choice(pick, min(CLOUD, len(pick)), replace=False)
        _CLOUD.append((body.P[pick], nrm[pick], rgb[pick]))
    return _CLOUD[0]


def joints(side):
    """A leg's joints as it stands: hip, knee, ankle, and the web's middle on the ground."""
    k, s = pair(side), sign(side)
    size, bearing, off = shape(side)
    m = np.array([s, 1.0, 1.0])
    foot = (np.asarray(FOOT[k]) + off) * m
    ankle = foot + [0.0, ANKLE * size, 0.0]
    a = radians(bearing)
    web = foot + size * 0.34 * np.array([s * sin(a), 0.03, cos(a)])
    return np.asarray(HIP[k]) * m, (np.asarray(KNEE[k]) + np.asarray(off) * 0.5) * m, ankle, web


def shape(side):
    """A web's size, its bearing out from ahead and its foot's own shift."""
    k = pair(side)
    size, turn, off = ODD.get(side, (1.0, 0.0, (0.0, 0.0, 0.0)))
    return SIZE[k] * size, BEARING[k] + turn, np.asarray(off, float)


def way(side, off=0.0):
    """The way a leg's web points along the ground (`off` degrees round from its middle, out), as it stands."""
    a = radians(shape(side)[1] + off)
    return np.array([sign(side) * sin(a), 0.0, cos(a)])


def ray(side, k):
    """A ray of a web: its root and its tip as it stands."""
    size = shape(side)[0]
    foot = joints(side)[2] * [1.0, 0.0, 1.0]
    d = way(side, RAYS[k])
    long = RAY[1] * (1.0 if k == 1 else 0.86)
    return foot + size * (RAY[0] * d + [0.0, 0.085, 0.0]), foot + size * (long * d + [0.0, 0.03, 0.0])


def _axis(y):
    a = np.asarray(AXIS)
    return np.stack([np.interp(y, a[:, 0], a[:, 1]), np.interp(y, a[:, 0], a[:, 2])], -1)


def _turned(q, side):
    """Offsets from the part's ankle (x, z) turned to the leg's bearing: (left, ahead) as it stands."""
    other = OTHER_WAY[pair(side)]
    x = -q[:, 0] if other else q[:, 0]
    a = radians(shape(side)[1] - (-FAN if other else FAN))  # (a part read the other way round has its web's middle the other side of ahead)
    out = x * cos(a) + q[:, 1] * sin(a)
    ahead = -x * sin(a) + q[:, 1] * cos(a)
    return np.stack([sign(side) * out, ahead], -1)


def _line(side):
    """A leg's line from its ankle over the knee and past the hip: points, the length to each, and the lengths to the knee and the hip."""
    hip, knee, ankle, _ = joints(side)
    up, down = (knee - ankle), (hip - knee)
    l1, l2 = np.linalg.norm(up), np.linalg.norm(down)
    up, down = up / l1, down / l2
    a, b = knee - up * BEND, knee + down * BEND
    t = np.linspace(0.0, 1.0, 13)[:, None]
    round_ = (1 - t) ** 2 * a + 2 * t * (1 - t) * knee + t * t * b
    pts = np.concatenate([ankle + up * np.linspace(0.0, l1 - BEND, 12)[:-1, None], round_, b + down * np.linspace(0.0, l2 - BEND + SINK, 10)[1:, None]])
    out = np.array([sign(side), 0.0, 0.0])
    out = out - up * (out @ up)
    over = np.cross(np.cross(down, out), down)  # (square to the thigh, up and out)
    over = over / np.linalg.norm(over)
    u = np.concatenate([np.linspace(0.0, 1.0, 17), np.ones(len(pts) - 17)])
    v = np.concatenate([np.zeros(17), np.linspace(0.0, 1.0, len(pts) - 17)])
    pts = pts + BOW[0] * np.sin(np.pi * u)[:, None] * out / np.linalg.norm(out) + BOW[1] * np.sin(np.pi * v)[:, None] * over * np.sign(over[1])
    s = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))])
    at_hip = s[-1] - SINK
    return pts, s, float(np.interp(0.5, [0, 1], [s[11], s[11 + 12]])), at_hip


def _frames(pts, side):
    """Along a leg's line, the ways that were the part's left and ahead at its ankle, carried up it without a twist."""
    d = np.gradient(pts, axis=0)
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    e1, e2 = [np.array([1.0, 0.0, 0.0])], [np.array([0.0, 0.0, 1.0])]
    for k in range(1, len(pts)):
        a = e1[-1] - d[k] * (e1[-1] @ d[k])
        a /= np.linalg.norm(a)
        b = e2[-1] - d[k] * (e2[-1] @ d[k]) - a * (e2[-1] @ a)
        e1.append(a)
        e2.append(b / np.linalg.norm(b))
    return np.array(e1), np.array(e2)


def along(side, y):
    """How far up a leg's line (metres from the ankle) the part's height `y` is drawn to."""
    _, s, _, _ = _line(side)
    return np.clip((y - ANKLE) / (CUT - ANKLE), 0.0, 1.0) * s[-1]


def lay(side, p, n=None):
    """Points of the part (and the ways they face) laid as the leg `side` stands."""
    p = np.asarray(p, float)
    size = shape(side)[0]
    ankle = joints(side)[2]
    q = _turned(p[:, [0, 2]] - _axis(np.minimum(p[:, 1], CUT)), side)
    low = _turned(p[:, [0, 2]] - _axis(np.array([ANKLE])), side)
    web = np.stack([low[:, 0], p[:, 1] - ANKLE, low[:, 1]], -1) * size + ankle
    pts, s, _, hip = _line(side)
    e1, e2 = _frames(pts, side)
    t = along(side, p[:, 1])
    girth = np.interp(t / hip, *np.asarray(LINE).T) / np.interp(p[:, 1], *np.asarray(GIRTH).T)
    girth = size + (girth - size) * rs.smooth(ANKLE, ANKLE + 0.05, p[:, 1])
    at = np.stack([np.interp(t, s, pts[:, k]) for k in range(3)], -1)
    f1 = np.stack([np.interp(t, s, e1[:, k]) for k in range(3)], -1)
    f2 = np.stack([np.interp(t, s, e2[:, k]) for k in range(3)], -1)
    col = at + (q[:, :1] * f1 + q[:, 1:] * f2) * girth[:, None]
    up = rs.smooth(ANKLE - 0.02, ANKLE + 0.03, p[:, 1])[:, None]
    out = web + (col - web) * up
    if n is None:
        return out
    flat = _turned(np.asarray(n, float)[:, [0, 2]], side)
    d = np.cross(f2, f1)  # (the way up the line)
    m = flat[:, :1] * f1 + flat[:, 1:] * f2 + n[:, 1:2] * d
    m = np.stack([flat[:, 0], n[:, 1], flat[:, 1]], -1) * (1 - up) + m * up
    return out, m / np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-9)


def meshes():
    """Each leg where it stands, collapsed to its working density: [(side, points, tris)], the faces of a leg read the other way round
    turned back; cached beside the body (half a minute a leg)."""
    if not _LAID:
        shape_of = (CUT, ANKLE, TRIS, RELIEF, THICK, AXIS, GIRTH, FAN, HIP, KNEE, FOOT, SIZE, BEARING, OTHER_WAY, sorted(ODD.items()), LINE, SINK, BEND, BOW)
        key = hashlib.sha1(repr(('v3', shape_of, len(source().P))).encode()).hexdigest()[:10]
        path = os.path.join(WORK, f'legs_{key}.npz')
        if not os.path.exists(path):
            import mesh_ops
            keep = {}
            for side in SIDES:
                P, T = whole()
                flip = OTHER_WAY[pair(side)] != (sign(side) < 0)
                keep['P' + side], keep['T' + side] = mesh_ops.decimate(lay(side, P), T[:, ::-1] if flip else T, TRIS)
            os.makedirs(WORK, exist_ok=True)
            np.savez(path, **keep)
            _WHOLE.clear()
        d = np.load(path)
        _LAID.extend((side, d['P' + side], np.asarray(d['T' + side], int)) for side in SIDES)
    return list(_LAID)


def shares(side, raw):
    """What carries each point of a leg by its place in the part: {bone: share}; 'trunk' for the end sunk in the flank."""
    raw = np.asarray(raw, float)
    y = raw[:, 1]
    _, _, knee, hip = _line(side)
    t = along(side, y)
    shin = rs.smooth(ANKLE - 0.045, ANKLE + 0.045, y)
    thigh = rs.smooth(knee - 0.05, knee + 0.05, t)
    trunk = rs.smooth(hip - 0.012, hip + 0.03, t)
    low = _turned(raw[:, [0, 2]] - _axis(np.array([ANKLE])), side) * [sign(side), 1.0]
    r = np.hypot(low[:, 0], low[:, 1])
    off = np.degrees(np.arctan2(low[:, 0], low[:, 1])) - shape(side)[1]
    off = (off + 180.0) % 360.0 - 180.0
    web = rs.smooth(RAY[0] - 0.04, RAY[0] + 0.12, r) * (1.0 - shin)
    near = np.stack([np.exp(-((off - a) / 30.0) ** 2) for a in RAYS], 1)
    near /= np.maximum(near.sum(1, keepdims=True), 1e-9)
    out = {'trunk': trunk, 'thigh': shin * thigh * (1 - trunk), 'shin': shin * (1 - thigh) * (1 - trunk), 'foot': (1 - shin) * (1 - web)}
    for k, c in enumerate('abc'):
        out['ray' + c] = (1 - shin) * web * near[:, k]
    return out
