"""
The ghoul's body as generated and as changed by hand, and its skin's weights (the sheet: docs/CREATURE_MODELS.md, "The ghoul", and
"The ghoul remade with Tripo"). Tripo AI made it from the tale's words (2026-12-09): tripo_body.py brought the download to build/ghoul/body.npz
unrigged, turned to face +z (`--ahead x`). Here it is grown, and one hand change is made to it: Tripo turned the head on its neck a
little to its left, so the head and the neck's fore end are turned back to face ahead (`HEAD_YAW`, eased in along the neck). Its
skeleton is the ghoul's own (ghoul.py: the hocked legs, the long arms, the ears and the jaw), fitted to this body; each point is
weighted to the bones of the region it lies in (an arm, a hand, a leg, the head, the trunk), by how near it lies to each.
"""

from __future__ import annotations

import numpy as np

import tripo

GROWN = 1.743  # the top of the spined hump as made: the painted ghoul's height (its ears' tips 1.72 m), so its capsule holds it as before
HEAD_YAW = -11.0  # degrees the head is turned back (to its right): its muzzle then points ahead (its ears, set unlike, stay a little askew)
HEAD_AT = (0.03, 0.35)  # (x, z) it turns about: the neck's root before the hump
NECK_Z = (0.32, 0.52)  # where the turn eases in along the neck, from none to all of it
_BODY = []


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _turn(p, deg, about):
    a = np.radians(deg)
    x, z = p[:, 0] - about[0], p[:, 2] - about[1]
    out = p.copy()
    out[:, 0] = about[0] + x * np.cos(a) + z * np.sin(a)
    out[:, 2] = about[1] - x * np.sin(a) + z * np.cos(a)
    return out


def _hand(p):
    """The head turned square (the arms, which hang beside it, are left)."""
    k = (p[:, 1] > 0.85) & (np.abs(p[:, 0]) < 0.36)
    k = k * _smooth(NECK_Z[0], NECK_Z[1], p[:, 2])
    return p + (_turn(p, HEAD_YAW, HEAD_AT) - p) * k[:, None]


def made():
    """The body as made, grown and changed by hand (built once)."""
    if not _BODY:
        b = tripo.Body('ghoul', GROWN)
        b.P = _hand(b.P)
        _BODY.append(b)
    return _BODY[0]


def _segment(p, a, b):
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(((p - a) @ d) / max(d @ d, 1e-12), 0.0, 1.0)
    return np.linalg.norm(p - (a + t[:, None] * d), axis=1)


def _regions(p, J):
    """Which bones each point may be weighted to: (mask, bones, falloff in metres), the first region that claims a point keeps it."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    out = []
    for s, sx in (('L', 1.0), ('R', -1.0)):
        j, ax = J[s], x * sx
        out.append(((ax > abs(j['wrist'][0]) - 0.16) & (y < j['wrist'][1] + 0.03), ['hand' + s, 'f1' + s, 'f2' + s, 'f3' + s, 'th' + s, 'fore' + s], 0.03))
        out.append((ax > 0.42, ['clav' + s, 'arm' + s, 'fore' + s, 'hand' + s, 'chest'], 0.05))
    for s, sx in (('L', 1.0), ('R', -1.0)):
        j, ax = J[s], x * sx
        out.append(((ax > 0.02) & (y < j['knee'][1] + 0.06), ['thigh' + s, 'shin' + s, 'hock' + s, 'hoof' + s], 0.04))
    ears = np.min([_segment(p, J[s]['ear'], J[s]['ear_tip']) for s in 'LR'], axis=0)
    out.append(((y > J['ear_root']) & (ears < 0.06), ['earL', 'earR', 'head'], 0.03))
    out.append(((z > NECK_Z[0]) & (y > 0.85), ['neck', 'head', 'chest'], 0.07))
    out.append((y > 0.0, ['hips', 'spine', 'chest', 'neck', 'clavL', 'clavR', 'thighL', 'thighR', 'armL', 'armR'], 0.06))
    return out


def weights(names, sk, J):
    """Each point of the body's weights over `names` (N, B): within its region, every bone eased by how much nearer the nearest is."""
    p = made().P
    seg = {}
    for n in names:
        i = sk.index(n)
        kids = sk.children(i)
        tail = sk.tail.get(n, sk.head[kids[0]] if kids else sk.head[i])
        seg[n] = _segment(p, sk.head[i], tail)
    col = {n: k for k, n in enumerate(names)}
    w = np.zeros((len(p), len(names)))
    taken = np.zeros(len(p), bool)
    for mask, bones, fall in _regions(p, J):
        mask = mask & ~taken
        d = np.stack([seg[b][mask] for b in bones], 1)
        k = np.exp(-((d - d.min(1, keepdims=True)) / fall) ** 2)
        for j, b in enumerate(bones):
            w[mask, col[b]] += k[:, j]
        taken |= mask
    w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
    jaw = _jaw(p, J)
    moved = w[:, col['head']] * jaw
    w[:, col['head']] -= moved
    w[:, col['jaw']] += moved
    return w / w.sum(1, keepdims=True)


def _jaw(p, J):
    """The lower jaw: the muzzle's points on the lower side of the open mouth's line (its corner to the lower teeth's front), from just behind
    the hinge forward, between the cheeks (the maw stands open as made, so the line runs between the teeth)."""
    (az, ay), (bz, by) = J['gape']
    side = ((bz - az) * (p[:, 1] - ay) - (by - ay) * (p[:, 2] - az)) / np.hypot(bz - az, by - ay)  # (below the line: negative)
    hinge = np.asarray(J['jaw'])
    return (_smooth(0.008, -0.008, side) * _smooth(hinge[2] - 0.07, hinge[2] + 0.02, p[:, 2]) * _smooth(hinge[1] + 0.02, hinge[1] - 0.02, p[:, 1])
            * (p[:, 1] > 0.8) * _smooth(0.13, 0.09, np.abs(p[:, 0])))
