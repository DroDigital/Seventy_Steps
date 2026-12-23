"""
How Ghatanothoa's skin is laid on its page (build.py, `WAYS = {'unwrap': 'own'}`; tools/creatures/own_charts.py): each tentacle and the
trunk one strip, unrolled as it was laid; the heap in nine pieces by the way each part of it lies from its middle and faces; its three
sockets in halves. The pieces made by hand bring their own. Everything in metres: the packer sizes it.
"""

from __future__ import annotations

import numpy as np

import ghatanothoa_flesh as flesh
import ghatanothoa_pieces as pieces
import ghatanothoa_source as source
import own_charts

MIDDLE = np.array([0.0, 4.6, 0.0])  # the middle of the heap, which its pieces are told from
_ROUND = [(np.sin(a), 0.0, np.cos(a)) for a in np.radians((0, 58, 116, 180, -116, -58))]
WAYS = np.array([*_ROUND, (0.0, 1.15, 0.0), (0.0, -1.5, 0.0)], float)
FACES = 0.6  # how much the way a triangle faces counts beside where it lies
SOCKET = 0.16  # metres off an eye's ball: what lies nearer is its socket, a cup, laid in two halves
ROOT = 0.35  # metres nearer a limb than the heap from where the skin is the limb's


def unwrap(points, tris):
    """The corners' places (T, 3, 2) of a mesh whose last triangles are the pieces made by hand."""
    made = pieces.pieces()
    nb = len(tris) - sum(len(e['tris']) for e in made)
    t = tris[:nb]
    p = points[:int(t.max()) + 1]
    out = np.zeros((len(tris), 3, 2))
    label = _labels(p, t)
    limbs = flesh.limbs()
    chart = 0
    for k in range(len(limbs)):
        of = np.flatnonzero(label == k)
        out[of] = own_charts.strip(limbs, p, t[of], k)
        for piece in own_charts.joined(t[of]):
            out[of[piece]] += [own_charts.APART * chart, 0.0]
            chart += 1
    for way in range(len(WAYS) + 2 * len(pieces.EYES)):
        of = np.flatnonzero(label == len(limbs) + way)
        if not len(of):
            continue
        for piece in own_charts.joined(t[of]):
            about, toward = MIDDLE, WAYS[way % len(WAYS)] / np.linalg.norm(WAYS[way % len(WAYS)])
            if way >= len(WAYS):
                about = source.eye(pieces.EYES[(way - len(WAYS)) // 2])
                toward = (p[t[of[piece]]] - about).mean((0, 1))
                toward /= np.linalg.norm(toward)
            out[of[piece]] = own_charts.flat(p, t[of[piece]], toward, about) + [own_charts.APART * chart, 0.0]
            chart += 1
    at = nb
    for e in made:
        n = len(e['tris'])
        out[at:at + n] = e['uv'] + [own_charts.APART * chart, 0.0]
        at, chart = at + n, chart + 1
    print(f'  own charts: {chart}', flush=True)
    return out


def _labels(p, t):
    """Each triangle's chart: the limb it lies on, or the way its part of the heap lies from the middle; a scrap joins its neighbours."""
    limbs = flesh.limbs()
    n = len(limbs)
    out = np.stack([limbs.on(p, k)[:, 2] for k in range(n)], 1)
    k = out.argmin(1)
    on = flesh.off_body(p) - out.min(1)
    mid = (p[t].mean(1) - MIDDLE) * [1.0, 1.2, 1.0]
    face = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    face /= np.maximum(np.linalg.norm(face, axis=1, keepdims=True), 1e-12)
    way = ((mid / np.linalg.norm(mid, axis=1, keepdims=True) + FACES * face) @ WAYS.T).argmax(1)
    way[(p[t][:, :, 1].max(1) < 0.12)] = len(WAYS) - 1  # (its underside, one flat sheet)
    for i, s in enumerate(pieces.EYES):
        cup = np.linalg.norm(p[t] - source.eye(s), axis=2).max(1) < source.BALL[s] + SOCKET
        way[cup] = len(WAYS) + 2 * i + (p[t].mean(1)[cup, 0] > source.eye(s)[0])
    votes = np.array([np.bincount(c, minlength=n).argmax() for c in k[t]])
    label = np.where(on[t].mean(1) > ROOT, votes, n + way)
    return own_charts.tidied(label, t)
