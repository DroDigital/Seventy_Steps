"""
The Elder Thing's crisp geometric molecular-disturbance emitter prop (`extras()`):
"intricate devices employing unknown principles of energy", "curious weapons of molecular disturbance" (ch. VII;
docs/creature_models/elder_thing.md, decided 2026-12-16, Phase 13a).
A small, dark-metallic five-sided pentagonal prism with five tapered emitter prongs and a recessed five-sided focusing ring, carried
against the front ridge at rest and raised by the two foremost crinoid arms for `elder_disturb` (`pentastar` bolt).
"""

from __future__ import annotations

from math import cos, sin, tau

import numpy as np

TRIS = 150  # kept compact so all 3 LODs keep razor-sharp geometric edges within budget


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


def pieces():
    """The five-sided dark-metallic molecular-disturbance emitter carried on the lower front ridge (`y=1.10, z=0.45..0.72`)."""
    y0 = 1.10
    out = [
        # Main pentagonal body housing (20 tris)
        _pent_prism(0.45, 0.59, 0.050, 0.066, y0, 'emitter'),
        # Recessed five-sided focusing collar ring (20 tris)
        _pent_prism(0.59, 0.64, 0.070, 0.052, y0, 'emitterRing'),
        # Central crystalline five-sided focusing core tip (20 tris)
        _pent_prism(0.64, 0.71, 0.026, 0.006, y0, 'emitterTip'),
    ]
    # Five geometric prongs projecting forward around the focusing ring (5 * 6 = 30 tris -> total 90 tris <= 150)
    for k in range(5):
        out.append(_prong(tau * k / 5.0, y0, 0.58, 0.72, 0.060, 0.040, 'emitterRing'))
    return out
