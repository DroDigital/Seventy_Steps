"""
How Ghatanothoa's trunk lies (docs/creature_models/ghatanothoa.md: "In the first phase it lies coiled down the front; in the second it
rears to the full 20 m"). A shape is a line of points it is laid along, from its root over the middle eye to its mouth, with the way its
bare underside faces at each; it is read as the way each of its bones goes and faces (`SHAPES`), and those are what a clip keys and what
runs from one into another (the channel `trunk`: ghatanothoa.py's solver lays the bones along them). Metres, in the heap's own frame as it
was made; left +x, ahead +z.
"""

from __future__ import annotations

import numpy as np

import ghatanothoa_limbs as parts

SETS_OFF = 1.4  # how much longer it takes over the first and the last of a run of shapes, getting under way and coming to rest
N, STEP = parts.TRUNK_BONES, parts.TRUNK_LENGTH / parts.TRUNK_BONES
DOWN, IN = (0.0, -1.0, 0.0), None  # an underside's way: down, or in toward the heap


def about(bearing, out, up):
    """A point round the heap: degrees to its left of ahead, metres out and up."""
    return tuple(parts.polar(bearing, out, up))


# each: [(point, the way its underside faces)]
LINES = {
    # over the brow of its right eye, down its right flank and across the front under the eyes, its mouth turned out below the middle one
    'coil': [((0.0, 8.15, 3.30), DOWN), (about(-11, 5.05, 8.75), DOWN), (about(-34, 5.80, 8.95), DOWN), (about(-55, 6.00, 7.90), IN), (about(-65, 6.05, 6.20), IN),
             (about(-63, 6.35, 4.55), IN), (about(-51, 6.45, 3.45), IN), (about(-35, 6.40, 3.00), IN), (about(-20, 6.25, 2.95), IN), (about(-9, 6.20, 3.10), IN), (about(-2, 6.80, 3.35), DOWN)],
    # wound about its brow and round to its back, as it comes up out of the floor: clear of everything under it
    'wound': [((0.0, 8.15, 3.30), DOWN), (about(-12, 5.05, 8.85), DOWN), (about(-36, 5.45, 9.15), DOWN), (about(-64, 5.35, 9.10), IN), (about(-92, 5.25, 9.00), IN), (about(-120, 5.15, 8.90), IN),
              (about(-148, 5.10, 8.80), IN), (about(-176, 5.05, 8.70), IN), (about(-204, 5.05, 8.60), IN)],
    # its end lifted off the ground before it and thrust out ahead, to its right: between its place and anything it is swung aside to
    'thrust': [((0.0, 8.15, 3.30), DOWN), (about(-11, 5.05, 8.80), DOWN), (about(-34, 5.75, 9.05), DOWN), (about(-54, 6.60, 8.35), DOWN), (about(-64, 7.50, 7.00), IN), (about(-64, 8.70, 5.80), DOWN),
               (about(-58, 10.0, 5.40), (-0.2, -1.0, 0.2)), (about(-51, 11.1, 6.10), (-0.4, -0.8, 0.6)), (about(-48, 11.6, 7.50), (-0.7, -0.3, 0.7))],
    # swung out from before it to its right, over all that lies there: how it goes from its place up about its brow
    'aside': [((0.0, 8.15, 3.30), DOWN), (about(-12, 5.05, 8.90), DOWN), (about(-34, 5.70, 9.25), DOWN), (about(-54, 6.60, 9.70), DOWN), (about(-71, 7.90, 10.1), DOWN), (about(-86, 8.90, 10.8), (-0.4, -1.0, 0.0)),
              (about(-100, 9.00, 11.9), (-0.9, -0.7, 0.0)), (about(-113, 8.10, 12.8), (-1.0, -0.1, -0.2)), (about(-125, 6.70, 13.1), (-0.8, 0.5, -0.4))],
    # and back: come loose behind it, fallen outward to its right, brought round, and let down that flank with its end on the ground beside it
    'loosed': [((0.0, 8.15, 3.30), DOWN), (about(-12, 5.05, 8.85), DOWN), (about(-36, 5.50, 9.10), DOWN), (about(-62, 5.45, 9.05), IN), (about(-88, 5.50, 8.80), IN), (about(-110, 5.90, 8.20), IN),
               (about(-128, 7.00, 7.30), DOWN), (about(-139, 8.60, 6.30), DOWN), (about(-146, 10.4, 5.40), DOWN)],
    'peeled': [((0.0, 8.15, 3.30), DOWN), (about(-12, 5.05, 8.85), DOWN), (about(-36, 5.60, 9.10), DOWN), (about(-60, 5.80, 8.80), IN), (about(-80, 6.40, 7.80), IN), (about(-93, 7.70, 6.40), DOWN),
               (about(-100, 9.40, 5.00), DOWN), (about(-103, 11.2, 3.70), DOWN), (about(-104, 12.8, 2.60), DOWN)],
    'swept': [((0.0, 8.15, 3.30), DOWN), (about(-12, 5.05, 8.85), DOWN), (about(-36, 5.60, 9.08), DOWN), (about(-60, 5.85, 8.65), IN), (about(-77, 6.40, 7.40), IN), (about(-85, 7.30, 5.90), DOWN),
              (about(-84, 8.80, 4.70), DOWN), (about(-78, 10.3, 4.10), DOWN), (about(-69, 11.6, 3.90), DOWN)],
    'slipped': [((0.0, 8.15, 3.30), DOWN), (about(-12, 5.05, 8.85), DOWN), (about(-36, 5.60, 9.05), DOWN), (about(-60, 5.90, 8.45), IN), (about(-74, 6.25, 7.00), IN), (about(-78, 6.55, 5.30), IN),
                (about(-76, 6.80, 3.80), IN), (about(-69, 7.40, 2.85), DOWN), (about(-57, 8.20, 2.60), DOWN), (about(-45, 8.80, 2.60), DOWN)],
    # on its way up from there to its full height
    'lifted': [((0.0, 8.15, 3.30), DOWN), ((-0.95, 9.25, 4.85), (0.2, -0.8, 0.5)), ((-2.55, 11.1, 5.70), (0.5, -0.4, 0.8)), ((-3.95, 13.4, 5.30), (0.7, 0.0, 0.7)), ((-4.30, 15.8, 4.30), (0.8, 0.1, 0.6)),
               ((-3.60, 17.9, 3.60), (0.6, -0.5, 0.6)), ((-2.40, 19.2, 3.90), (0.2, -0.9, 0.4)), ((-1.30, 19.5, 5.10), (0.0, -1.0, 0.0)), ((-0.90, 18.9, 6.50), (0.0, -0.8, -0.6))],
    # peeled off the flank and swung out before it: between the coil and anything raised
    'out': [((0.0, 8.15, 3.30), DOWN), (about(-8, 5.3, 8.9), DOWN), (about(-26, 7.4, 9.3), DOWN), (about(-38, 9.6, 8.4), DOWN), (about(-42, 11.2, 6.4), DOWN), (about(-36, 11.6, 4.4), IN),
            (about(-26, 11.0, 3.2), IN), (about(-17, 10.4, 3.0), IN), (about(-10, 10.6, 3.4), IN)],
    # reared to its full twenty metres, its mouth hooked over toward you
    'rear': [((0.0, 8.15, 3.30), DOWN), ((0.15, 9.55, 5.05), (0, -0.7, 0.7)), ((0.75, 12.0, 5.95), (0, -0.2, 1.0)), ((0.95, 14.6, 5.10), (0, 0.2, 1.0)), ((0.45, 17.1, 4.20), (0, 0.2, 1.0)),
             ((-0.10, 18.95, 4.95), (0, -0.6, 0.8)), ((-0.35, 19.15, 6.70), (0, -1.0, -0.1)), ((-0.35, 17.9, 7.95), (0, -0.6, -0.8)), ((-0.25, 16.5, 8.45), (0, -0.3, -1.0))],
    # thrown up straight over it to sound, its mouth turned out at the top
    'roar': [((0.0, 8.15, 3.30), DOWN), ((0.05, 9.45, 5.10), (0, -0.7, 0.7)), ((0.20, 11.8, 6.10), (0, -0.2, 1.0)), ((0.25, 14.6, 6.35), (0, 0.0, 1.0)), ((0.10, 17.3, 6.75), (0, -0.1, 1.0)), ((0.0, 19.3, 7.90), (0, -0.5, 0.9)),
             ((0.0, 20.3, 9.60), (0, -0.8, 0.5)), ((0.0, 20.9, 11.6), (0, -1.0, 0.2))],
    # thrown over forward: how it goes between reared and anything low, and how it whips down as the heap falls
    'arch': [((0.0, 8.15, 3.30), DOWN), ((0.15, 9.80, 4.75), (0, -0.7, 0.7)), ((0.45, 12.0, 6.10), (0, -0.6, 0.8)), ((0.60, 13.5, 8.20), (0, -1, 0.1)), ((0.50, 13.3, 10.7), (0, -0.8, -0.6)),
             ((0.25, 11.6, 12.6), (0, -0.3, -1)), ((0.0, 9.3, 13.6), (0, 0, -1)), ((-0.20, 7.1, 14.0), (0, 0, -1))],
    # dead: slumped off its left brow and laid along the ground across the front of it
    'dead': [((0.0, 8.15, 3.30), DOWN), ((0.40, 9.10, 4.90), (-0.1, -0.8, 0.5)), ((1.35, 9.30, 6.60), (-0.2, -1, 0)), ((2.45, 8.00, 8.10), (-0.4, -0.7, -0.5)), ((3.10, 5.90, 9.10), (-0.5, -0.2, -0.9)),
             ((3.00, 3.70, 10.0), (-0.3, -0.4, -0.8)), ((1.90, 2.70, 11.2), DOWN), ((0.0, 2.60, 11.9), DOWN), ((-2.0, 2.60, 11.6), DOWN), ((-3.7, 2.60, 10.7), DOWN)],
    # fallen with its face while it recovers: over its left brow and down beside its eyes, its mouth at a man's reach before it
    'stoop': [((0.0, 8.15, 3.30), DOWN), ((0.45, 9.95, 4.65), (-0.2, -0.7, 0.7)), ((1.80, 11.75, 5.70), (-0.3, -1, 0.2)), ((4.10, 12.25, 6.60), (-0.6, -1, -0.1)), ((6.20, 10.90, 7.30), (-1, -0.3, -0.3)),
              ((7.05, 8.60, 7.85), (-1, 0.1, -0.3)), ((6.60, 6.40, 8.45), (-0.8, 0.5, -0.4)), ((5.30, 5.00, 9.20), (-0.4, 0.9, -0.3)), ((3.95, 4.70, 10.1), (-0.2, 1, -0.3))],
}


