"""
Cthulhu's wings (docs/creature_models/cthulhu.md; the tale's idol has "long, narrow wings behind"): made after a picture of one alone, opened
flat (the sheet, "Pictures": build/cthulhu/wing.png), which is also what they are painted from (cthulhu_paint.py). The web is the picture's
own outline, its torn edge and its great holes with it, drawn in few triangles and given two sides; the arm, the hooked claw at the wrist
and the four long jointed fingers are tubes laid along its bones. As made a wing stands open to his left, flat and swept back a little;
the right is its mirror. Places on it are the picture's pixels, right and down; `placed` puts them on him. Left +x, ahead +z; metres.
"""

from __future__ import annotations

import os
from functools import lru_cache

import numpy as np

import cthulhu_source as source
import one_skin

HERE = os.path.dirname(os.path.abspath(__file__))
PICTURE = os.path.join(os.path.dirname(HERE), 'build', source.ID, 'wing.png')
PIXEL = 0.0150  # metres to one of the picture's pixels: some 29 m from shoulder to tip
ROOT_AT, ROOT = (70.0, 590.0), (0.055, 0.835, -0.125)  # the picture's shoulder, and where it is in his back (the download's size)
SWEPT = 20.0  # degrees it is swept back as made

ARM = [(70.0, 590.0), (470.0, 480.0), (690.0, 180.0)]  # shoulder, elbow, wrist
CLAW = [(690.0, 130.0), (722.0, 72.0), (780.0, 50.0), (835.0, 88.0)]
FINGERS = [  # each from the wrist over its joints to its hooked end
    [(720.0, 160.0), (1200.0, 180.0), (1570.0, 275.0), (1965.0, 708.0)],
    [(740.0, 180.0), (1145.0, 340.0), (1630.0, 735.0), (1995.0, 1274.0)],
    [(722.0, 195.0), (935.0, 385.0), (1190.0, 755.0), (1327.0, 1266.0)],
    [(702.0, 200.0), (790.0, 375.0), (893.0, 730.0), (906.0, 1172.0)],
]
BENDS = [  # the picture's line of each finger, where it is not straight from joint to joint
    [(1790.0, 395.0), (1900.0, 520.0)], [(1400.0, 525.0), (1765.0, 845.0), (1900.0, 965.0), (1985.0, 1120.0)], [(1090.0, 580.0), (1290.0, 950.0), (1345.0, 1130.0)], [(850.0, 535.0), (908.0, 930.0)],
]
THICK = 1.35  # a finger is made this much thicker than it is drawn
HOLE = 1500  # pixels: the least hole that is cut
COARSE = 9.0  # pixels the drawn outline may leave the true one by
APART = 0.055  # metres from the web's middle to each of its sides

BONES = ('A', 'B', 'H', 'K', *(f'{i}{k}' for i in range(1, 5) for k in 'abc'))  # the arm, the forearm, the hand, the claw, each finger's three


def names(s):
    return [f'wing{s}{b}' for b in BONES]


def placed(q, s='L', off=0.0):
    """Points of the picture where he has them, `off` metres to its near side."""
    q = np.asarray(q, float)
    a = np.radians(SWEPT)
    d = (q - ROOT_AT) * PIXEL
    out = source.grown(ROOT) + np.stack([d[..., 0] * np.cos(a) + off * np.sin(a), -d[..., 1], off * np.cos(a) - d[..., 0] * np.sin(a)], -1)
    return out if s == 'L' else out * [-1.0, 1.0, 1.0]


def joints(s='L'):
    """{bone: (its joint, its end)} as made."""
    at = lambda q: placed(q, s)  # noqa: E731
    out = {'A': (ARM[0], ARM[1]), 'B': (ARM[1], ARM[2]), 'H': (ARM[2], (735.0, 170.0)), 'K': (CLAW[0], CLAW[2])}
    for i, f in enumerate(FINGERS):
        for k in range(3):
            out[f'{i + 1}{"abc"[k]}'] = (f[k], f[k + 1])
    return {f'wing{s}{b}': (at(a), at(e)) for b, (a, e) in out.items()}


# --- the web's outline out of the picture ---

