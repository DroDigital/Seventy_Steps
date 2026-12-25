"""
The Haunter's wings and its eye, made by hand on the finished mass (haunter_of_the_dark.extras; its sheet,
docs/creature_models/haunter_of_the_dark.md). The tale gives "black wings" and "a vibration as of flapping wings"; their shape is the
painted frames' (a bat's membranes on long finger-bones, invented, fitting): each wing an arm of two bones out of the mass's upper back,
four fingers of two bones each from the wrist, a small hooked thumb at the wrist, and the web, two-sided, stretched between the fingers
and back from the last of them along the arm to the mass's flank, its trailing edge scalloped and ragged between the fingers' tips (the
shader smokes its edge away: shaders/skin.ts, data/creatureFx.ts SMOKE_EDGE). Every point rides one bone. The eye is "the three-lobed
burning eye": three lobes like a clover leaf, each a part of its own on its own bone (they open one after another), set in a hollow of
the mass's front. Its left is +x; it faces +z; metres. Pure numpy.
"""

from __future__ import annotations

import numpy as np

# the left wing at rest: the shoulder in the mass, the elbow, the wrist, and each finger's knuckle and tip (half spread, raised and swept
# back: some 7.7 m across the tips)
SHOULDER, ELBOW, WRIST = (0.62, 2.15, -0.38), (1.5, 2.65, -0.62), (2.35, 2.85, -0.45)
FINGERS = [  # (knuckle, tip): the leading finger out and up, the others spreading back and down
    ((3.15, 3.35, -0.35), (3.85, 3.64, -0.55)),
    ((3.3, 2.95, -0.72), (4.2, 2.65, -1.1)),
    ((2.95, 2.3, -1.0), (3.5, 1.6, -1.45)),
    ((2.4, 2.05, -1.0), (2.45, 1.3, -1.4)),
]
FLANK = (0.75, 1.35, -0.5)  # where the web's trailing edge meets the mass's side
THUMB = (0.03, 0.09, 0.1)  # the hooked thumb, from the wrist
EYE = np.array([0.0, 2.2, 0.76])  # the eye's middle, in the hollow of the mass's front
LOBES = {'eyeA': (0.0, 0.15, 0.0), 'eyeB': (0.15, -0.088, 0.0), 'eyeC': (-0.15, -0.088, 0.0)}  # a clover leaf: one above, two below
LOBE_R = (0.135, 0.145, 0.07)
SOCKET = ((0.0, 2.2, 0.9), (0.4, 0.4, 0.24))  # the hollow it lies in (cut from the mass)


def mx(p):
    return np.array([-p[0], p[1], p[2]], float)


def side(s):
    return (lambda p: np.asarray(p, float)) if s == 'L' else mx


def finger_bones(s):
    return [(f'wing{s}{3 + k}a', f'wing{s}{3 + k}b') for k in range(len(FINGERS))]


def _outward(pts, tris):
    centre = pts.mean(0)
    out = []
    for a, b, c in tris:
        nrm = np.cross(pts[b] - pts[a], pts[c] - pts[a])
        out.append((a, b, c) if nrm @ (pts[[a, b, c]].mean(0) - centre) >= 0 else (a, c, b))
    return np.array(out)


