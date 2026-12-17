"""
The Yithian's archaic camera-like electrical weapon (`extras()`, "camera-like weapons which produced tremendous electrical effects",
"The Shadow out of Time"; docs/creature_models/yithian.md, Phase 14a).
Crisp geometric dark-brass and iron optical box with corrugated focus bellows, ribbed brass lens barrel, focusing aperture (`muzzle`
anchor), and rear shutter handle, carried clasped cleanly between `clawR`'s giant open pincers (`weapon` bone).
"""

from __future__ import annotations

from math import cos, sin, tau

import numpy as np

TRIS = 110


def _box(center, half_size, bone):
    cx, cy, cz = center
    hx, hy, hz = half_size
    pts = [
        [cx - hx, cy - hy, cz - hz], [cx + hx, cy - hy, cz - hz],
        [cx + hx, cy + hy, cz - hz], [cx - hx, cy + hy, cz - hz],
        [cx - hx, cy - hy, cz + hz], [cx + hx, cy - hy, cz + hz],
        [cx + hx, cy + hy, cz + hz], [cx - hx, cy + hy, cz + hz],
    ]
    tris = [
        (0, 2, 1), (0, 3, 2), (4, 5, 6), (4, 6, 7),
        (0, 1, 5), (0, 5, 4), (2, 3, 7), (2, 7, 6),
        (0, 4, 7), (0, 7, 3), (1, 2, 6), (1, 6, 5),
    ]
    return {'points': np.array(pts, float), 'tris': np.array(tris, np.int32), 'bones': [bone] * 8, 'blend': [[] for _ in range(8)]}


def _barrel(cx, cy, z0, z1, r0, r1, bone, sides=10):
    pts = [[cx, cy, z0], [cx, cy, z1]]
    for z, r in ((z0, r0), (z1, r1)):
        for k in range(sides):
            a = tau * k / sides
            pts.append([cx + r * sin(a), cy + r * cos(a), z])
    tris = []
    for k in range(sides):
        kn = (k + 1) % sides
        a, b = 2 + k, 2 + kn
        c, d = 2 + sides + k, 2 + sides + kn
        tris.extend([(0, a, b), (1, d, c), (a, c, d), (a, d, b)])
    P = np.array(pts, float)
    T = np.array(tris, np.int32)
    v0, v1, v2 = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]
    if float(np.sum(np.einsum('ij,ij->i', v0, np.cross(v1, v2))) / 6.0) < 0.0:
        T = T[:, [0, 2, 1]]
    return {'points': P, 'tris': T, 'bones': [bone] * len(P), 'blend': [[] for _ in range(len(P))]}


def pieces(J):
    """Camera-like electrical lens-box gripped cleanly in `clawR` ahead of `wristR` (`-0.66, 2.28, +0.62..+0.92`)."""
    cx, cy, cz = -0.66, 2.28, 0.72
    return [
        # Main dark iron/ebony camera box body (12 tris, slim hy=0.044 for >=5 cm pincer clearance)
        _box((cx, cy, cz), (0.046, 0.044, 0.072), 'weapon'),
        # Corrugated brass bellows neck (16 tris)
        _barrel(cx, cy, cz + 0.072, cz + 0.132, 0.034, 0.042, 'weapon', sides=8),
        # Flared brass electrical lens hood & aperture collar (16 tris)
        _barrel(cx, cy, cz + 0.132, cz + 0.185, 0.044, 0.032, 'weapon', sides=8),
        # Focusing side dial knob (12 tris)
        _box((cx - 0.054, cy + 0.012, cz + 0.02), (0.011, 0.015, 0.016), 'weapon'),
        # Rear copper coil sight handle (12 tris)
        _box((cx, cy + 0.022, cz - 0.084), (0.020, 0.018, 0.014), 'weapon'),
    ]
