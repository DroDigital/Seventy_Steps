"""
The Yekubian's limbs (docs/creature_models/yekubian.md, Phase 18a): "the legs, or at least two pairs of them, serving as arms". Both were
generated alone with Tripo AI and brought by tripo_body.py: an arm (the sheet's p2, build/yekubian_arm) that came as two shells, a stout
upper joint and a long fore joint with its hand, and a walking leg (p2, build/yekubian_leg), a knobbed head, a shaft and one black claw.

The arm is laid four times. Each of its shells keeps its shape and rides its own bone, so the elbow is the joint of a crab's leg, one shell
turning in the other. It was made as a right arm; the left's is its mirror. Of the hand's five digits the thin fifth is cut away: three
claws and a thumb. The leg is laid twelve times, its head sunk in the flank, its shaft bent at the knee; each pair stands and is made a
little otherwise. Every point keeps its place in the piece as generated (`raw`), which says what bone carries it and what colour it has.
Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import hashlib
import os

import numpy as np

import tripo
import yekubian_rig as rig_
from yekubian_body import WORK, smooth

ARMS, LEGS, sign = rig_.ARMS, rig_.LEGS, rig_.sign

# the arm as generated, one high: it lies along x, its hand toward -x, the palm down, the thumb toward +z
KNOB, HINGE = np.array([-0.800, 0.845, -0.100]), np.array([-0.175, 0.687, -0.095])  # the upper joint's two ends
EDGE, WRIST = np.array([0.875, 0.705, 0.104]), np.array([-0.030, 0.392, 0.002])  # the fore joint's
PIN = np.array([0.0, 0.0, 1.0])  # the hinge of its elbow
KNUCKLE, TIP = np.array([-0.400, 0.352, -0.050]), np.array([-0.700, 0.215, -0.080])  # the three claws' root and their points' middle
BALL, THUMB = np.array([-0.235, 0.290, 0.175]), np.array([-0.560, 0.060, 0.305])  # the thumb's
PALM = np.array([-0.330, 0.270, 0.020])  # the hollow of the hand
FIFTH = ((-0.420, 0.285, -0.225), (-0.500, 0.209, -0.262), (-0.550, 0.133, -0.310), (-0.500, 0.060, -0.340))  # the digit cut away, along it
FIFTH_R = 0.060
CLAWS = 0.010  # how much thicker the hand is drawn, of its own unit: claws of a few millimetres are lost on so few triangles
STOUT = {'arm': 1.0, 'fore': 1.16}  # each joint's girth against its length
HAND = 1.16  # the hand, so much larger than the arm it is on
UPPER, LOWER = 34, 156  # the triangles of each

# the leg as generated, one high, its claw at the ground
LEG_HIP, LEG_KNEE, LEG_TOP = 0.780, 0.500, 0.930  # its heights: where the flank takes it, its knee, where it is cut
SHAFT = ((0.0, 0.023), (0.075, 0.005), (0.125, 0.0), (0.175, 0.002), (0.225, 0.013), (0.325, 0.013), (0.375, 0.032), (0.425, 0.041), (0.525, 0.050),
         (0.575, 0.041), (0.625, 0.034), (0.675, 0.019), (0.725, 0.009), (0.825, -0.007), (1.0, -0.008))  # its middle: height, x
SLIM = ((0.0, 0.95), (0.25, 0.80), (0.50, 0.80), (0.70, 0.80), (0.85, 0.92), (1.0, 0.92))  # its girth against its length
ROUND = 0.052  # metres on each side of the knee over which it bends
LEG_TRIS = 60
VOXEL = 0.012  # both pieces' closed shells' grid, of their own unit
SHAPE = 'v3'
_PIECES, _KEPT, _LOW = {}, {}, []


def piece(name):
    """A piece as generated, one high: its points, normals and colours, and its welded mesh."""
    if name not in _PIECES:
        import mesh_ops
        b = tripo.Body(name, 1.0)
        uv = np.zeros((len(b.P), 2))
        uv[np.asarray(b.T).ravel()] = np.asarray(b.UV, float).reshape(-1, 2)
        h, w = b.tex.shape[:2]
        rgb = b.tex[np.clip(((1 - uv[:, 1]) * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * w).astype(int), 0, w - 1), :3] / 255.0
        _PIECES[name] = (b.P, mesh_ops.normals(b.P, np.asarray(b.T, int)), rgb, *b.welded())
    return _PIECES[name]


def is_upper(p):
    """Whether points of the arm as generated are its upper joint's: that shell lies above the other."""
    p = np.asarray(p, float)
    return p[:, 1] > np.interp(p[:, 0], (-0.95, -0.42, -0.10), (0.50, 0.545, 0.545)) + 10.0 * (p[:, 0] > -0.08)


