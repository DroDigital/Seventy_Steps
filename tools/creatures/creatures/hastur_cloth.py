"""
How Hastur's cloth falls (docs/creature_models/hastur.md, Phase 18c). There is nobody in the mantle, so nothing holds it but his shoulders: every strand
of it, a column of the mantle or one of the tatters over it, is a length that never stretches, let down from the shoulders to where its hem
stands and lying on along the ground from there. What the shoulders come down by, the ground takes up. `drape` gives the ways the strands
fall, `march` sets each strand's joints along its way, bone after bone; `laid_out` turns bones to frames. Many strands at once: (K, ...).
"""

from __future__ import annotations

import numpy as np

HANG, LIE = 18, 22  # the points of a strand's way in the air, and along the ground
FAR = 7.0  # metres of ground a way goes on for past its hem
FLOOR = 0.05
UP = np.array([0.0, 1.0, 0.0])


def unit(v):
    v = np.asarray(v, float)
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def radial(theta):
    """The level way out at an angle round him (radians: 0 ahead, a quarter turn his left)."""
    theta = np.asarray(theta, float)
    return np.stack([np.sin(theta), np.zeros(theta.shape), np.cos(theta)], -1)


GROUND = FAR * (np.linspace(0.0, 1.0, LIE + 1)[1:] ** 1.6)


def drape(top, foot, shape, out0, out1, along, belly, wave=None):
    """The ways of K strands: from `top` to `foot` by its own `shape` (K, HANG, 3: how far it stands from the straight line, as (out, up, round)),
    with `belly` (K,) more slack blown outward; then along the ground by the headings `along` (K, LIE, 3). `out0`, `out1`: the ways out at the
    top and at the hem. Gives (points, the way out at each)."""
    u = np.linspace(0.0, 1.0, HANG)[None, :, None]
    out = unit(out0[:, None] * (1 - u) + out1[:, None] * u)
    side = np.cross(UP, out)
    line = top[:, None] * (1 - u) + foot[:, None] * u
    blown = belly[:, None, None] * np.sin(np.pi * u ** 0.9)
    hang = line + out * (shape[:, :, :1] + blown) + UP * shape[:, :, 1:2] + side * shape[:, :, 2:3]
    steps = np.diff(np.concatenate([[0.0], GROUND]))[None, :, None]
    lie = foot[:, None] + np.cumsum(along * steps, 1)
    points = np.concatenate([hang, lie], 1)
    outs = np.concatenate([out, np.broadcast_to(along, lie.shape)], 1)
    if wave is not None:
        points = points + wave(points, outs)
    points[:, :, 1] = np.maximum(points[:, :, 1], FLOOR)
    return points, outs


def march(points, lengths):
    """The joints of a strand whose bones are `lengths` long, set along the way `points` (N, 3) from its first point: (n + 1, 3), and where each
    lies on it (in points)."""
    joints, at = [points[0]], [0.0]
    i = 1
    for l in lengths:
        p = joints[-1]
        while i < len(points) - 1 and (points[i] - p) @ (points[i] - p) < l * l:
            i += 1
        a, b = points[i - 1], points[i]
        d, f = b - a, a - p
        A, B, C = d @ d, 2 * (f @ d), f @ f - l * l
        root = max(B * B - 4 * A * C, 0.0)
        t = (-B + np.sqrt(root)) / max(2 * A, 1e-12)
        q = a + d * min(max(t, 0.0), 1.0) if 0.0 <= t <= 1.0 else a + d * t
        joints.append(p + unit(q - p) * l)
        at.append(i - 1 + min(max(t, 0.0), 1.0))
    return np.array(joints), np.array(at)


def lengthwise(root, ways, lengths, floor=FLOOR):
    """The joints of a strand from its root by its bones' own ways, none let through the floor: joints, and the ways as they came out."""
    p, out = [np.asarray(root, float)], []
    for d, l in zip(ways, lengths):
        q = p[-1] + d * l
        if q[1] < floor:
            drop = max(floor - p[-1][1], -l) if p[-1][1] > floor else 0.0
            level = np.array([d[0], 0.0, d[2]])
            n = np.linalg.norm(level)
            level = level / n if n > 1e-6 else np.array([0.0, 0.0, -1.0])
            q = p[-1] + UP * drop + level * np.sqrt(max(l * l - drop * drop, 0.0))
        out.append((q - p[-1]) / l)
        p.append(q)
    return np.array(p), np.array(out)


def swung(a, b, t):
    """Ways turned from `a` to `b` by `t` (n,), round and not across."""
    c = np.clip(np.einsum('ij,ij->i', a, b), -0.9999, 0.9999)
    w = np.arccos(c)[:, None]
    t = np.asarray(t, float)[:, None]
    return unit((a * np.sin((1.0 - t) * w) + b * np.sin(t * w)) / np.sin(w))


def frames(ways, outs, twist=None):
    """Each bone's frame, its columns (across, along, off the cloth): `ways` (..., 3) along it, `outs` the level way out where it is. A strand
    that hangs shows its face outward; one that lies on the ground shows it upward."""
    d = unit(ways)
    r = np.asarray(outs, float)
    n = -d[..., 1:2] * r + np.sum(d * r, -1, keepdims=True) * UP
    n = unit(n - d * np.sum(n * d, -1, keepdims=True) + 1e-9)
    if twist is not None:
        a = np.radians(np.asarray(twist, float))[..., None]
        n = n * np.cos(a) + np.cross(d, n) * np.sin(a)
    return np.stack([np.cross(d, n), d, n], -1)


def quats(m):
    """The quaternions (x, y, z, w) of turns given as matrices (..., 3, 3)."""
    m = np.asarray(m, float)
    t = np.stack([1 + m[..., 0, 0] - m[..., 1, 1] - m[..., 2, 2], 1 - m[..., 0, 0] + m[..., 1, 1] - m[..., 2, 2], 1 - m[..., 0, 0] - m[..., 1, 1] + m[..., 2, 2],
                  1 + m[..., 0, 0] + m[..., 1, 1] + m[..., 2, 2]], -1)
    k = t.argmax(-1)
    a, b, c = m[..., 2, 1] - m[..., 1, 2], m[..., 0, 2] - m[..., 2, 0], m[..., 1, 0] - m[..., 0, 1]
    xy, xz, yz = m[..., 0, 1] + m[..., 1, 0], m[..., 0, 2] + m[..., 2, 0], m[..., 1, 2] + m[..., 2, 1]
    all4 = np.stack([np.stack([t[..., 0], xy, xz, a], -1), np.stack([xy, t[..., 1], yz, b], -1), np.stack([xz, yz, t[..., 2], c], -1), np.stack([a, b, c, t[..., 3]], -1)], -2)
    q = np.take_along_axis(all4, k[..., None, None].repeat(4, -1), -2)[..., 0, :]
    return unit(q)


def times(a, b):
    """The products of quaternions, many at once."""
    ax, ay, az, aw = np.moveaxis(np.asarray(a, float), -1, 0)
    bx, by, bz, bw = np.moveaxis(np.asarray(b, float), -1, 0)
    return np.stack([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz], -1)


def back(q):
    return np.asarray(q, float) * [-1.0, -1.0, -1.0, 1.0]
