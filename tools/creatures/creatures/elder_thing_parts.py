"""
What of the Elder Thing the repository's code makes (docs/creature_models/elder_thing.md):
- its device: "intricate devices employing unknown principles of energy", "curious weapons of molecular disturbance" (ch. VII): a small prism of dark metal,
  five-sided as they made all things, with five tapered prongs and a sunk five-sided ring, held by the front arm in the hollow its five tendrils leave
  between them (2026-12-27; it hung before the belly, held by nothing), raised and aimed for `elder_disturb`;
- the "three-inch wiry cilia of various prismatic colours" its head is covered with (ch. II; 2026-12-27): wires a game's pixel thick, that no generator draws.
"""

from __future__ import annotations

from functools import lru_cache
from math import cos, radians, sin, tau

import numpy as np

TRIS = 90  # of the device
HAND, LARGE = np.array([-0.070, 1.375, 0.660]), 1.15  # where its near end lies in the hand (metres), and how much larger it is than it was drawn
DRAWN = np.array([0.0, 1.10, 0.45])  # the same end, where it was drawn
WIRES = (24, 12, 4)  # cilia to a fifth of the crown, at each level of detail
CILIA = (WIRES[0] * 5 * 10, WIRES[1] * 5 * 4, WIRES[2] * 5 * 4)  # their triangles
LONG, THICK, SUNK = 0.076, 0.0040, 0.007  # metres: three inches; about half as thick as a pixel of the game is wide from three metres; its root's depth


def _pent_prism(z0, z1, r0, r1, y0, bone):
    """Closed 5-sided geometric prism centred on x=0, y=y0 along +z with outward normals."""
    verts = [[0.0, y0, z0], [0.0, y0, z1]]
    for z, r in ((z0, r0), (z1, r1)):
        for k in range(5):
            a = tau * k / 5.0
            verts.append([r * sin(a), y0 + r * cos(a), z])
    tris = []
    # Back cap (z0, normal -z), front cap (z1, normal +z), and 5 side quads
    for k in range(5):
        kn = (k + 1) % 5
        a, b = 2 + k, 2 + kn
        c, d = 7 + k, 7 + kn
        tris.append((0, a, b))
        tris.append((1, d, c))
        tris.append((a, c, d))
        tris.append((a, d, b))
    P = np.array(verts, float)
    T = np.array(tris, np.int32)
    # Check outward signed volume
    v0, v1, v2 = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]
    if float(np.sum(np.einsum('ij,ij->i', v0, np.cross(v1, v2))) / 6.0) < 0.0:
        T = T[:, [0, 2, 1]]
    return {'points': P, 'tris': T, 'bones': [bone] * len(P), 'blend': [[] for _ in range(len(P))]}


def _prong(ang, y0, z0, z1, r_base, r_tip, bone):
    """One of the 5 geometric focusing prongs around the front of the emitter (4-sided tapered blade)."""
    s, c = sin(ang), cos(ang)
    rx, ry = s, c
    tx, ty = c, -s
    pts = [
        [rx * (r_base - 0.012) - tx * 0.010, y0 + ry * (r_base - 0.012) - ty * 0.010, z0],
        [rx * (r_base + 0.014) - tx * 0.008, y0 + ry * (r_base + 0.014) - ty * 0.008, z0],
        [rx * (r_base + 0.014) + tx * 0.008, y0 + ry * (r_base + 0.014) + ty * 0.008, z0],
        [rx * (r_base - 0.012) + tx * 0.010, y0 + ry * (r_base - 0.012) + ty * 0.010, z0],
        [rx * r_tip, y0 + ry * r_tip, z1],
    ]
    tris = [(0, 2, 1), (0, 3, 2), (0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)]
    P = np.array(pts, float)
    T = np.array(tris, np.int32)
    v0, v1, v2 = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]
    if float(np.sum(np.einsum('ij,ij->i', v0, np.cross(v1, v2))) / 6.0) < 0.0:
        T = T[:, [0, 2, 1]]
    return {'points': P, 'tris': T, 'bones': [bone] * len(P), 'blend': [[] for _ in range(len(P))]}


def in_hand(p):
    """A place on the device as it was drawn -> where it is held."""
    return HAND + LARGE * (np.asarray(p, float) - DRAWN)


