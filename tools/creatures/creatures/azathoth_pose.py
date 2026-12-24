"""
How Azathoth is posed (docs/creature_models/azathoth.md). He lies where he lies: the sprawl leans and shifts a little, the smaller sprawl on it
nods with its whirl; each lobe is a bone that is pushed, and swells (its `scale_`). A rope is a line from its root through four places in the
world, laid over whatever of him it crosses and over the floor.

Channels (metres, degrees; the world's axes unless said): `core`, `crown` moved, `core_rot`, `crown_rot` turned (pitch, yaw, roll); `lobe` (17, 3),
`rim` (12, 3), `knob` (9, 3), `dome` (4, 3) pushed; `gape` (8) how far a mouth is open beyond how it was made (-27: shut); `skew` (8) its lips
drawn past each other; `mouthturn` (8, 3); `rope` (12, 4, 3) the places of a rope; `spin` the whirl's turn, and `scale_whirl` its light and how
far open it is (src/render/shaders/whirl.ts).
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import azathoth_rig as rig_
import azathoth_whole as whole
from azathoth_pieces import smooth
from rig import IDENT, between, euler, qinv, qmul, qnorm, qrot, quat

BENDS = 66.0  # degrees a rope bends at one of its joints, at the most
STEP = 0.5  # metres to a square of the map of his back


@lru_cache(maxsize=1)
def back():
    """How high his back is, by the half metre: what a rope lies on."""
    from scipy.ndimage import gaussian_filter, maximum_filter
    n = int(48 / STEP) + 1
    high = np.zeros((n, n))
    for name, P, _, kind, _ in whole.meshes(0):
        if kind == 'rope':
            continue
        i, j = (np.clip(((P[:, a] + 24.0) / STEP).round().astype(int), 0, n - 1) for a in (0, 2))
        np.maximum.at(high, (i, j), P[:, 1])
    return gaussian_filter(maximum_filter(high, 3), 1.3)


def height(p):
    from scipy.ndimage import map_coordinates
    return map_coordinates(back(), [(p[:, 0] + 24.0) / STEP, (p[:, 2] + 24.0) / STEP], order=1, mode='nearest')


def _spline(p, n=56):
    """A line through the places: Catmull-Rom."""
    q = np.concatenate([[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]])
    t = np.linspace(0.0, len(p) - 1.0, n)
    i = np.minimum(t.astype(int), len(p) - 2)
    u = (t - i)[:, None]
    a, b, c, d = q[i], q[i + 1], q[i + 2], q[i + 3]
    return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3)


def rope(k, root, places, under):
    """The joints of a rope through its places, from its root; past the last it goes on as it was going. `under`: how much of what is beneath holds it up."""
    c = _spline(np.concatenate([[root], places]))
    long = rig_.ROPE_LONG[k]
    s = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))])
    if s[-1] < long + 0.1:
        on = c[-1] - c[-4]
        c = np.concatenate([c, c[-1] + on / np.linalg.norm(on) * np.linspace(0.1, 1.0, 6)[:, None] * (long + 0.2 - s[-1])])
    girth = 0.75 * rig_.ROPE_GIRTH[k]
    for _ in range(2):
        s = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))])
        bed = height(c) * max(under, 0.0) + girth * (1.1 - 0.5 * np.minimum(s / long, 1.0)) - 14.0 * max(-under, 0.0)  # (below nought: it goes down through the floor)
        free = smooth(0.8, 3.6, s)
        over = np.logaddexp(0.0, (bed - c[:, 1]) * 2.2) / 2.2
        c = c + np.stack([0 * over, over * free, 0 * over], 1)
        c[1:-1] = 0.25 * c[:-2] + 0.5 * c[1:-1] + 0.25 * c[2:]
    s = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))])
    t = np.linspace(0.0, long, rig_.LINKS + 1)
    return np.stack([np.interp(t, s, c[:, a]) for a in range(3)], 1)


def eased(J, long):
    """The joints of the ropes (n, LINKS + 1, 3), none of them bent more than `BENDS` at one of them: folded sharper than that a rope is pinched
    flat, and which way up it lies past the fold turns over from one frame to the next. Its root stays, and every link is as long as it was."""
    L = (np.asarray(long, float) / rig_.LINKS)[:, None]
    least = 2.0 * L * np.cos(np.radians(BENDS / 2))
    root, low = J[:, 0].copy(), J[:, :, 1] - 0.5
    J = J.copy()
    for _ in range(28):
        d = J[:, 2:] - J[:, :-2]
        n = np.linalg.norm(d, axis=2)
        p = (0.5 * np.maximum(least - n, 0.0) / np.maximum(n, 1e-6))[:, :, None] * d
        J[:, 2:] += p
        J[:, :-2] -= p
        J[:, 0] = root
        d = np.diff(J, axis=1)
        n = np.linalg.norm(d, axis=2)
        p = (0.5 * (n - L) / np.maximum(n, 1e-6))[:, :, None] * d
        J[:, 1:] -= p
        J[:, :-1] += p
        J[:, 0] = root
        J[:, :, 1] = np.maximum(J[:, :, 1], low)
    d = np.diff(J, axis=1)
    return root[:, None] + np.concatenate([np.zeros((len(J), 1, 3)), np.cumsum(d / np.linalg.norm(d, axis=2, keepdims=True) * L[:, :, None], axis=1)], 1)


def _chain(rest, joints, names, rot, parent):
    """The turns of a chain laid through its joints, twisted no more than it must be."""
    before = (rest[1] - rest[0]) / np.linalg.norm(rest[1] - rest[0])
    q = qmul(between(qrot(parent, before), joints[1] - joints[0]), parent)
    up = parent
    for i, n in enumerate(names):
        if i:
            q = qnorm(qmul(between(joints[i] - joints[i - 1], joints[i + 1] - joints[i]), q))
        rot[n] = qmul(qinv(up), q)
        up = q


_FACE = {k: rig_.mouth_frame(k)[1] for k in range(len(rig_.MOUTHS))}
_ROPE = {k: rig_.rope_line(k) for k in range(rig_.ROPES)}


def solve(sk, ch):
    rot, pos = {}, {}
    wq, wp = {}, {}
    up, upq, upp = np.zeros(3), IDENT, np.zeros(3)
    for n in ('core', 'crown'):
        at = sk.head[sk.index(n)]
        rot[n], pos[n] = euler(*ch.v(n + '_rot')), ch.v(n)
        wp[n] = upp + qrot(upq, at - up + pos[n])
        wq[n] = qmul(upq, rot[n])
        up, upq, upp = at, wq[n], wp[n]
    for name, bones in (('lobe', rig_.LOBE), ('rim', rig_.RIM), ('knob', rig_.KNOB), ('dome', [f'dome_{k}' for k in range(len(rig_.DOMES))])):
        for n, v in zip(bones, np.asarray(ch[name], float).reshape(-1, 3)):
            pos[n] = v
    gape, skew = np.asarray(ch['gape'], float).ravel(), np.asarray(ch['skew'], float).ravel()
    faces = np.asarray(ch['mouthturn'], float).reshape(-1, 3)
    for k in range(len(rig_.MOUTHS)):
        base, lip, jaw, _ = rig_.mouth_bones(k)
        across, high, out = _FACE[k]
        big = rig_.MOUTHS[k][2]
        rot[base] = qmul(qmul(quat(high, faces[k, 1]), quat(across, faces[k, 0])), quat(out, faces[k, 2]))
        shut = np.clip(-gape[k] / 27.0, -0.8, 1.15)  # (the lips come together by turning and by closing up)
        rot[lip], rot[jaw] = qmul(quat(out, 0.6 * skew[k]), quat(across, -0.52 * gape[k])), qmul(quat(out, -skew[k]), quat(across, 0.72 * gape[k]))
        pos[lip] = (-0.085 * shut * high + 0.012 * skew[k] * across * 0.5) * big
        pos[jaw] = (0.115 * shut * high + 0.03 * max(shut, 0.0) * out - 0.012 * skew[k] * across * 0.5) * big
    ropes = np.asarray(ch['rope'], float).reshape(rig_.ROPES, 4, 3)
    under = np.broadcast_to(np.asarray(ch.get('bed', 1.0), float), (rig_.ROPES,)) if np.ndim(ch.get('bed', 1.0)) else np.full(rig_.ROPES, float(ch.get('bed', 1.0)))
    on = [rig_.rope_on(k) for k in range(rig_.ROPES)]
    J = np.stack([rope(k, wp[on[k]] + qrot(wq[on[k]], _ROPE[k][0] - sk.head[sk.index(on[k])]), ropes[k], under[k]) for k in range(rig_.ROPES)])
    for k, joints in enumerate(eased(J, rig_.ROPE_LONG[:rig_.ROPES])):
        _chain(_ROPE[k], joints, rig_.rope_bones(k), rot, wq[on[k]])
    rot['whirl'] = quat(rig_.AXIS, float(np.ravel(ch['spin'])[0]))
    return rot, pos, []