def _tube(a, b, ra, rb, bone, sides=5):
    """A closed tube from a to b on one bone."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = (b - a) / np.linalg.norm(b - a)
    e = np.cross(d, [0.0, 1.0, 0.0] if abs(d[1]) < 0.9 else [1.0, 0.0, 0.0])
    e /= np.linalg.norm(e)
    f = np.cross(d, e)
    ring = [np.cos(t) * e + np.sin(t) * f for t in np.linspace(0, 2 * np.pi, sides, endpoint=False)]
    pts = np.array([a + r * ra for r in ring] + [b + r * rb for r in ring] + [a - d * ra * 0.5, b + d * rb * 0.5])
    tris = []
    for i in range(sides):
        j = (i + 1) % sides
        tris += [(i, j, sides + j), (i, sides + j, sides + i), (2 * sides, j, i), (2 * sides + 1, sides + i, sides + j)]
    return {'points': pts, 'tris': _outward(pts, tris), 'bones': [bone] * len(pts)}


def _along(line, bones, n):
    """n points at even steps along a polyline (from its first point, not counting it), each riding the bone of the leg it lies on."""
    line = [np.asarray(p, float) for p in line]
    run = np.concatenate([[0.0], np.cumsum([np.linalg.norm(q - p) for p, q in zip(line, line[1:])])])
    out, owners = [], []
    for i in range(1, n + 1):
        d = run[-1] * i / n
        j = min(int(np.searchsorted(run, d, side='right')) - 1, len(line) - 2)
        out.append(line[j] + (line[j + 1] - line[j]) * (d - run[j]) / (run[j + 1] - run[j]))
        owners.append(bones[j])
    return out, owners


def _web(s):
    """The web of one wing: strips between each finger and the next, and between the last finger and the inner panel (from the wrist
    along the arm to the shoulder and down to the flank); the trailing edge scalloped toward the wrist between the tips, raggedly;
    two-sided, each side on points of its own."""
    f = side(s)
    wrist = f(WRIST)
    n = 7
    spokes = [_along([wrist, f(k), f(t)], [a, b], n) for (k, t), (a, b) in zip(FINGERS, finger_bones(s))]
    spokes.append(_along([wrist, f(ELBOW), f(SHOULDER) + [0.0, 0.03, -0.02], f(FLANK)], [f'wing{s}2', f'wing{s}1', 'mass'], n))
    pts, names, tris = [wrist], [f'wing{s}2'], []
    rng = np.random.default_rng(7 if s == 'L' else 11)

    def add(p, b):
        pts.append(np.asarray(p, float))
        names.append(b)
        return len(pts) - 1

    rows = [[0] + [add(p, b) for p, b in zip(line, owners)] for line, owners in spokes]
    for ia, ib in zip(rows, rows[1:]):
        tris.append((ia[0], ia[1], ib[1]))
        for i in range(1, n - 1):
            tris += [(ia[i], ia[i + 1], ib[i]), (ia[i + 1], ib[i + 1], ib[i])]
        ta, tb = pts[ia[n]], pts[ib[n]]  # the trailing edge between two tips: drawn in toward the wrist, raggedly, short of the row before
        step = min(np.linalg.norm(ta - pts[ia[n - 1]]), np.linalg.norm(tb - pts[ib[n - 1]]))
        notch = []
        for t in (0.3, 0.68):
            q = ta + (tb - ta) * t
            q = q + (wrist - q) / np.linalg.norm(wrist - q) * step * (0.45 + 0.25 * rng.random()) + rng.normal(0.0, 0.012, 3)
            notch.append(add(q, names[ia[n]] if t < 0.5 else names[ib[n]]))
        a0, b0 = ia[n - 1], ib[n - 1]
        tris += [(a0, ia[n], notch[0]), (a0, notch[0], notch[1]), (a0, notch[1], b0), (notch[1], ib[n], b0)]
    pts = np.array(pts)
    tris = np.array(tris)
    up = np.cross(pts[tris[:, 1]] - pts[tris[:, 0]], pts[tris[:, 2]] - pts[tris[:, 0]]).sum(0)
    up /= np.linalg.norm(up)
    a, b = pts + up * 0.003, pts - up * 0.003
    return {'points': np.concatenate([a, b]), 'tris': np.concatenate([tris, tris[:, ::-1] + len(pts)]), 'bones': names + names}


def _bones(s):
    f = side(s)
    sh, el, wr = f(SHOULDER), f(ELBOW), f(WRIST)
    out = [_tube(sh + (el - sh) * 0.3, el, 0.07, 0.055, f'wing{s}1'), _tube(el, wr, 0.055, 0.04, f'wing{s}2')]
    for (k, t), (a, b) in zip(FINGERS, finger_bones(s)):
        out.append(_tube(wr, f(k), 0.032, 0.022, a, sides=4))
        out.append(_tube(f(k), f(t), 0.022, 0.007, b, sides=4))
    out.append(_tube(wr, wr + f(THUMB), 0.026, 0.004, f'wing{s}2', sides=4))  # the hooked thumb
    return out


def _lobe(bone, at):
    """One lobe of the eye: a flattened ball facing out of the hollow."""
    lat, lon = 6, 10
    pts = [at + [0.0, LOBE_R[1], 0.0]]
    for i in range(1, lat):
        th = np.pi * i / lat
        for j in range(lon):
            ph = 2 * np.pi * j / lon
            pts.append(at + np.array([np.sin(th) * np.cos(ph), np.cos(th), np.sin(th) * np.sin(ph)]) * LOBE_R)
    pts.append(at - [0.0, LOBE_R[1], 0.0])
    pts = np.array(pts)
    tris = []
    for j in range(lon):
        tris.append((0, 1 + j, 1 + (j + 1) % lon))
    for i in range(lat - 2):
        for j in range(lon):
            a, b = 1 + i * lon + j, 1 + i * lon + (j + 1) % lon
            tris += [(a, a + lon, b), (b, a + lon, b + lon)]
    last = len(pts) - 1
    for j in range(lon):
        tris.append((last, 1 + (lat - 2) * lon + (j + 1) % lon, 1 + (lat - 2) * lon + j))
    return {'points': pts, 'tris': _outward(pts, tris), 'bones': [bone] * len(pts)}


def lobe_at(bone):
    return EYE + np.asarray(LOBES[bone], float)


def meshes():
    return [m for s in 'LR' for m in (_web(s), *_bones(s))] + [_lobe(b, lobe_at(b)) for b in LOBES]


def _normal():
    """The face of the left wing's web at rest (the fingers' spread): what its folding turns about. A turn about it closes the fingers
    down and back toward the body; the right wing's is its mirror, so one angle folds both alike."""
    w = np.asarray(WRIST, float)
    n = np.cross(np.asarray(FINGERS[0][1]) - w, np.asarray(FINGERS[-1][1]) - w)
    return n / np.linalg.norm(n)


NORMAL = {'L': _normal(), 'R': _normal() * [1.0, -1.0, -1.0]}