def pieces():
    """The five-sided device of dark metal in the front arm's hand."""
    y0 = 1.10
    out = [
        # Main pentagonal body housing (20 tris)
        _pent_prism(0.45, 0.59, 0.050, 0.066, y0, 'emitter'),
        # Recessed five-sided focusing collar ring (20 tris)
        _pent_prism(0.59, 0.64, 0.070, 0.052, y0, 'emitterRing'),
        # Central crystalline five-sided focusing core tip (20 tris)
        _pent_prism(0.64, 0.71, 0.026, 0.006, y0, 'emitterTip'),
    ]
    # Five geometric prongs projecting forward around the focusing ring (30 tris)
    for k in range(5):
        out.append(_prong(tau * k / 5.0, y0, 0.58, 0.72, 0.060, 0.040, 'emitterRing'))
    return [{**piece, 'points': in_hand(piece['points'])} for piece in out]


@lru_cache(maxsize=1)
def _roots():
    """Where the cilia of one fifth of the crown grow, the farthest from all before it each time, and which way each stands: (points, ways)."""
    from elder_thing_pieces import CROWN, PIECES
    from elder_thing_ways import folded
    P, T = PIECES.whole('crown')
    at, flat = P[T].mean(1), np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    n = flat / np.maximum(np.linalg.norm(flat, axis=1, keepdims=True), 1e-12)
    out, up = np.hypot(at[:, 0], at[:, 2]), at[:, 1] - CROWN
    fine = (np.abs(folded(at)) < radians(35.0)) & (out > 0.085) & (out < 0.285) & (up > -0.030) & (n[:, 1] > -0.25)
    at, n = at[fine], n[fine]
    took = [int(np.argmax(np.hypot(at[:, 0], at[:, 2])))]
    far = np.linalg.norm(at - at[took[0]], axis=1)
    while len(took) < WIRES[0]:
        took.append(int(np.argmax(far)))
        far = np.minimum(far, np.linalg.norm(at - at[took[-1]], axis=1))
    return at[took], n[took]


@lru_cache(maxsize=3)
def cilia(level=0):
    """The cilia at a level of detail: points, triangles, which wire each point is of, how far along it (0 its root, 1 its tip)."""
    from elder_thing_ways import RIDGES
    at, stands = _roots()
    rng = np.random.default_rng(1931)
    lean, long = rng.normal(0.0, 0.15, (WIRES[0], 3)), LONG * rng.uniform(0.85, 1.15, WIRES[0])
    P, T, of, along = [], [], [], []
    for k, ridge in enumerate(RIDGES):
        c, s = cos(ridge), sin(ridge)
        turn = np.array([[c, 0.0, s], [0.0, 1.0, 0.0], [-s, 0.0, c]])
        for w in range(WIRES[level]):
            root, way = at[w], stands[w] + [0.0, 0.35, 0.0] + lean[w] + 0.30 * at[w] * [1.0, 0.0, 1.0] / np.hypot(at[w][0], at[w][2])
            way = way / np.linalg.norm(way)
            side = np.cross(way, [0.0, 1.0, 0.0] if abs(way[1]) < 0.8 else [1.0, 0.0, 0.0])
            side /= np.linalg.norm(side)
            other, fall = np.cross(way, side), np.array([0.0, -0.22, 0.0]) + 0.30 * lean[w]  # (a wire: it bends a little, and springs)
            about = np.stack([side * cos(a) + other * sin(a) for a in (0.0, tau / 3, 2 * tau / 3)])
            ring = lambda t, r: root + way * (t * long[w]) + fall * (long[w] * t * t) + about * r  # noqa: E731
            rings = [ring(-SUNK / long[w], THICK)] + ([ring(0.55, 0.62 * THICK)] if level == 0 else [])
            points = np.concatenate([*rings, root[None] + way * long[w] + fall * long[w]])
            n, tris = 3 * (len(rings) - 1), [(0, 2, 1)]
            for a in range(3):
                b = (a + 1) % 3
                if n:
                    tris += [(a, b, 3 + b), (a, 3 + b, 3 + a)]
                tris.append((n + a, n + b, len(points) - 1))
            first = sum(len(p) for p in P)
            P.append(points @ turn.T)
            T.append(np.array(tris) + first)
            of += [k * WIRES[0] + w] * len(points)
            along += [0.0] * 3 + ([0.55] * 3 if level == 0 else []) + [1.0]
    P, T = np.concatenate(P), np.concatenate(T)
    if np.einsum('nk,nk->n', P[T[:, 0]], np.cross(P[T[:, 1]], P[T[:, 2]])).sum() < 0:
        T = T[:, ::-1]
    return P, T, np.array(of), np.array(along)