def _mask():
    """Which of the picture's pixels are wing."""
    from PIL import Image
    from scipy import ndimage as ni
    im = np.asarray(Image.open(PICTURE).convert('RGB')).astype(float)
    H, W, _ = im.shape
    yy, xx = np.mgrid[0:H, 0:W]
    u, v = xx / W * 2 - 1, yy / H * 2 - 1
    A = np.stack([np.ones_like(u), u, v, u * u, u * v, v * v, u ** 3, u * u * v, u * v * v, v ** 3], -1)
    bare = (yy < 30) | (yy > H - 60) | (xx < 30) | (xx > W - 25)
    for _ in range(4):  # its backdrop, a grey that is not quite even, told from the margins and then from all that is not wing
        back = np.stack([A @ np.linalg.lstsq(A[bare][::7], im[..., k][bare][::7], rcond=None)[0] for k in range(3)], -1)
        off = np.linalg.norm(im - back, axis=-1)
        bare = ~ni.binary_dilation(ni.gaussian_filter(off, 1.5) > 14, iterations=8)
    m = ni.binary_closing(ni.gaussian_filter(off, 0.8) > 17, iterations=2)
    label, _ = ni.label(m)
    size = np.bincount(label.ravel())
    size[0] = 0
    return label == size.argmax()


def _web():
    """The web's points on the picture and its triangles: its outline and holes made coarse, its fingers' lines kept as edges."""
    from mathutils.geometry import delaunay_2d_cdt
    from mathutils import Vector
    from scipy import ndimage as ni
    m = _mask()
    H, W = m.shape
    yy, xx = np.mgrid[0:H, 0:W]
    line = np.interp(xx, [ARM[0][0], ARM[1][0], 640.0, ARM[2][0]], [ARM[0][1] + 20, ARM[1][1], 260.0, ARM[2][1]])
    m &= ~((xx < ARM[2][0]) & (yy < line)) & (xx > 180) & ~((xx < 760) & (yy < 175))  # (the arm and the claw are tubes)
    m = ni.binary_opening(m, iterations=2)
    label, n = ni.label(~m)
    size = np.bincount(label.ravel())
    m |= np.isin(label, np.flatnonzero(size < HOLE))
    label, _ = ni.label(m)
    size = np.bincount(label.ravel())
    size[0] = 0
    m = label == size.argmax()
    pts, edges = [], []
    for loop in _outlines(m):
        k = _coarse(loop, COARSE)
        if len(k) < 3:
            continue
        at = len(pts)
        pts += list(k)
        edges += [(at + i, at + (i + 1) % len(k)) for i in range(len(k))]
    inside = lambda q: m[np.clip(np.round(q[1]).astype(int), 0, H - 1), np.clip(np.round(q[0]).astype(int), 0, W - 1)]  # noqa: E731
    deep = ni.distance_transform_edt(m)
    for i in range(4):
        run = [q for q in _along(i, 14) if inside(q) and deep[int(q[1]), int(q[0])] > 14]
        pts += run
    rows = [_along(i, 9) for i in range(4)] + [np.stack([np.interp(np.linspace(0, 1, 9), [0, 0.5, 1], [c[k] for c in ((690, 230), (470, 520), (200, 640))]) for k in (0, 1)], 1)]
    for a, b in zip(rows[:-1], rows[1:]):  # and one row between each finger and the next, for the web to sag by
        for k in (2, 4, 6, 8):
            q = (a[k] + b[k]) / 2
            if inside(q) and deep[int(q[1]), int(q[0])] > 26:
                pts.append(q)
    v, _, f, *_ = delaunay_2d_cdt([Vector(p) for p in pts], edges, [], 0, 1e-4)
    v, f = np.array([p[:] for p in v]), np.array(f)
    keep = np.array([_share(m, v[t]) > 0.5 for t in f])
    used, t = np.unique(f[keep], return_inverse=True)
    return v[used], t.reshape(-1, 3)


def _share(m, tri):
    """How much of a triangle is wing."""
    w = np.array([(a / 7, b / 7, (7 - a - b) / 7) for a in range(1, 7) for b in range(1, 7 - a)])
    q = np.round(w @ tri).astype(int)
    return m[np.clip(q[:, 1], 0, m.shape[0] - 1), np.clip(q[:, 0], 0, m.shape[1] - 1)].mean()


