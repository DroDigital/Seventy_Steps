"""
How the star-spawn's skin is laid on its page (build.py, `WAYS = {'unwrap': 'own'}`): few pieces and no sliver, for its page is small
(256 px) and the charts' own unwrap (uv_charts.py) cut its folds into some 270. An arm is one strip, unrolled as it was laid
(star_spawn_flesh.on_arm): along it, and round it from the middle of its back, opened between its two rows of suckers. The body is cut into
seven by the way each part of it lies from its middle and faces, and its two sockets in halves, each laid flat with the least stretch. The pieces made
by hand bring their own.
Everything in metres: the packer sizes it.
"""

from __future__ import annotations

import numpy as np

import own_charts
import star_spawn_arms as arms
import star_spawn_body as made_by
import star_spawn_flesh as flesh

MIDDLE = np.array([0.0, 2.45, -0.25])  # the middle of the body, which its pieces are told from
WAYS = np.array([[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -0.8, 0.6], [0, -0.8, -0.6]], float)
FACES = 0.8  # how much the way a triangle faces counts beside where it lies
SOCKET = 0.04  # metres off an eye's ball: what lies nearer is its socket, a cup, laid in two halves
ROOT = 0.10  # metres nearer an arm than the body from where the skin is the arm's
APART = own_charts.APART


def unwrap(points, tris):
    """The corners' places (T, 3, 2) of a mesh whose last triangles are the pieces made by hand."""
    pieces = made_by.pieces()
    nb = len(tris) - sum(len(e['tris']) for e in pieces)
    t = tris[:nb]
    used = int(t.max()) + 1
    p = points[:used]
    out = np.zeros((len(tris), 3, 2))
    label = _labels(p, t)
    chart = 0
    for k in range(len(arms.NAMES)):
        of = np.flatnonzero(label == k)
        out[of] = own_charts.strip(flesh.limbs(), p, t[of], k)
        for piece in own_charts.joined(t[of]):
            out[of[piece]] += [APART * chart, 0.0]
            chart += 1
    for way in range(len(WAYS) + 4):
        of = np.flatnonzero(label == len(arms.NAMES) + way)
        if not len(of):
            continue
        for piece in own_charts.joined(t[of]):
            about, toward = MIDDLE, WAYS[way % len(WAYS)]
            if way >= len(WAYS):
                about = flesh.eye('LR'[(way - len(WAYS)) // 2])
                toward = (p[t[of[piece]]] - about).mean((0, 1))
                toward /= np.linalg.norm(toward)
            out[of[piece]] = own_charts.flat(p, t[of[piece]], toward, about) + [APART * chart, 0.0]
            chart += 1
    at = nb
    for e in pieces:
        n = len(e['tris'])
        out[at:at + n] = e['uv'] + [APART * chart, 0.0]
        at, chart = at + n, chart + 1
    print(f'  own charts: {chart}', flush=True)
    return out


def _labels(p, t):
    """Each triangle's chart: the arm it lies on, or the way its part of the body lies from the middle; a scrap joins its neighbours."""
    off = flesh.off_body(p)
    out = np.stack([flesh.on_arm(p, k)[:, 2] for k in range(len(arms.NAMES))], 1)
    k = out.argmin(1)
    on = off - out.min(1)
    mid = p[t].mean(1) - MIDDLE
    face = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    face /= np.maximum(np.linalg.norm(face, axis=1, keepdims=True), 1e-12)
    way = ((mid / np.linalg.norm(mid, axis=1, keepdims=True) + FACES * face) @ WAYS.T).argmax(1)
    for i, s in enumerate('LR'):
        cup = np.linalg.norm(p[t] - flesh.eye(s), axis=2).max(1) < flesh.BALL + SOCKET
        way[cup] = len(WAYS) + 2 * i + (p[t].mean(1)[cup, 0] > flesh.eye(s)[0])
    votes = np.array([np.bincount(c, minlength=len(arms.NAMES)).argmax() for c in k[t]])
    label = np.where(on[t].mean(1) > ROOT, votes, len(arms.NAMES) + way)
    return own_charts.tidied(label, t)

