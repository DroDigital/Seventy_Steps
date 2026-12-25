"""
The Whisperer in Akeley's Chair: the side table and what stands on it, made by hand (the sheet: docs/creature_models/whisperer.md,
decided 3; "Invented, fitting" 3: the table at the chair's side is the game's, the tale's "great centre-table" brought near it). On a
small square table at the chair's right, toward the wall: one of the tale's foot-high metal cylinders ("about a foot high", three
sockets "set in an isosceles triangle over the front convex surface"), and the three instruments "with attached cords and plugs": "that
tall one with the two glass lenses in front" (the lens machine: it turns on its own bone, `lens`, for the scan), "the box with the
vacuum tubes and sounding-board" (the speech machine: its sounding-board is where the cylinders' words leave, `speech`), and "the one
with the metal disc on top" (its disc turns on `discTop`); and a cord from each instrument to a socket of the cylinder. None of it is
struck (no capsule) and all of it stays at the fall (`model.keeps`). Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

AT = np.array([-0.82, 0.0, -0.06])  # the table's middle on the floor: at the chair's right, its arm's outside 0.49 m from the middle
TOP = 0.66  # the table's top
HALF, THICK, LEG = 0.22, 0.03, 0.018  # its top's half across, its thickness, a leg's half across
ON = TOP + THICK  # what stands on it stands here
CYL = (AT + [0.06, ON, -0.11], 0.055, 0.3)  # the cylinder: its foot's middle, its radius, its height ("about a foot high")
LENS_AT = AT + [-0.1, ON, 0.1]  # the lens machine's foot (its turning axis)
LENS_BOX = (0.06, 0.15, 0.05)  # its half sizes: tall
LENSES = ((0.0, 0.2), (0.0, 0.1))  # the two lenses' places on its front (x, height over its foot)
SPEECH_AT = AT + [0.11, ON, 0.1]  # the speech machine's foot
SPEECH_BOX = (0.08, 0.05, 0.06)
BOARD = (0.075, 0.06, 0.006)  # its sounding-board's half sizes, on its front
DISC_AT = AT + [-0.12, ON, -0.12]  # the disc machine's foot
DISC_BOX = (0.05, 0.04, 0.05)
DISC_R = 0.065
CORD_R = 0.005


def _box(c, h, bone):
    """A box about centre `c`, half sizes `h`: eight points, twelve triangles wound outward."""
    c, h = np.asarray(c, float), np.asarray(h, float)
    p = np.array([[sx, sy, sz] for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)], float) * h + c
    q = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]  # -x, +x, -y, +y, -z, +z
    t = [tri for a, b, cc, d in q for tri in ((a, b, cc), (a, cc, d))]
    return _piece(p, _outward(p, t, c), bone)


def _cyl(base, axis, r, length, sides, bone, caps=True):
    """A prism of `sides` about `axis` from `base`, `length` long: wound outward; capped at both ends."""
    base, axis = np.asarray(base, float), np.asarray(axis, float) / np.linalg.norm(axis)
    u = np.cross(axis, [0.0, 0.0, 1.0] if abs(axis[2]) < 0.9 else [1.0, 0.0, 0.0])
    u /= np.linalg.norm(u)
    v = np.cross(axis, u)
    a = np.linspace(0, 2 * np.pi, sides, endpoint=False)
    ring = r * (np.cos(a)[:, None] * u + np.sin(a)[:, None] * v)
    p = np.concatenate([base + ring, base + axis * length + ring])
    t = []
    for i in range(sides):
        j = (i + 1) % sides
        t += [(i, j, sides + j), (i, sides + j, sides + i)]
    if caps:
        p = np.concatenate([p, [base, base + axis * length]])
        lo, hi = 2 * sides, 2 * sides + 1
        t += [(lo, (i + 1) % sides, i) for i in range(sides)] + [(hi, sides + i, sides + (i + 1) % sides) for i in range(sides)]
    centre = base + axis * length / 2
    return _piece(p, _outward(p, t, centre), bone)


def _cord(points, r, bone):
    """A cord along a line of points: a thin four-sided tube, open (it is too thin to see into)."""
    pts = np.asarray(points, float)
    out_p, out_t = [], []
    for k, c in enumerate(pts):
        d = pts[min(k + 1, len(pts) - 1)] - pts[max(k - 1, 0)]
        d /= np.linalg.norm(d)
        u = np.cross(d, [0.0, 1.0, 0.0])
        u = u / np.linalg.norm(u) if np.linalg.norm(u) > 1e-6 else np.array([1.0, 0.0, 0.0])
        v = np.cross(d, u)
        out_p += [c + r * u, c + r * v, c - r * u, c - r * v]
    for k in range(len(pts) - 1):
        for i in range(4):
            j = (i + 1) % 4
            a, b, c2, d = 4 * k + i, 4 * k + j, 4 * (k + 1) + j, 4 * (k + 1) + i
            out_t += [(a, b, c2), (a, c2, d)]
    p = np.array(out_p)
    t = np.array(out_t)
    axis = np.repeat(pts, 4, axis=0)  # (outward from the cord's own line)
    n = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    flip = (n * (p[t].mean(1) - axis[t].mean(1))).sum(1) < 0
    t[flip] = t[flip][:, [0, 2, 1]]
    return _piece(p, t, bone)


def _outward(p, t, centre):
    t = np.array(t)
    n = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    flip = (n * (p[t].mean(1) - centre)).sum(1) < 0
    t[flip] = t[flip][:, [0, 2, 1]]
    return t


def _piece(p, t, bone):
    return {'points': np.asarray(p, float), 'tris': np.asarray(t, int), 'bones': [bone] * len(p)}


def _sag(a, b, drop, n=6):
    """A cord's line from a to b, hanging `drop` below the straight line at its middle."""
    s = np.linspace(0, 1, n)[:, None]
    return np.asarray(a) * (1 - s) + np.asarray(b) * s - np.array([0.0, drop, 0.0]) * (4 * s * (1 - s))


