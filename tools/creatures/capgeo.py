"""
Capsules posed and measured (2026-12-11): the geometry capcheck.py and chainapart.py share. A capsule is a segment and a radius in the
model's rest frame, carried by one bone; a pose carries it as the bone is carried (rigidly: no blend at the joints). Pure numpy, the
game's axes and quaternions (x, y, z, w), as rig.py.
"""

from __future__ import annotations

import numpy as np

EPS = 1e-12


def qmul_n(a, b):
    """Quaternions multiplied row by row (..., 4)."""
    ax, ay, az, aw = np.moveaxis(a, -1, 0)
    bx, by, bz, bw = np.moveaxis(b, -1, 0)
    return np.stack([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx,
                     aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz], -1)


def qrot_n(q, v):
    """Vectors turned by quaternions, row by row (..., 3)."""
    u, w = q[..., :3], q[..., 3:]
    return v + 2 * np.cross(u, np.cross(u, v) + w * v)


def world_frames(sk, rot, pos):
    """Every bone's world turn and place on every frame: rot (F, B, 4) and pos (F, B, 3) local, as keykit.solve_clip gives them,
    to (F, B, 4) and (F, B, 3). One pass down the tree, every frame at once."""
    rot, pos = np.asarray(rot, float), np.asarray(pos, float)
    wq, wp = np.empty_like(rot), np.empty_like(pos)
    for i in range(len(sk.names)):
        t = sk.offset(i) + pos[:, i]
        p = sk.parent[i]
        if p < 0:
            wq[:, i], wp[:, i] = rot[:, i], t
        else:
            wq[:, i] = qmul_n(wq[:, p], rot[:, i])
            wp[:, i] = wp[:, p] + qrot_n(wq[:, p], t)
    return wq, wp


def carry(sk, bones, a, b, wq, wp):
    """Rest capsule ends (C, 3) on bones (C,) carried by a pose's world turns and places (..., B, 4/3): the ends (..., C, 3) twice."""
    head = np.asarray(sk.head, float)[bones]
    q, t = wq[..., bones, :], wp[..., bones, :]
    return t + qrot_n(q, a - head), t + qrot_n(q, b - head)


def closest(p1, q1, p2, q2):
    """The nearest points of segments p1-q1 and p2-q2 (broadcast over leading axes; Ericson, Real-Time Collision Detection 5.1.9):
    the share along each (s, t), the two points and how far apart they are."""
    d1, d2, r = q1 - p1, q2 - p2, p1 - p2
    a = np.einsum('...i,...i->...', d1, d1)
    e = np.einsum('...i,...i->...', d2, d2)
    f = np.einsum('...i,...i->...', d2, r)
    c = np.einsum('...i,...i->...', d1, r)
    b = np.einsum('...i,...i->...', d1, d2)
    den = a * e - b * b
    with np.errstate(divide='ignore', invalid='ignore'):
        s = np.where(den > EPS, np.clip((b * f - c * e) / den, 0.0, 1.0), 0.0)
        t = np.where(e > EPS, (b * s + f) / np.where(e > EPS, e, 1.0), 0.0)
        low, high = t < 0.0, t > 1.0
        s = np.where(low, np.where(a > EPS, np.clip(-c / np.where(a > EPS, a, 1.0), 0.0, 1.0), 0.0), s)
        s = np.where(high, np.where(a > EPS, np.clip((b - c) / np.where(a > EPS, a, 1.0), 0.0, 1.0), 0.0), s)
        t = np.clip(t, 0.0, 1.0)
        s = np.where(a <= EPS, 0.0, s)
        t = np.where(a <= EPS, np.where(e > EPS, np.clip(f / np.where(e > EPS, e, 1.0), 0.0, 1.0), 0.0), t)
        s = np.where((e <= EPS) & (a > EPS), np.clip(-c / np.where(a > EPS, a, 1.0), 0.0, 1.0), s)  # the second a point (a clay ball)
    c1 = p1 + d1 * s[..., None]
    c2 = p2 + d2 * t[..., None]
    return s, t, c1, c2, np.linalg.norm(c1 - c2, axis=-1)