def _unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def laid(line):
    """(the way each bone goes, the way its underside faces, how long the line is): the bones laid along a smooth curve through its points."""
    from scipy.interpolate import CubicSpline
    pts = np.array([p for p, _ in line], float)
    under = np.array([(-p * [1, 0, 1]) / np.linalg.norm(p * [1, 0, 1]) if u is None else np.asarray(u, float) for p, (_, u) in zip(pts, line)])
    t = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1) ** 0.8)])
    fine = np.linspace(0.0, t[-1], 1201)
    curve, side = CubicSpline(t, pts)(fine), np.stack([np.interp(fine, t, _unit(under)[:, k]) for k in range(3)], 1)
    run = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(curve, axis=0), axis=1))])
    d, u, here, i = [], [], pts[0].copy(), 0
    for _ in range(N):  # (each bone reaches the curve again a bone's length on)
        while i < len(curve) - 1 and np.linalg.norm(curve[i] - here) < STEP:
            i += 1
        way = curve[i] - here if np.linalg.norm(curve[i] - here) >= STEP * 0.98 else curve[-1] - curve[-12]
        d.append(way / np.linalg.norm(way))
        u.append(side[i])
        here = here + STEP * d[-1]
    return np.array(d), np.array(u), float(run[-1])


def _shape(name):
    d, u, _ = laid(LINES[name])
    return np.concatenate([d, u], 1).ravel()


