"""
What of the Shunned House entity is made by hand (its sheet, docs/creature_models/shunned_house_entity.md): its eyes and the nitre's
figure on the floor.

- The eyes: "It was all eyes—wolfish and mocking". Twenty, set without order through the vapour and two on the head's bulges, each a
  narrow slanted almond facing out, lit of itself. Three sets (`SETS`): those always open; those each wind-up opens (the tell); those
  only its phase's turn opens, with all the rest. Each set rides a bone of its own at each height (`eye bones`), so the game can open it.
- The nitre: "a sort of cloudy whitish pattern on the dirt floor—a vague, shifting deposit of mould or nitre" that "bore an uncanny
  resemblance to a doubled-up human figure". A thin sheet on the floor under the vapour, cut by the cell to the shape of a man lying
  curled on his side, knees drawn up to his chest, its edge ragged; on one bone (`nitre`), spread by a morph.

Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import shunned_house_entity_clay as clay
import shunned_house_entity_vapour as vapour

BANDS = [('Lo', 'v1', 1.0), ('Mid', 'v2', 1.6), ('Hi', 'v3', 2.15)]  # where each set's bones sit, on which of the axis' bones
SETS = {'eyes': 'ogle', 'eyes2': 'leer', 'eyes3': 'glare'}  # the part, its bones' name
# The eyes: set, the angle it faces from ahead toward its left, its height, how far into the figure's round (its share), its length, its slant (degrees).
EYES = [('eyes', 8, 1.92, 0.8, 0.15, 18), ('eyes', 38, 1.34, 0.84, 0.12, -14), ('eyes', 322, 1.62, 0.82, 0.13, 22), ('eyes', 96, 2.18, 0.8, 0.12, -20),
        ('eyes', 214, 1.1, 0.86, 0.11, 16), ('eyes', 276, 2.05, 0.8, 0.12, -24),
        ('eyes2', 350, 1.05, 0.84, 0.12, -18), ('eyes2', 22, 2.24, 0.78, 0.11, 24), ('eyes2', 60, 1.7, 0.82, 0.14, 12), ('eyes2', 300, 1.3, 0.85, 0.12, -10),
        ('eyes2', 150, 1.82, 0.82, 0.11, 20), ('eyes2', 248, 1.58, 0.84, 0.12, -22),
        ('eyes3', 340, 2.3, 0.72, 0.1, -12), ('eyes3', 72, 1.12, 0.86, 0.12, 26), ('eyes3', 25, 1.58, 0.84, 0.1, -26), ('eyes3', 120, 1.38, 0.84, 0.11, 14),
        ('eyes3', 186, 2.02, 0.8, 0.12, -16), ('eyes3', 302, 1.86, 0.8, 0.11, 18)]
GROW = 1.5  # (the lengths above, as first set, read as a pixel at eight metres: half again)
HEAD_EYES = [(1, (0.165, 2.77, 0.25), 0.12, 24), (-1, (-0.165, 2.77, 0.25), 0.12, -24)]  # on the bulges of the head: the side, where, its length, its slant


def eye_bones():
    """(bone, parent, where): each set's bone at each height, and the head's own."""
    out = [(f'{name}{band}', spine, vapour.axis(y)) for name in SETS.values() for band, spine, y in BANDS]
    return out + [('ogleHead', 'head', np.array(clay.HEAD) + (0.0, 0.1, 0.1))]


def _band(y):
    return min(BANDS, key=lambda b: abs(b[2] - y))[0]


@lru_cache(maxsize=None)
def placed():
    """Every eye: (bone, part, centre, along it, up it, out of it, length)."""
    out = []
    for part, deg, y, share, length, slant in EYES:
        n = vapour.way(deg)
        centre = vapour.axis(y) + n * share * vapour.figure(deg, y)
        along, up = vapour.across(deg), np.array([0.0, 1.0, 0.0])
        s = np.radians(slant)
        along, up = along * np.cos(s) + up * np.sin(s), up * np.cos(s) - along * np.sin(s)
        out.append((SETS[part] + _band(y), part, centre, along, up, n, length * GROW))
    for side, at, length, slant in HEAD_EYES:
        n = np.array([0.82 * side, 0.1, 0.56])
        n /= np.linalg.norm(n)
        along = np.cross(np.array([0.0, 1.0, 0.0]), n)
        along /= np.linalg.norm(along)
        up = np.cross(n, along)
        s = np.radians(slant)
        along, up = along * np.cos(s) + up * np.sin(s), up * np.cos(s) - along * np.sin(s)
        out.append(('ogleHead', 'eyes', np.array(at), along, up, n, length))
    return tuple(out)


def _eye(bone, centre, along, up, out, length):
    """A narrow almond: pointed at both corners, its height a third of its length, bulging a little out of the vapour."""
    rings = [-0.3, 0.0, 0.3]
    pts = [centre - along * length / 2]
    for s in rings:
        k = (1.0 - (2 * s) ** 2) ** 0.7
        h, d = 0.17 * length * k, 0.12 * length * k
        for j in range(6):
            ph = 2 * np.pi * j / 6
            pts.append(centre + along * s * length + up * h * np.cos(ph) + out * d * np.sin(ph))
    pts.append(centre + along * length / 2)
    pts = np.array(pts)
    tris = [(0, 1 + (j + 1) % 6, 1 + j) for j in range(6)]
    for i in range(len(rings) - 1):
        for j in range(6):
            a, b = 1 + i * 6 + j, 1 + i * 6 + (j + 1) % 6
            tris += [(a, b, a + 6), (b, b + 6, a + 6)]
    last = len(pts) - 1
    tris += [(last, 1 + 12 + j, 1 + 12 + (j + 1) % 6) for j in range(6)]
    tris = np.array(tris)
    keep = []
    for a, b, c in tris:  # every face outward
        nrm = np.cross(pts[b] - pts[a], pts[c] - pts[a])
        keep.append((a, b, c) if nrm @ (pts[[a, b, c]].mean(0) - centre) >= 0 else (a, c, b))
    return {'points': pts, 'tris': np.array(keep), 'bones': [bone] * len(pts)}


# The nitre's figure, from above: capsules (two ends on the floor, x and z, and a radius) of a man lying curled on his right side.
CURLED = [((0.62, -0.12), (0.62, -0.12), 0.17),  # the head, bowed
          ((0.42, -0.05), (-0.02, 0.18), 0.22), ((-0.02, 0.18), (-0.38, 0.0), 0.23),  # the back, bent double
          ((-0.34, -0.02), (0.18, -0.42), 0.16), ((0.18, -0.42), (-0.32, -0.58), 0.12),  # a thigh drawn up, the shin folded back
          ((-0.28, 0.06), (0.26, -0.3), 0.14), ((0.26, -0.3), (-0.18, -0.48), 0.11),  # the other, under it
          ((0.4, -0.12), (0.3, -0.36), 0.09), ((0.3, -0.36), (0.42, -0.5), 0.07)]  # an arm clasping the knees
CELL = 0.075
NITRE_Y = 0.012


def _to_seg(p, a, b):
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(((p - a) @ d) / max(float(d @ d), 1e-9), 0.0, 1.0)
    return np.linalg.norm(p - (a + t[:, None] * d), axis=1)


@lru_cache(maxsize=None)
def nitre_mask():
    """Which cells of the floor the figure covers (the grid's corners in x and z, and the cells in), its edge ragged."""
    xs = np.arange(-1.05, 1.05 + 1e-9, CELL)
    zs = np.arange(-1.0, 0.62 + 1e-9, CELL)
    cx, cz = np.meshgrid((xs[:-1] + xs[1:]) / 2, (zs[:-1] + zs[1:]) / 2, indexing='ij')
    p = np.stack([cx.ravel(), cz.ravel()], 1)
    scale = 1.25  # (a man's size, the deposit vaguer and wider than him)
    inside = np.full(len(p), -9.0)
    for a, b, r in CURLED:
        inside = np.maximum(inside, r * scale - _to_seg(p, np.array(a) * scale, np.array(b) * scale))
    rng = np.random.default_rng(1919)
    rag = 0.05 * np.sin(p[:, 0] * 23.0 + p[:, 1] * 11.0) + 0.04 * rng.uniform(-1, 1, len(p))
    near_fungus = np.min([np.hypot(p[:, 0] - f[0], p[:, 1] - f[2]) for f in (clay.fungus_at(k) for k in range(len(clay.FUNGI)))], 0)
    keep = (inside + rag > 0.0) & (near_fungus > 0.18)
    return xs, zs, keep.reshape(cx.shape)


def _nitre():
    xs, zs, keep = nitre_mask()
    rng = np.random.default_rng(1928)
    index, pts, tris = {}, [], []

    def corner(i, j):
        if (i, j) not in index:
            index[(i, j)] = len(pts)
            pts.append((xs[i] + rng.uniform(-0.012, 0.012), NITRE_Y + rng.uniform(-0.003, 0.003), zs[j] + rng.uniform(-0.012, 0.012)))
        return index[(i, j)]
    for i, j in zip(*np.nonzero(keep)):
        a, b, c, d = corner(i, j), corner(i + 1, j), corner(i + 1, j + 1), corner(i, j + 1)
        tris += [(a, d, c), (a, c, b)]  # (facing up)
    pts = np.array(pts)
    return {'points': pts, 'tris': np.array(tris), 'bones': ['nitre'] * len(pts)}


def meshes():
    return [_eye(bone, c, al, up, n, length) for bone, _, c, al, up, n, length in placed()] + [_nitre()]