def _outlines(m):
    """The mask's outlines, each a closed ring of points."""
    pad = np.pad(m, 1)
    H, W = pad.shape
    nxt = {}
    ys, xs = np.nonzero(pad)
    for y, x in zip(ys, xs):  # the pixels' own edges, the wing on their left
        for dy, dx, a, b in ((-1, 0, (x, y), (x + 1, y)), (0, 1, (x + 1, y), (x + 1, y + 1)), (1, 0, (x + 1, y + 1), (x, y + 1)), (0, -1, (x, y + 1), (x, y))):
            if not pad[y + dy, x + dx]:
                nxt.setdefault(a, []).append(b)
    out = []
    while nxt:
        start = next(iter(nxt))
        ring, here = [start], nxt[start].pop()
        if not nxt[start]:
            del nxt[start]
        while here != start:
            ring.append(here)
            to = nxt[here].pop()
            if not nxt[here]:
                del nxt[here]
            here = to
        if len(ring) > 60:
            out.append(np.array(ring, float) - 1.5)
    return out


def _coarse(ring, tol):
    """A closed ring in as few points as stay within `tol` of it (Douglas and Peucker's way)."""
    far = int(np.linalg.norm(ring - ring[0], axis=1).argmax())

    def cut(a, b):
        if b - a < 2:
            return []
        p, q = ring[a], ring[b % len(ring)]
        d = q - p
        n = np.linalg.norm(d)
        r = ring[a + 1:b] - p
        off = np.abs(r[:, 0] * d[1] - r[:, 1] * d[0]) / n if n > 1e-9 else np.linalg.norm(r, axis=1)
        k = int(off.argmax())
        return [] if off[k] < tol else cut(a, a + 1 + k) + [a + 1 + k] + cut(a + 1 + k, b)
    return ring[[0, *cut(0, far), far, *cut(far, len(ring))]]


