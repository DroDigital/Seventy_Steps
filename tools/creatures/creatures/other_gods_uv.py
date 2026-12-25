"""
How the Other Gods' skin is laid on its page (build.py, `WAYS = {'unwrap': 'own'}`; own_charts.py): each arm and each feeler one strip,
unrolled as it was laid; each paw its palm and its back; the neck its two halves, left and right of the middle line it bows along; the sack
in seven pieces by the way each part of it lies from its middle and faces; each leg its outer and inner halves and its sole. Everything in
metres: the packer sizes it.
"""

from __future__ import annotations

import numpy as np

import other_gods_body as body
import other_gods_flesh as flesh
import other_gods_limbs as parts
import own_charts

MIDDLE = np.array([0.0, 2.7, -0.05])  # the middle of the sack, which its pieces are told from
_ROUND = [(np.sin(a), 0.0, np.cos(a)) for a in np.radians((0, 62, 118, 180, -118, -62))]
WAYS = np.array([*_ROUND, (0.0, -1.3, 0.35)], float)
FACES = 0.55  # how much the way a triangle faces counts beside where it lies
NECK = 3.35  # bones along the trunk from which the neck's two halves begin
PULLED = 0.05  # the share of a chart's triangles that may be pulled out of shape before it is cut in two
LEG = 1.10  # and the height a leg begins under


def unwrap(points, tris):
    """The corners' places (T, 3, 2) of the mesh."""
    out = np.zeros((len(tris), 3, 2))
    label, about = _labels(points, tris)
    arms, feelers = flesh.arms(), flesh.feelers()
    chart = 0
    for lab in np.unique(label):
        of = np.flatnonzero(label == lab)
        if lab < len(arms):
            out[of] = own_charts.strip(arms, points, tris[of], lab)
        elif 10 <= lab < 10 + len(feelers):
            out[of] = own_charts.strip(feelers, points, tris[of], lab - 10)
        for piece in own_charts.joined(tris[of]):
            for i, laid in _laid(points, tris, of[piece], about[lab]) if lab >= 30 else ((of[piece], out[of[piece]]),):
                out[i] = laid + [own_charts.APART * chart, 0.0]
                chart += 1
    print(f'  own charts: {chart}', flush=True)
    return out


def _laid(p, t, i, mid, tries=4):
    """The triangles `i` laid flat: [(which, their corners)]. One that will not lie flat (a loop of hide in it leaves the unwrap no way) is cut
    in two across its longest way and tried again."""
    toward = (p[t[i]] - mid).mean((0, 1))
    uv = own_charts.flat(p, t[i], toward / np.linalg.norm(toward), mid)
    if tries == 0 or len(i) < 12 or _pulled(p[t[i]], uv) < PULLED:
        return [(i, uv)]
    c = p[t[i]].mean(1)
    c = c - c.mean(0)
    ahead = c @ np.linalg.svd(c, full_matrices=False)[2][0] > 0.0
    out = []
    for half in (i[ahead], i[~ahead]):
        for piece in own_charts.joined(t[half]):
            out += _laid(p, t, half[piece], mid, tries - 1)
    return out


def _pulled(q, uv):
    """The share of triangles pulled to twice their length one way against another."""
    a = np.stack([np.linalg.norm(q[:, k] - q[:, (k + 1) % 3], axis=1) for k in range(3)], 1)
    b = np.stack([np.linalg.norm(uv[:, k] - uv[:, (k + 1) % 3], axis=1) for k in range(3)], 1)
    r = b / np.maximum(a, 1e-9)
    return float((r.max(1) > 2.0 * r.min(1)).mean())


def _labels(p, t):
    """Each triangle's chart, and the point each of the body's own lies about."""
    arms, feelers = flesh.arms(), flesh.feelers()
    pieces = own_charts.joined(t)  # (the shells are pieces of their own: the largest is the body with its arms)
    whole = max(pieces, key=len)
    label = np.full(len(t), -1)
    about = {}
    mid = p[t].mean(1)
    face = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    face /= np.maximum(np.linalg.norm(face, axis=1, keepdims=True), 1e-12)
    for piece in pieces:
        if piece is whole:
            continue
        c = mid[piece].mean(0)
        paw = min(parts.ARMS, key=lambda a: np.linalg.norm(flesh.of_paw(a, np.array([0.0, 0.3, 0.0])) - c))
        middle = flesh.of_paw(paw, np.array([0.0, 0.3, 0.0]))
        if np.linalg.norm(middle - c) < 0.35:
            palm = flesh.paw_place(paw)[0][:, 2]
            k = 30 + 2 * parts.ARMS.index(paw)
            label[piece] = np.where(((mid[piece] - middle) @ palm) / parts.paw_long(paw) + 0.25 * (face[piece] @ palm) > 0.02, k, k + 1)
            about[k] = about[k + 1] = middle
        else:
            on = feelers.on(p[np.unique(t[piece])])
            label[piece] = 10 + int(np.bincount(on[:, 0].astype(int)).argmax())
    i = whole
    out = np.stack([arms.on(p, k)[:, 2] for k in range(len(arms))], 1)
    off = flesh.off_body(p) - out.min(1)
    k = out.argmin(1)
    way = ((mid[i] - MIDDLE) * [1.0, 0.8, 1.0])
    way = ((way / np.linalg.norm(way, axis=1, keepdims=True) + FACES * face[i]) @ WAYS.T).argmax(1) + 40
    along = body.trunk_at(mid[i])
    line = np.interp(along, np.arange(3.0, 9.0), parts.NECK[:, 0])
    way = np.where(along > NECK, np.where(mid[i][:, 0] > line, 50, 51), way)
    leg = (mid[i][:, 1] < LEG) & (np.abs(mid[i][:, 0]) > 0.05)
    side = np.sign(mid[i][:, 0])
    outer = (mid[i][:, 0] - side * 0.86) * side + 0.35 * face[i][:, 0] * side > 0.0
    way = np.where(leg, 60 + 4 * (side > 0) + outer, way)
    way = np.where(leg & (p[t[i]][:, :, 1].max(1) < 0.05), 62 + 4 * (side > 0), way)
    votes = np.array([np.bincount(c, minlength=len(arms)).argmax() for c in k[t[i]]])
    mine = np.where(off[t[i]].mean(1) > 0.06, votes, way)
    label[i] = own_charts.tidied(mine, t[i], 30)
    for lab in range(40, 47):
        about[lab] = MIDDLE
    for lab in (50, 51):
        about[lab] = np.array([0.0, 4.3, 0.9])
    for s in (0, 1):
        for m in range(3):
            about[60 + 4 * s + m] = np.array([0.86 * (1 if s else -1), 0.5, 0.05])
    return label, about