def _shell_of(upper):
    P, _, _, Q, T = piece('yekubian_arm')
    T = np.asarray(T, int)
    keep = is_upper(Q)[T].all(1) if upper else (~is_upper(Q))[T].all(1)
    used, t = np.unique(T[keep], return_inverse=True)
    return Q[used], t.reshape(-1, 3)


def _along(p, line):
    """How far points are from a line of points."""
    line = np.asarray(line, float)
    out = np.full(len(p), np.inf)
    for a, b in zip(line[:-1], line[1:]):
        t = np.clip((p - a) @ (b - a) / ((b - a) @ (b - a)), 0.0, 1.0)
        out = np.minimum(out, np.linalg.norm(p - a - t[:, None] * (b - a), axis=1))
    return out


def _made():
    """The pieces closed, trimmed and collapsed in their own frames, and the legs where they stand: kept beside the body."""
    if not _KEPT:
        joints = [np.round(np.concatenate(rig_.leg(s)), 4).tolist() for s in LEGS]
        key = repr((SHAPE, VOXEL, FIFTH, FIFTH_R, CLAWS, HAND, UPPER, LOWER, LEG_HIP, LEG_KNEE, LEG_TOP, SHAFT, SLIM, ROUND, LEG_TRIS, joints))
        path = os.path.join(WORK, f'limbs_{hashlib.sha1(key.encode()).hexdigest()[:10]}.npz')
        if not os.path.exists(path):
            np.savez(path, **_make())
        d = np.load(path)
        _KEPT.update({k: d[k] for k in d.files})
    return _KEPT


def _make():
    import gug_reduce
    import mesh_ops
    import sdf
    import tripo_field
    out = {}
    P, T, _ = tripo_field.closed(*_shell_of(True), VOXEL)
    out['upP'], out['upT'] = gug_reduce.collapsed(P, T, UPPER)
    P, T = _shell_of(False)
    P = P + mesh_ops.normals(P, T) * (CLAWS * smooth(-0.20, -0.42, P[:, 0]))[:, None]
    Q, _, N = tripo_field.closed(P, T, 0.7 * VOXEL)
    lo, hi = Q.min(0) - 0.05, Q.max(0) + 0.05
    n = tuple(np.ceil((hi - lo) / VOXEL).astype(int) + 1)
    g = tripo_field.grid(lo, n, VOXEL)
    f = np.maximum(tripo_field.signed(Q, N, g), FIFTH_R - _along(g, FIFTH))
    P, F = tripo_field.largest(*sdf.surface_nets(np.asarray(f, np.float32).reshape(n), lo, VOXEL))
    T = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]])
    larger = [(WRIST, 1.9, smooth(-0.02, -0.30, P[:, 0]))]
    P, T = gug_reduce.collapsed(P, T, LOWER, larger)
    P = P + (HAND - 1.0) * (P - WRIST) * smooth(-0.02, -0.20, P[:, 0])[:, None]
    out['loP'], out['loT'] = P, T
    P, T, _ = tripo_field.closed(*piece('yekubian_leg')[3:], VOXEL)
    P, T = mesh_ops.decimate(P, T, 16000)
    P[:, 1] = np.minimum(P[:, 1], LEG_TOP)  # (its top flattened: it is sunk in the flank)
    for s in LEGS:
        out['P' + s], out['T' + s] = gug_reduce.collapsed(*outward(lay_leg(s, P), T), LEG_TRIS)
    return out


def outward(P, T):
    """A closed shell with its faces turned out (a piece laid as its own mirror comes inside out)."""
    v = np.einsum('nk,nk->n', P[T[:, 0]], np.cross(P[T[:, 1]], P[T[:, 2]])).sum()
    return P, (T if v > 0 else T[:, ::-1])


def _axes(d, n):
    """The turn whose columns are the way `d`, `n` made square to it, and their cross."""
    d = d / np.linalg.norm(d)
    n = n - d * float(n @ d)
    n = n / np.linalg.norm(n)
    return np.stack([d, n, np.cross(d, n)], 1)