def sockets():
    """The cylinder's three sockets, in an isosceles triangle on its front (toward the chair: +x and forward)."""
    foot, r, h = CYL
    face = np.array([0.6, 0.0, 0.8])
    side = np.cross([0.0, 1.0, 0.0], face)
    return [foot + face * r + [0.0, y, 0.0] + side * s for y, s in ((0.21, 0.0), (0.12, 0.028), (0.12, -0.028))]


def pieces():
    """Every piece, each on its bone: the table, the cylinder, the three instruments, the cords."""
    out = [_box(AT + [0.0, TOP + THICK / 2, 0.0], (HALF, THICK / 2, HALF), 'table')]
    for sx in (-1, 1):
        for sz in (-1, 1):
            out.append(_box(AT + [sx * (HALF - 0.03), TOP / 2, sz * (HALF - 0.03)], (LEG, TOP / 2, LEG), 'table'))
    foot, r, h = CYL
    out.append(_cyl(foot, (0, 1, 0), r, h, 10, 'table'))
    out.append(_cyl(foot + [0.0, h, 0.0], (0, 1, 0), r * 1.08, 0.02, 10, 'table'))  # its lid
    for s in sockets():
        out.append(_cyl(s - np.array([0.6, 0.0, 0.8]) * 0.004, (0.6, 0.0, 0.8), 0.011, 0.012, 6, 'table'))
    out.append(_box(LENS_AT + [0.0, LENS_BOX[1], 0.0], LENS_BOX, 'lens'))  # the tall one, turning on its own foot
    for lx, ly in LENSES:
        out.append(_cyl(LENS_AT + [lx, ly, LENS_BOX[2]], (0, 0, 1), 0.03, 0.035, 8, 'lens'))  # its two glass lenses in front
    out.append(_box(SPEECH_AT + [0.0, SPEECH_BOX[1], 0.0], SPEECH_BOX, 'table'))  # the box with the vacuum tubes
    for k in range(3):
        out.append(_cyl(SPEECH_AT + [-0.045 + 0.045 * k, 2 * SPEECH_BOX[1], -0.02], (0, 1, 0), 0.013, 0.05, 6, 'table'))
    out.append(_box(SPEECH_AT + [0.0, SPEECH_BOX[1] + 0.005, SPEECH_BOX[2] + BOARD[2]], BOARD, 'table'))  # and its sounding-board
    out.append(_box(DISC_AT + [0.0, DISC_BOX[1], 0.0], DISC_BOX, 'table'))  # the one with the metal disc on top
    out.append(_cyl(DISC_AT + [0.0, 2 * DISC_BOX[1], 0.0], (0, 1, 0), 0.008, 0.012, 6, 'discTop'))  # (its spindle)
    out.append(_cyl(DISC_AT + [0.0, 2 * DISC_BOX[1] + 0.012, 0.0], (0, 1, 0), DISC_R, 0.006, 14, 'discTop'))
    for line in cords():
        out.append(_cord(line, CORD_R, 'table'))
    return out


def cords():
    """The three cords' lines: from each socket of the cylinder to an instrument."""
    ends = [LENS_AT + [0.05, 0.04, -0.04], SPEECH_AT + [-0.07, 0.03, -0.05], DISC_AT + [0.04, 0.03, 0.04]]
    return [_sag(s + np.array([0.6, 0.0, 0.8]) * 0.012, e, 0.0, 5) for s, e in zip(sockets(), ends)]


TRIS = None  # (set below: the pieces' triangles, which build.py takes out of the first level's budget)
TRIS = sum(len(p['tris']) for p in pieces())
LENS = (LENS_AT + [LENSES[0][0], (LENSES[0][1] + LENSES[1][1]) / 2, LENS_BOX[2] + 0.035])  # between the two lenses' faces
SPEECH = SPEECH_AT + [0.0, SPEECH_BOX[1] + 0.005, SPEECH_BOX[2] + 2 * BOARD[2]]  # the sounding-board's face
