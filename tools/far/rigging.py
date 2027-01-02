"""What a ship is fitted with (forms/sculpts.py, forms/recuts.py): a mast, a yard, its oars. A ship's bows are toward +z, its waterline at y = 0."""

from __future__ import annotations

import numpy as np

from mesh import Mesh, join
from stone import box


def spar(a, b, r0, r1, sides=6, **look) -> Mesh:
    """A mast, a yard, an oar: from a to b, r0 thick and then r1."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    ln = np.linalg.norm(d)
    d = d / ln
    u = np.cross(d, (0, 0, 1) if abs(d[2]) < 0.9 else (1, 0, 0))
    u /= np.linalg.norm(u)
    v = np.cross(d, u)
    n = max(1, int(ln / 6))
    pos, nrm, tri = [], [], []
    for k in range(n + 1):
        t = k / n
        for j in range(sides):
            w = 2 * np.pi * j / sides
            o = np.cos(w) * u + np.sin(w) * v
            pos.append(a + d * ln * t + o * (r0 + (r1 - r0) * t))
            nrm.append(o)
    for k in range(n):
        for j in range(sides):
            p, q = k * sides + j, k * sides + (j + 1) % sides
            tri += [(p, q, q + sides), (p, q + sides, p + sides)]
    m = Mesh.of(pos, tri, nrm, **look)
    f = np.cross(m.pos[m.tri[0, 1]] - m.pos[m.tri[0, 0]], m.pos[m.tri[0, 2]] - m.pos[m.tri[0, 0]])
    if np.dot(f, m.nrm[m.tri[0, 0]]) < 0:
        m.tri = m.tri[:, ::-1].copy()
    return m


def oars(h, zs, tiers, long, first=1, **look):
    """Oars for a hull `h` (its `at(z)` tells the half-breadth there, the height of the rail and of the keel), a column of them, one to a tier, to a joint: the meshes, and the joints they swing on."""
    parts, joints = [], []
    for s, side in ((1, 'l'), (-1, 'r')):  # seen from the front +x is its left
        for k, z in enumerate(zs):
            b, top, _ = h.at(z)
            y0 = tiers[0]
            joints.append((f'oar{side}{k}', 'root', (s * b * 0.9, y0 + 0.4 * (len(tiers) - 1), z)))
            for q, y in enumerate(tiers):
                reach = long[q]
                a, e = np.array([s * b * 0.86, y, z + q * 0.5]), np.array([s * (b + reach), -0.9, z + q * 0.5])
                blade = a + (e - a) * 0.86
                m = join([spar(a, e, 0.16, 0.12, 4, **look), box(0.12, np.linalg.norm(e - blade), 0.7, **look).moved(blade, roll=s * (np.pi / 2 + np.arctan2(a[1] - e[1], abs(e[0] - a[0]))) * -1)])
                m.bone = np.tile([first + len(joints) - 1, 0, 255, 0], (len(m.pos), 1))
                parts.append(m)
    return parts, joints