def bend(s):
    """The hinge of an arm's elbow as it stands, for the arm read as a right one: the way its fore joint folds round."""
    a, b, c = _as_right(s)[0]
    n = np.cross(b - a, c - b)
    return n / np.linalg.norm(n)


def _as_right(s):
    """The joints of an arm as a right one's (a left's mirrored), and what mirrors them."""
    m = np.array([-sign(s), 1.0, 1.0])
    return [np.asarray(p) * m for p in rig_.arm(s)], m


def _frames(s):
    """(the upper joint's, the fore joint's) turn from the piece's frame to where the arm stands as a right one, and their sizes. The fore
    joint is turned a quarter about its own line, so that at rest the palm faces in, the thumb up, as an arm hangs."""
    (a, b, c), _ = _as_right(s)
    n = bend(s)
    up = _axes(b - a, n) @ _axes(HINGE - KNOB, PIN).T
    fore = _axes(c - b, np.cross(n, c - b)) @ _axes(WRIST - EDGE, PIN).T
    return up, np.linalg.norm(b - a) / np.linalg.norm(HINGE - KNOB), fore, np.linalg.norm(c - b) / np.linalg.norm(WRIST - EDGE)


def lay_arm(s, p, upper, n=None):
    """Points of the arm as generated where they lie as the arm `s` stands (and the ways they face)."""
    (a, b, _), m = _as_right(s)
    up, ku, fore, kf = _frames(s)
    p = np.asarray(p, float)
    r, k, start, joint, stout = (up, ku, KNOB, a, STOUT['arm']) if upper else (fore, kf, EDGE, b, STOUT['fore'])
    d = (HINGE - KNOB if upper else WRIST - EDGE)
    d = d / np.linalg.norm(d)
    v = p - start
    along = (v @ d)[:, None] * d
    wide = stout if upper else 1.0 + (stout - 1.0) * smooth(-0.20, 0.05, p[:, 0])[:, None]
    q = (joint + k * (along + (v - along) * wide) @ r.T) * m
    return q if n is None else (q, (np.asarray(n, float) @ r.T) * m)


def turned(s, v):
    """A way in the fore joint's frame as generated, as the arm `s` stands."""
    _, m = _as_right(s)
    w = _frames(s)[2] @ np.asarray(v, float)
    return w / np.linalg.norm(w) * m


def digits(s):
    """An arm's hand as it stands: (the claws' root, their points' middle, the thumb's root, its point, the hollow of the palm)."""
    grown = lambda p: WRIST + HAND * (p - WRIST)  # noqa: E731
    return lay_arm(s, np.array([grown(p) for p in (KNUCKLE, TIP, BALL, THUMB, PALM)]), False)


def add(sk):
    """The hands' bones."""
    for s in ARMS:
        root, tip, ball, thumb, _ = digits(s)
        wrist = rig_.arm(s)[2]
        sk.bone('hand' + s, 'fore' + s, wrist, root)
        sk.bone('dig' + s, 'hand' + s, root, tip)
        sk.bone('thumb' + s, 'hand' + s, ball, thumb, kin=('dig' + s,))
    return sk


def _leg_line(s):
    """A leg's line from its claw over the knee and past the hip: points, the length to each, the lengths to the knee and the hip."""
    hip, knee, claw = rig_.leg(s)
    up, down = knee - claw, hip - knee
    l2, l1 = np.linalg.norm(up), np.linalg.norm(down)
    up, down = up / l2, down / l1
    a, b = knee - up * ROUND, knee + down * ROUND
    t = np.linspace(0.0, 1.0, 13)[:, None]
    turn = (1 - t) ** 2 * a + 2 * t * (1 - t) * knee + t * t * b
    pts = np.concatenate([claw + up * np.linspace(0.0, l2 - ROUND, 10)[:-1, None], turn, b + down * np.linspace(0.0, l1 - ROUND + 0.20, 10)[1:, None]])
    at = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))])
    return pts, at, float(at[15]), float(at[-1] - 0.20)


def leg_place(s, y):
    """How far up a leg's line (metres from the claw) the piece's height `y` is drawn to."""
    _, _, knee, hip = _leg_line(s)
    y = np.asarray(y, float)
    return np.where(y > LEG_HIP, hip + (y - LEG_HIP) * (hip - knee) / (LEG_HIP - LEG_KNEE), np.interp(y, (0.0, LEG_KNEE, LEG_HIP), (0.0, knee, hip)))


