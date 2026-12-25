"""
The winged hybrid ("The Festival"): its body as generated and as changed by hand, and its skin's weights (the sheet:
docs/creature_models/winged_hybrid.md). Tripo AI made it from the tale's words (2026-12-07, the sheet has the prompt and the task ids):
tripo_body.py brought the download to build/winged_hybrid/body.npz unrigged, turned to face +z. Here it is grown, and two hand changes
are made to it: Tripo stood the whole beast turned a little to its left, and its head further round, so the body is turned back square
(`YAW`) and the head and the top of the neck turned on round to face ahead with it (`HEAD_YAW`, eased down the neck). Its skeleton is
ours (winged_hybrid.py); each point is weighted to the bones of the region it is in (a wing, a leg, the trunk and the head), by how
near it lies to each.
"""

from __future__ import annotations

import numpy as np

import tripo

GROWN = 1.8  # the crown of its head as made, standing: a beast to bear a rider, "a horde of tame, trained, hybrid winged things"
YAW = -14.0  # degrees the whole body is turned back (to its right) to stand square: its wings level across, its feet side by side
HEAD_YAW = -31.0  # and the head and the neck's top turned on as far, from the neck's root (NECK_Y) up
HEAD_AT = (0.02, 0.07)  # (x, z) the head turns about
NECK_Y = (1.3, 1.5)  # where the neck's turn eases in, from none to all of it
_BODY = []


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _turn(p, deg, about=(0.0, 0.0)):
    a = np.radians(deg)
    x, z = p[:, 0] - about[0], p[:, 2] - about[1]
    out = p.copy()
    out[:, 0] = about[0] + x * np.cos(a) + z * np.sin(a)
    out[:, 2] = about[1] - x * np.sin(a) + z * np.cos(a)
    return out


def _hand(p):
    """The hand changes: the whole turned square, then the head and the neck's top turned on (the wings' wrists, beside the head, left)."""
    p = _turn(p, YAW)
    head = (np.abs(p[:, 0] - HEAD_AT[0]) < 0.36) & (p[:, 1] > NECK_Y[0] - 0.02)
    k = head * _smooth(NECK_Y[0], NECK_Y[1], p[:, 1])
    turned = _turn(p, HEAD_YAW, HEAD_AT)
    return p + (turned - p) * k[:, None]


def made():
    """The body as made, grown and changed by hand (built once)."""
    if not _BODY:
        b = tripo.Body('winged_hybrid', GROWN)
        b.P = _hand(b.P)
        _BODY.append(b)
    return _BODY[0]


def _segment(p, a, b):
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(((p - a) @ d) / max(d @ d, 1e-12), 0.0, 1.0)
    return np.linalg.norm(p - (a + t[:, None] * d), axis=1)


def regions(p, J):
    """Which bones each point may be weighted to, by where it lies: (mask (N,), bones, falloff in metres) for each region."""
    x, y = p[:, 0], p[:, 1]
    out = []
    for s, sx in (('L', 1.0), ('R', -1.0)):
        ax = x * sx
        wing = ((ax > 0.33) & (y > 0.22)) | (ax > 0.6)
        out.append((wing, [f'wing{s}1', f'wing{s}2', f'finger{s}1', f'finger{s}2', f'finger{s}3', 'chest', 'spine'], 0.07))
        out.append(('leg' + s, [f'thigh{s}', f'shin{s}', f'meta{s}', f'foot{s}', 'hips'], 0.04))
    out.append(('head', ['neck1', 'neck2', 'head', 'chest'], 0.06))
    out.append(('trunk', ['hips', 'spine', 'chest', 'neck1'], 0.12))
    return out


def weights(names, sk):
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
    for mask, bones, fall in regions(p, None):
        if isinstance(mask, str):  # a leg: the points near its bones below the belly; the head: above the neck's root
            if mask.startswith('leg'):
                s = mask[3]
                near = np.min([seg[b] for b in bones[:4]], axis=0)
                mask = (near < np.where(p[:, 1] > 0.42, 0.15, np.where(p[:, 1] > 0.3, 0.12, 0.25))) & (p[:, 1] < 0.82)  # (the feathered thighs; the spread talons) & (np.sign(p[:, 0] - 0.03) == (1.0 if s == 'L' else -1.0))
            elif mask == 'head':
                mask = (p[:, 1] > 1.32) & (np.abs(p[:, 0] - 0.03) < 0.36)
            else:
                mask = np.ones(len(p), bool)
        mask = mask & ~taken
        d = np.stack([seg[b][mask] for b in bones], 1)
        k = np.exp(-((d - d.min(1, keepdims=True)) / fall) ** 2)
        for j, b in enumerate(bones):
            w[mask, col[b]] += k[:, j]
        taken |= mask
    w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
    jaw = _jaw(p)
    for f in ('head', 'neck2'):
        moved = w[:, col[f]] * jaw
        w[:, col[f]] -= moved
        w[:, col['jaw']] += moved
    return w / w.sum(1, keepdims=True)


def _jaw(p):
    """The lower bill: the beak's points under the gape's line (from the hinge to the hooked tip's root), behind the hook."""
    line = np.interp(p[:, 2], [0.22, 0.4], [1.668, 1.625])
    return (_smooth(0.2, 0.24, p[:, 2]) * _smooth(0.42, 0.39, p[:, 2]) * _smooth(line + 0.008, line - 0.008, p[:, 1]) * (p[:, 1] > 1.5)
            * _smooth(0.09, 0.06, np.abs(p[:, 0] - 0.03)))