SHAPES = {name: _shape(name) for name in LINES}


def read(shape):
    """A shape's bones: the way each goes and the way its underside faces, square to it (N, 3) each."""
    m = np.asarray(shape, float).reshape(N, 6)
    d = _unit(m[:, :3])
    u = m[:, 3:] - d * (m[:, 3:] * d).sum(1, keepdims=True)
    return d, _unit(u)


def _turned(v, a, b):
    """Each of `v` turned by the shortest turn that brings its `a` onto its `b` (N, 3)."""
    w = np.cross(a, b)
    c = (a * b).sum(1, keepdims=True)
    return v * c + np.cross(w, v) + w * (w * v).sum(1, keepdims=True) / np.maximum(1.0 + c, 1e-3)


def run(*legs):
    """One movement through several shapes, every frame of it [(frame, shape)]. Each of `legs` (names or shapes, its first frame, its last) is gone
    from rest to rest, and the longer way the trunk has from one shape to the next, the longer it takes, so that its mouth neither stops at
    each nor flies between them; a leg begins with the shape the one before it ended in. Its underside is carried along with it, and turned
    by the way to where the last shape has it: only the first shape's and the last's are read."""
    from scipy.interpolate import CubicSpline
    ways, first, last = [], None, None
    for names, start, end in legs:
        shapes = [read(SHAPES[a] if isinstance(a, str) else a) for a in names]
        first, last = first or shapes[0], shapes[-1]
        lines = [np.cumsum(STEP * d, 0) for d, _ in shapes]
        far = np.array([np.linalg.norm(b - a, axis=1).mean() for a, b in zip(lines, lines[1:])])
        far[[0, -1]] *= SETS_OFF
        path = CubicSpline(start + (end - start) * np.concatenate([[0.0], np.cumsum(far)]) / far.sum(), np.array([d for d, _ in shapes]), bc_type='clamped')
        ways += [(f, _unit(path(f))) for f in range(start, end + 1)]
    under, gone = [first[1]], [0.0]
    for (_, a), (_, b) in zip(ways, ways[1:]):
        under.append(_unit(_turned(under[-1], a, b)))
        gone.append(gone[-1] + float(np.linalg.norm(np.cumsum(STEP * (b - a), 0), axis=1).mean()))
    d, u, want = ways[-1][1], under[-1], last[1]
    twist = np.unwrap(np.arctan2((np.cross(u, want) * d).sum(1), (u * want).sum(1)))
    twist -= 2 * np.pi * np.round(twist.mean() / (2 * np.pi))
    out = []
    for (f, d), u, k in zip(ways, under, np.array(gone) / gone[-1]):
        turn = (k * twist)[:, None]
        out.append((f, np.concatenate([d, u * np.cos(turn) + np.cross(d, u) * np.sin(turn)], 1).ravel()))
    return out


def mixed(*pairs):
    """Shapes run together: (name or shape, share)..."""
    return sum(np.asarray(SHAPES[s] if isinstance(s, str) else s, float) * k for s, k in pairs)
