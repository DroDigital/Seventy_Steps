"""
Cthulhu's twelve feelers as they are made (cthulhu_pieces.py): each a hose of even rings laid on its rest line (cthulhu_limbs.py), rooted in
the flesh under his eyes, so that it stands out of the face as a ridge and leaves it below. Those of his right are the mirrors of his
left's and share their places on the page: a strip as long as the feeler, unrolled from the middle of its underside, where its two rows of
suckers run. Left +x, ahead +z; metres.
"""

from __future__ import annotations

import numpy as np

import cthulhu_limbs as parts
from region_skin import smooth

SIDES, RINGS = 9, 3  # points to a ring, and rings to a bone
ROOT = ((0.0, 0.42), (0.10, 0.72), (0.24, 0.92))  # how it swells out of the face: how far along (in bones), and how thick beside its girth there
UNDER = 0.94  # its underside is a little flat


def _spline(j, t):
    """The place and the way of the line through the joints `j` at `t` (in links)."""
    n = len(j) - 1
    k = np.clip(np.floor(t).astype(int), 0, n - 1)
    u = (t - k)[:, None]
    q = np.concatenate([[2 * j[0] - j[1]], j, [2 * j[-1] - j[-2]]])
    a, b, c, d = q[k], q[k + 1], q[k + 2], q[k + 3]
    at = 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u ** 2 + (3 * b - a - 3 * c + d) * u ** 3)
    way = 0.5 * ((c - a) + 2 * (2 * a - 5 * b + 4 * c - d) * u + 3 * (3 * b - a - 3 * c + d) * u ** 2)
    return at, way / np.linalg.norm(way, axis=1, keepdims=True)


def rows():
    """How far along each ring lies, in bones."""
    n = parts.BONES
    return np.concatenate([[t for t, _ in ROOT], np.linspace(0.5, n - 0.12, int(round((n - 0.62) * RINGS)) + 1)])


def held(name, t):
    """What holds the feeler at `t` (in bones): [(bone, share)], each link's hold passing to the next about their joint."""
    b = parts.bones(name)
    x = float(np.clip(t - 0.5, 0.0, len(b) - 1.0))
    k = min(int(x), len(b) - 2)
    s = float(smooth(0.12, 0.88, x - k))
    return [(b[k], 1.0 - s), (b[k + 1], s)]


def hose(name):
    """One feeler: its points, its triangles, how far along each point is (bones), each point's (turn, metres along) and each corner's place."""
    j = parts.rest(name)
    m = parts.side(name)
    t = rows()
    at, way = _spline(j, t)
    y = _along(name, t)
    r = _girths(name) * (1.0 + 0.045 * np.sin(1.9 * t + parts.number(name)) * smooth(1.0, 2.0, t))
    out = parts.outward(name)
    a = 2 * np.pi * np.arange(SIDES + 1) / SIDES  # from the middle of its underside round to it again
    grid = []
    for i in range(len(t)):
        back = out - way[i] * float(out @ way[i])
        back /= np.linalg.norm(back)
        side = np.cross(back, way[i]) * m
        flat = 1.0 - (1.0 - UNDER) * np.clip(np.cos(a), 0.0, 1.0)
        grid.append(at[i] + r[i] * (-np.cos(a)[:, None] * back * flat[:, None] + np.sin(a)[:, None] * side))
    P, L = np.concatenate([g[:SIDES] for g in grid] + [j[-1:], at[:1] - 0.35 * r[0] * way[:1]]), len(t)
    tip, top = SIDES * L, SIDES * L + 1
    tris, corners = [], []
    where = lambda i, k: ((k / SIDES - 0.5) * 2 * np.pi * r[i], y[i])  # noqa: E731
    for i in range(L - 1):
        for k in range(SIDES):
            p, q, s, u = i * SIDES + k, i * SIDES + (k + 1) % SIDES, (i + 1) * SIDES + k, (i + 1) * SIDES + (k + 1) % SIDES
            wp, wq, ws, wu = where(i, k), where(i, k + 1), where(i + 1, k), where(i + 1, k + 1)
            two = [((p, s, q), (wp, ws, wq)), ((q, s, u), (wq, ws, wu))] if (i + k) % 2 else [((p, s, u), (wp, ws, wu)), ((p, u, q), (wp, wu, wq))]
            for tri, w in two:
                tris.append(tri)
                corners.append(w)
    for k in range(SIDES):
        end, top_ = (((k + 0.5) / SIDES - 0.5) * 2 * np.pi * r[-1], parts.length(name)), (((k + 0.5) / SIDES - 0.5) * 2 * np.pi * r[0], -0.4 * r[0])
        tris += [((L - 1) * SIDES + k, tip, (L - 1) * SIDES + (k + 1) % SIDES), (k, (k + 1) % SIDES, top)]
        corners += [(where(L - 1, k), end, where(L - 1, k + 1)), (where(0, k), where(0, k + 1), top_)]
    tris, corners = np.array(tris), np.array(corners)
    along = np.concatenate([np.repeat(t, SIDES), [parts.BONES, 0.0]])
    n = np.cross(P[tris[:, 1]] - P[tris[:, 0]], P[tris[:, 2]] - P[tris[:, 0]])
    if (n * (P[tris].mean(1) - at[np.clip(np.searchsorted(t, along[tris].mean(1)), 0, L - 1)])).sum() < 0:
        tris, corners = tris[:, ::-1], corners[:, ::-1]
    return P, tris, along, corners


def turns(name, corners):
    """For each corner of the strip, how far round it is (0 and 1 the middle of the underside, 0.5 the middle of its back) and how far along (metres)."""
    x, y = corners[..., 0], corners[..., 1]
    r = np.interp(y, _along(name, rows()), _girths(name))
    return np.stack([np.clip(x / (2 * np.pi * np.maximum(r, 1e-3)) + 0.5, 0.0, 1.0), y], -1)


def _along(name, t):
    """How many metres along the feeler `t` (in bones) is."""
    return np.interp(t, np.arange(parts.BONES + 1), parts.steps(name)[1]) * parts.length(name)


def _girths(name):
    r = parts.girth(name, _along(name, rows()) / parts.length(name))
    r[:len(ROOT)] *= [k for _, k in ROOT]
    return r


def pieces():
    out, first = [], {}
    for name in parts.NAMES:
        p, tris, along, corners = hose(name)
        two = [held(name, t) for t in along]
        mine = parts.number(name) not in first
        if mine:
            first[parts.number(name)] = len(out)
        out.append({'kind': 'feeler', 'points': p, 'tris': tris, 'bones': [max(v, key=lambda x: x[1])[0] for v in two], 'blend': two, 'uv': corners, 'turns': turns(name, corners), 'name': name,
                    'like': None if mine else first[parts.number(name)], 'turned': not mine})
    return out