def _line(i):
    """Finger `i`'s line on the picture, its bends with it: points, and how far along (in bones, 0 to 3) each is."""
    f = np.array(FINGERS[i])
    q = np.concatenate([f, np.array(BENDS[i])])
    t = []
    for p in q:
        best = min(((np.linalg.norm(p - (a + np.clip((p - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1) * (b - a))), k + np.clip((p - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1)) for k, (a, b) in enumerate(zip(f[:-1], f[1:]))))
        t.append(best[1])
    t[:4] = [0.0, 1.0, 2.0, 3.0]
    order = np.argsort(t)
    return q[order], np.array(t)[order]


def _along(i, n):
    """`n` points along finger `i`, its root first."""
    q, t = _line(i)
    x = np.linspace(0.0, 3.0, n)
    return np.stack([np.interp(x, t, q[:, 0]), np.interp(x, t, q[:, 1])], 1)


# --- the bones ---

def _tube(q, radii, sides, twist=0.0, thick=1.0):
    """A tube along points of the picture, of radii in its pixels: points (his), triangles, and each point's place on the picture."""
    q, radii = np.asarray(q, float), np.asarray(radii, float)
    d = np.gradient(q, axis=0)
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    side = np.stack([-d[:, 1], d[:, 0]], 1)
    P, at = [], []
    for i in range(len(q)):
        for j in range(sides):
            a = 2 * np.pi * j / sides + twist
            P.append(placed(q[i] + side[i] * radii[i] * thick * np.cos(a), 'L', radii[i] * thick * PIXEL * np.sin(a)))
            at.append(q[i] + side[i] * radii[i] * np.cos(a))
    T = []
    for i in range(len(q) - 1):
        for j in range(sides):
            a, b = i * sides + j, i * sides + (j + 1) % sides
            T += [(a, b, a + sides), (b, b + sides, a + sides)]
    P, T, at = np.array(P), np.array(T), np.array(at)
    mid = np.array([P[i * sides:(i + 1) * sides].mean(0) for i in range(len(q))])
    n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    back = (n * (P[T].mean(1) - mid[T.min(1) // sides])).sum(1) < 0
    T[back] = T[back][:, ::-1]
    return P, T, at


SIDES = {'arm': 8, 'claw': 5}  # how many sides each tube has (a finger 4)


def corners(kind, at, t):
    """Each triangle's corners on the picture. A tube's face that is seen edge on there would have no breadth on it: it is given the
    middle of the bone, as broad as it is."""
    out = at[t].copy()
    if kind in ('web', 'back'):
        return out
    n = SIDES.get(kind, 4)
    rings = at.reshape(-1, n, 2)
    mid = rings.mean(1)
    off = rings - mid[:, None]
    a = 2 * np.pi * np.arange(n) / n + (0.0 if kind in SIDES else np.pi / 4)
    k = int(np.argmax(np.abs(np.cos(a))))
    side = off[:, k] / np.cos(a[k])  # (its breadth to one side: a radius long)
    chord = 2.0 * np.sin(np.pi / n)
    for j in range(n):
        b = (j + 1) % n
        if abs(np.cos(a[j]) - np.cos(a[b])) > 0.7 * chord:
            continue
        middle = np.clip((np.cos(a[j]) + np.cos(a[b])) / 2, -1.0 + 0.4 * chord, 1.0 - 0.4 * chord)
        here = np.isin(t % n, (j, b)).all(1) & ((t % n == j).any(1) & (t % n == b).any(1))
        for v, w in ((j, -0.4), (b, 0.4)):
            is_ = here[:, None] & (t % n == v)
            ring = t // n
            out[is_] = (mid[ring] + side[ring] * (middle + w * chord))[is_]
    return out


@lru_cache(maxsize=1)
def left():
    """The left wing's pieces: [(kind, points, triangles, each point's place on the picture)]; the web's two sides, the arm, the claw, the fingers."""
    q, t = one_skin.kept(source.ID, 'web', ('v1', COARSE, HOLE, ARM, FINGERS, BENDS), lambda: list(_web()))
    t = t.astype(int)
    front = np.cross(*(np.append(q[t[0, k]] - q[t[0, 0]], 0.0) for k in (1, 2)))[2] < 0  # (seen from before him, y down)
    t = t if front else t[:, ::-1]
    out = [('web', placed(q, off=APART), t, q), ('back', placed(q, off=-APART), t[:, ::-1], q)]
    arm = np.array([(80.0, 590.0), (200.0, 575.0), (330.0, 535.0), (470.0, 480.0), (560.0, 385.0), (640.0, 265.0), (690.0, 165.0), (695.0, 120.0)])
    out.append(('arm', *_tube(arm, (96, 80, 66, 58, 50, 42, 46, 30), 8, thick=1.05)))
    out.append(('claw', *_tube(np.array(CLAW), (24, 19, 12, 2), 5, thick=1.25)))
    for i in range(4):
        x = np.array([0.0, 0.5, 1.0, 1.5, 2.0, 2.5, 2.85, 3.0])
        line, at = _line(i)
        p = np.stack([np.interp(x, at, line[:, 0]), np.interp(x, at, line[:, 1])], 1)
        out.append((f'finger{i + 1}', *_tube(p, np.array([19, 13, 20, 12, 18, 10, 9, 2]) * (1.0, 1.0, 0.9, 0.85)[i], 4, twist=np.pi / 4, thick=THICK)))
    return out


def meshes():
    """Both wings: [(side, kind, points, triangles, places on the picture, the kind its page is)]."""
    out = []
    for s in 'LR':
        for kind, p, t, at in left():
            p, t = (p, t) if s == 'L' else (p * [-1.0, 1.0, 1.0], t[:, ::-1])
            out.append((s, kind, p, t, at, 'web' if kind == 'back' else kind))
    return out


# --- what holds each point ---

def shares(kind, at, s):
    """{bone: share (N,)} for points of a piece by their places on the picture."""
    at = np.asarray(at, float)
    n = len(at)
    if kind == 'claw':
        return {f'wing{s}K': np.ones(n)}
    if kind.startswith('finger'):
        i = int(kind[-1])
        t = _on_finger(at, i - 1)[1]
        return {f'wing{s}{i}{"abc"[k]}': w for k, w in enumerate(_stiff(t))}
    if kind == 'arm':
        d = [_segment(at, a, b)[1] for a, b in zip(ARM[:-1], ARM[1:])]
        t = np.where(at[:, 0] < ARM[1][0] - 0.3 * (at[:, 1] - ARM[1][1]), d[0], 1.0 + d[1])
        b = np.clip((t - 0.80) / 0.40, 0.0, 1.0)
        return {f'wing{s}A': 1.0 - b, f'wing{s}B': b}
    return _web_shares(at, s)


def _segment(q, a, b):
    a, b = np.asarray(a), np.asarray(b)
    d = b - a
    t = np.clip((q - a) @ d / (d @ d), 0.0, 1.0)
    return np.linalg.norm(q - a - t[:, None] * d, axis=1), t


def _on_finger(q, i):
    """How far each point is from finger `i`, and how far along it (in bones)."""
    line, at = _line(i)
    d = np.stack([_segment(q, a, b)[0] for a, b in zip(line[:-1], line[1:])], 1)
    t = np.stack([at[k] + (at[k + 1] - at[k]) * _segment(q, line[k], line[k + 1])[1] for k in range(len(line) - 1)], 1)
    k = d.argmin(1)
    return d[np.arange(len(q)), k], t[np.arange(len(q)), k]


def _stiff(t):
    """The three bones of a finger at `t` along it: each its own but about a joint, where the two share."""
    b = np.clip((t - 0.88) / 0.24, 0.0, 1.0)
    c = np.clip((t - 1.88) / 0.24, 0.0, 1.0)
    return [1.0 - b, b - c, c]


def _web_shares(q, s):
    """The web's: between two fingers it goes with both, each the more the nearer; behind the last, with the arm and the forearm."""
    wrist = np.array(ARM[2])
    on = [_on_finger(q, i) for i in range(4)]
    d = np.stack([o[0] for o in on], 1)
    arm = [_segment(q, a, b) for a, b in zip(ARM[:-1], ARM[1:])]
    d = np.concatenate([d, np.minimum(arm[0][0], arm[1][0])[:, None]], 1)
    round_ = np.degrees(np.arctan2(q[:, 1] - wrist[1], q[:, 0] - wrist[0]))
    ends = np.array([np.degrees(np.arctan2(f[2][1] - wrist[1], f[2][0] - wrist[0])) for f in FINGERS])
    gap = np.zeros(len(q), int)  # which two it lies between
    for i in range(4):
        beyond = _beyond(q, i)
        gap = np.where(beyond, i + 1, gap)
    out = {b: np.zeros(len(q)) for b in names(s)}
    hi, lo = np.clip(gap, 1, 4), np.clip(gap - 1, 0, 3)
    r = np.arange(len(q))
    first = (gap == 0) | (gap > 4)
    k = np.where(first, 1.0, d[r, hi] / np.maximum(d[r, hi] + d[r, lo], 1e-6))
    k = np.where(gap == 0, 1.0, k)
    for i in range(4):
        w = np.where(lo == i, k, 0.0) + np.where(hi == i, 1.0 - k, 0.0)
        for b, v in zip('abc', _stiff(on[i][1])):
            out[f'wing{s}{i + 1}{b}'] += w * v
    w = np.where(hi == 4, 1.0 - k, 0.0)
    t = np.where(arm[0][0] < arm[1][0], arm[0][1], 1.0 + arm[1][1])
    b = np.clip((t - 0.70) / 0.60, 0.0, 1.0)
    out[f'wing{s}A'] += w * (1.0 - b)
    out[f'wing{s}B'] += w * b
    assert len(ends) == 4 and np.isfinite(round_).all()
    return out


def _beyond(q, i):
    """Whether each point lies past finger `i`, on the side of the fingers after it (below it on the picture, or behind)."""
    line, _ = _line(i)
    best, side = np.full(len(q), np.inf), np.zeros(len(q))
    for a, b in zip(line[:-1], line[1:]):
        d, _ = _segment(q, a, b)
        v = b - a
        turn = v[0] * (q[:, 1] - a[1]) - v[1] * (q[:, 0] - a[0])
        near = d < best - 1e-9
        best[near], side[near] = d[near], turn[near]
    return side > 0