def lay_leg(s, p, n=None):
    """Points of the leg as generated where they lie as the leg `s` stands (and the ways they face): the bulge of its shaft is the knee."""
    p = np.asarray(p, float)
    pts, at, knee, hip = _leg_line(s)
    x = sign(s)
    d = np.gradient(pts, axis=0)
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    side = np.cross(rig_.leg(s)[0] - rig_.leg(s)[2], [x, 0.0, 0.0])
    side /= np.linalg.norm(side)  # (square to the plane it bends in, near enough: along the trunk)
    e2 = side - d * (d @ side)[:, None]
    e2 /= np.linalg.norm(e2, axis=1, keepdims=True)
    e1 = np.cross(e2, d)
    e1 *= np.sign((e1 @ np.array([x, 0.0, 0.0]))[0])
    k = hip / LEG_HIP * np.interp(p[:, 1], *np.asarray(SLIM).T)
    t = leg_place(s, p[:, 1])
    read = lambda v: np.stack([np.interp(t, at, v[:, c]) for c in range(3)], -1)  # noqa: E731
    f1, f2, fd = read(e1), read(e2), read(d)
    a = p[:, 0] - np.interp(p[:, 1], *np.asarray(SHAFT).T)
    q = read(pts) + k[:, None] * (a[:, None] * f1 + p[:, 2:3] * f2)
    if n is None:
        return q
    m = n[:, :1] * f1 + n[:, 2:3] * f2 + n[:, 1:2] * fd
    return q, m / np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-9)


def arm_shares(p, upper):
    """What carries points of the arm by their place in it as generated: {bone's stem: share}."""
    p = np.asarray(p, float)
    if upper:
        return {'arm': np.ones(len(p))}
    hand = smooth(0.055, -0.095, p[:, 0])
    thumb = smooth(-0.21, -0.34, p[:, 0]) * smooth(0.120, 0.165, p[:, 2])
    dig = smooth(-0.33, -0.47, p[:, 0]) * (1.0 - thumb)
    return {'fore': 1.0 - hand, 'hand': hand * (1.0 - thumb - dig), 'dig': hand * dig, 'thumb': hand * thumb}


def leg_shares(s, p):
    """What carries points of the leg: 'trunk' for the end sunk in the flank."""
    t = leg_place(s, np.asarray(p, float)[:, 1])
    _, _, knee, hip = _leg_line(s)
    trunk = smooth(hip + 0.02, hip + 0.09, t)
    shin = smooth(knee + 0.036, knee - 0.036, t)
    return {'trunk': trunk, 'leg': (1.0 - trunk) * (1.0 - shin), 'shin': (1.0 - trunk) * shin}


def meshes():
    """Every limb's shells where they stand: [(name, points, triangles)]; an arm's two are `arm<s>` and `fore<s>`, a leg's `leg<s>`."""
    if not _LOW:
        d = _made()
        for s in ARMS:
            for name, key, upper in (('arm', 'up', True), ('fore', 'lo', False)):
                _LOW.append((name + s, *outward(lay_arm(s, d[key + 'P'], upper), np.asarray(d[key + 'T'], int))))
        for s in LEGS:
            _LOW.append(('leg' + s, d['P' + s], np.asarray(d['T' + s], int)))
    return list(_LOW)


def clouds():
    """The generated points of every limb where they stand: {name: (points, normals, colours, places as generated)}."""
    out = {}
    P, N, C = piece('yekubian_arm')[:3]
    upper = is_upper(P)
    fifth = _along(P, FIFTH) < FIFTH_R
    for s in ARMS:
        p, n = lay_arm(s, P[upper], True, N[upper])
        out['arm' + s] = (p, n, C[upper], P[upper])
        keep = ~upper & ~fifth
        q = P[keep] + (HAND - 1.0) * (P[keep] - WRIST) * smooth(-0.02, -0.20, P[keep][:, 0])[:, None]
        p, n = lay_arm(s, q, False, N[keep])
        out['fore' + s] = (p, n, C[keep], P[keep])
    P, N, C = piece('yekubian_leg')[:3]
    low = P[:, 1] < LEG_TOP
    for s in LEGS:
        p, n = lay_leg(s, P[low], N[low])
        out['leg' + s] = (p, n, C[low], P[low])
    return out
