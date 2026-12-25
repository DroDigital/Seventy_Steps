"""
What Wilbur Whateley's trousers and boots hid ("The Dunwich Horror", the library: "The limbs, save for their black fur, roughly
resembled the hind legs of prehistoric earth's giant saurians; and terminated in ridgy-veined pads that were neither hooves nor
claws"; "Below the waist ... the skin was thickly covered with coarse black fur"). Rework 1, 2026-12-19: the author's reading of his
references, "parts missing" (docs/creature_models/wilbur_whateley.md, "Rework").

One leg was generated alone with Tripo AI (the sheet has its prompt and task) and brought unrigged (`tripo_body.py wilbur_whateley_leg
--ahead y`): a shaggy black-furred column standing on a broad scaly foot of four toes, as brought 1 m tall, its toes toward -x. It is
lightened once and fitted over each of his trouser legs: its column laid along the smooth line from above his hip through his knee to
his ankle, each point at its height's place, its angle about the line kept, its distance from it scaled so the fur lies just outside
the trousers all round (`MARGIN`, per height and angle), the shag thinned to `THICK` of its depth past its inner face; its foot set at
his ankle, its sole on the ground, `FOOT` its size (about 52 by 44 cm: the author's "too big and look silly" of one scaled to cover the
boot). The right leg is the left's mirror. Each point takes the weights of the trousers or the boot nearest it, so the two move as one.

In his first phase the legs are drawn in to their bones' lines within the trousers (his `legs` morph); in his second the trousers are
drawn in `SHRINK` towards theirs and the boots into his ankle, to nothing (the `bare` morph), so nothing of them shows through the
fur. Left +x, ahead +z; metres.
"""

from __future__ import annotations

import numpy as np

import tripo

import wilbur_whateley_coat as coat

LEG = 'wilbur_whateley_leg'
VOXEL = 0.01  # (metres, as brought) the voxel the source is made again on first: Tripo made its fur as thin blades, which the collapse
# left folded on themselves (490 of its 4,500 edges), each fold a chart of the page and kept whole by every level's collapse (2026-12-19)
LIGHT = 3000  # the source then lightened to about this many triangles before it is fitted
SOFTEN = 4  # and rounds of Taubin's smoothing (its shag softened to tufts; the fur is the texture's)
ANKLE = 0.17  # the source's ankle (as brought, 1 m tall): where the fur ends and the scaly foot begins
BLEND = (0.12, 0.24)  # the source's heights between which the column's fit gives way to the foot's
TOE = (-0.24, 0.21)  # the source foot's toe tip and heel along x (its toes toward -x)
FOOT = (1.15, 0.8)  # the source foot scaled along its length, and across it this share of that: about 52 cm by 44 (2026-12-19: scaled to
# cover his boot it was a metre long and nearly as broad; the author: "too big and look silly"). The boot is drawn away within it (`bare`)
MARGIN = 0.006  # the fur's inner face this far outside the trousers (m)
THICK = 0.6  # the share of the source's shag kept, about the fur's inner face (2026-12-19: whole, it stood 10 cm proud of the trousers,
# and the feelers that hang before his knees lay in it)
CLEAR = 0.012  # and its outer face this far within the coat's skirts, where they hang over it (m)
SHRINK = 0.04  # how far the trousers and boots are drawn in under the fur in his second phase (m)
TOP = 0.16  # how far above his hip joint the column begins, along the thigh's line (in under the coat and the under-skin)
LEG_BONES = ('thigh', 'shin', 'foot', 'toe')
_A = 24  # angle bins about the line
_F = 24  # height bins along it
_CACHE = {}


def _smooth(lo, hi, v):
    t = np.clip((v - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def _source():
    """The leg as brought, welded and lightened: points, triangles; and the body (its texture)."""
    if 'src' not in _CACHE:
        import mesh_ops
        from mesh_close import largest_closed
        from tube_dress import _weld
        body = tripo.Body(LEG, 1.0)
        P, T = largest_closed(*_weld(body.P, body.T), VOXEL)
        P, T = mesh_ops.decimate(P, T, LIGHT)
        P, T = np.asarray(P, float), np.asarray(T, int)
        _CACHE['src'] = (_soften(P, T, SOFTEN), T, body)
    return _CACHE['src']


def _soften(P, T, rounds, lam=0.5, mu=-0.53):
    """Taubin's smoothing: each point drawn toward its neighbours' middle, then pushed back past it (no shrinking)."""
    from scipy.sparse import coo_matrix
    a = np.concatenate([T[:, 0], T[:, 1], T[:, 2], T[:, 1], T[:, 2], T[:, 0]])
    b = np.concatenate([T[:, 1], T[:, 2], T[:, 0], T[:, 0], T[:, 1], T[:, 2]])
    adj = coo_matrix((np.ones(len(a)), (a, b)), shape=(len(P), len(P))).tocsr()
    adj.data[:] = 1.0
    deg = np.maximum(np.asarray(adj.sum(1)).ravel(), 1.0)[:, None]
    P = P.copy()
    for _ in range(rounds):
        for k in (lam, mu):
            P = P + k * (adj @ P / deg - P)
    return P


def colour(src):
    """The leg's own texture at points of the source (0..1)."""
    return _source()[2].colour(src)


def _centre(P):
    """The source column's middle at each height (x, z), smoothed: a function of y."""
    ys = np.linspace(BLEND[0], 1.0, 18)
    cx, cz = [], []
    for y in ys:
        m = np.abs(P[:, 1] - y) < 0.03
        cx.append(P[m, 0].mean())
        cz.append(P[m, 2].mean())
    k = np.polyfit(ys, cx, 2), np.polyfit(ys, cz, 2)
    return lambda y: (np.polyval(k[0], y), np.polyval(k[1], y))  # noqa: E731


def _line(J):
    """The left leg's line from above the hip to the ankle: points along it, tangents (down it) and its length."""
    from scipy.interpolate import CubicSpline
    hip, knee, ankle = (np.array(J[k], float) for k in ('thigh', 'knee', 'ankle'))
    up = (hip - knee) / np.linalg.norm(hip - knee)
    pts = np.array([hip + up * TOP, hip, knee, ankle])
    at = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))])
    sp = CubicSpline(at, pts, bc_type='natural')
    s = np.linspace(0.0, at[-1], 200)
    c = sp(s)
    t = np.gradient(c, axis=0)
    t /= np.linalg.norm(t, axis=1, keepdims=True)
    return c, t, float(at[-1])


def _forward(J):
    """The way his left foot points across the ground (from the ankle to the ball)."""
    f = np.array(J['ball'], float) - np.array(J['ankle'], float)
    f[1] = 0.0
    return f / np.linalg.norm(f)


def _frames(t, fwd):
    """At each place down the line: its forward (the foot's way, square to the line) and its side (so the three turn as the source's do)."""
    F = fwd[None, :] - t * (t @ fwd)[:, None]
    F /= np.linalg.norm(F, axis=1, keepdims=True)
    S = np.cross(F, t)
    return F, S


def _raw(f, a, r, q, least=3):
    """The `q` quantile of r in each (height, angle) bin; nan where fewer than `least` points fall."""
    fi = np.clip((f * _F).astype(int), 0, _F - 1)
    ai = np.clip(((a + np.pi) / (2 * np.pi) * _A).astype(int), 0, _A - 1)
    out = np.full((_F, _A), np.nan)
    for i in range(_F):
        for j in range(_A):
            m = (fi == i) & (ai == j)
            if m.sum() >= least:
                out[i, j] = np.quantile(r[m], q)
    return out


def _bins(f, a, r, q):
    """The `q` quantile of r in each (height, angle) bin, the empty filled from their neighbours, smoothed round and along."""
    out = _raw(f, a, r, q)
    for i in range(_F):  # (a gap round a ring: its neighbours')
        row = out[i]
        ok = ~np.isnan(row)
        if ok.any() and not ok.all():
            out[i, ~ok] = np.interp(np.nonzero(~ok)[0], np.nonzero(ok)[0], row[ok], period=_A)
    for j in range(_A):  # (a ring without any: those above and below it)
        col = out[:, j]
        ok = ~np.isnan(col)
        if ok.any() and not ok.all():
            out[~ok, j] = np.interp(np.nonzero(~ok)[0], np.nonzero(ok)[0], col[ok])
    for _ in range(2):
        out = 0.5 * out + 0.25 * (np.roll(out, 1, 1) + np.roll(out, -1, 1))
        out[1:-1] = 0.5 * out[1:-1] + 0.25 * (out[:-2] + out[2:])
    return out


def _lookup(grid, f, a):
    fi = np.clip(f * _F - 0.5, 0.0, _F - 1.0)
    ai = (a + np.pi) / (2 * np.pi) * _A - 0.5
    i0 = np.floor(fi).astype(int)
    i1 = np.minimum(i0 + 1, _F - 1)
    j0 = np.floor(ai).astype(int)
    tf, ta = fi - i0, ai - j0
    j0, j1 = j0 % _A, (j0 + 1) % _A
    g0 = grid[i0, j0] * (1 - ta) + grid[i0, j1] * ta
    g1 = grid[i1, j0] * (1 - ta) + grid[i1, j1] * ta
    return g0 * (1 - tf) + g1 * tf


def _place(line_c, line_t, length, q):
    """Each point's place down the line (0 its top, 1 the ankle), and its offset from the line there."""
    seg = np.linalg.norm(np.diff(line_c, axis=0), axis=1)
    at = np.concatenate([[0.0], np.cumsum(seg)])
    from scipy.spatial import cKDTree
    k = cKDTree(line_c).query(q)[1]
    v = q - line_c[k]
    s = at[k] + (v * line_t[k]).sum(1)
    return np.clip(s / length, 0.0, 1.0), k


def fit(J, trousers, skirts):
    """The left leg fitted over the trousers (points `trousers`, the left leg's below the coat's waist) and under the coat's skirts
    where they hang over it (points `skirts`, as his second phase has them), its foot on the ground at his ankle (`FOOT`): points,
    triangles (outward), and each point's place on the source."""
    P, T, _ = _source()
    centre = _centre(P)
    line_c, line_t, length = _line(J)
    fwd = _forward(J)
    F, S = _frames(line_t, fwd)
    # the trousers about the line: their outermost at each height and angle
    ft, kt = _place(line_c, line_t, length, trousers)
    vt = trousers - line_c[kt]
    at = np.arctan2((vt * S[kt]).sum(1), (vt * F[kt]).sum(1))
    rt = np.hypot((vt * S[kt]).sum(1), (vt * F[kt]).sum(1))
    near = rt < 0.4
    outer = _bins(ft[near], at[near], rt[near], 0.97)
    # the source column about its own line: the fur's inner face at each height and angle
    col = P[:, 1] >= BLEND[0]
    cx, cz = centre(P[:, 1])
    dF, dS = -(P[:, 0] - cx), P[:, 2] - cz  # (its forward -x, its side +z: as the target's forward and side turn)
    fs = np.clip((1.0 - P[:, 1]) / (1.0 - ANKLE), 0.0, 1.0)
    as_ = np.arctan2(dS, dF)
    rs = np.hypot(dF, dS)
    inner = _bins(fs[col], as_[col], rs[col], 0.15)
    face = _lookup(inner, fs, as_)
    thin = np.where(rs > face, (face + (rs - face) * THICK) / np.maximum(rs, 1e-6), 1.0)  # (the shag drawn in toward its inner face)
    dF, dS, rs = dF * thin, dS * thin, rs * thin
    k = (_lookup(outer, fs, as_) + MARGIN) / np.maximum(_lookup(inner, fs, as_), 0.02)
    # under the skirts the fur's outer face kept within them (the trousers drawn in under it as far as it needs: `bare`)
    fc, kc = _place(line_c, line_t, length, skirts)
    vc = skirts - line_c[kc]
    ac = np.arctan2((vc * S[kc]).sum(1), (vc * F[kc]).sum(1))
    rc = np.hypot((vc * S[kc]).sum(1), (vc * F[kc]).sum(1))
    level = np.abs((vc * line_t[kc]).sum(1)) < 0.06  # (a point beyond the line's top or foot only if level with it)
    over = (rc < 0.45) & (((fc > 0.0) & (fc < 1.0)) | level)
    cloth = _raw(fc[over], ac[over], rc[over], 0.05, least=2)
    cloth = np.where(np.isnan(cloth), np.inf, cloth)
    cloth = np.minimum(cloth, np.minimum(np.roll(cloth, 1, 1), np.roll(cloth, -1, 1)))  # (a bin's neighbours' too: no fur between)
    fur = _bins(fs[col], as_[col], rs[col], 0.9)
    cap = (_lookup(np.where(np.isinf(cloth), 9.0, cloth), fs, as_) - CLEAR) / np.maximum(_lookup(fur, fs, as_), 0.02)
    k = np.minimum(k, np.maximum(cap, 0.3))
    k *= 0.55 + 0.45 * _smooth(0.0, 0.12, fs)  # (its cut top drawn in, within the coat and the under-skin)
    idx = np.clip(np.round(fs * (len(line_c) - 1)).astype(int), 0, len(line_c) - 1)
    column = line_c[idx] + k[:, None] * (dF[:, None] * F[idx] + dS[:, None] * S[idx])
    # the foot: at his ankle, pointing his foot's way, the sole on the ground
    ankle = np.array(J['ankle'], float)
    up = np.array([0.0, 1.0, 0.0])
    side = np.cross(up, fwd)  # (as the source's: its forward -x, up +y, side +z)
    ax, az = centre(ANKLE)
    sF, sS = FOOT[0], FOOT[0] * FOOT[1]
    sU = ankle[1] / ANKLE
    foot = ankle + (-(P[:, 0] - ax) * sF)[:, None] * fwd + ((P[:, 1] - ANKLE) * sU)[:, None] * up + ((P[:, 2] - az) * sS)[:, None] * side
    w = np.clip((P[:, 1] - BLEND[0]) / (BLEND[1] - BLEND[0]), 0.0, 1.0)
    w = w * w * (3.0 - 2.0 * w)
    out = foot * (1.0 - w)[:, None] + column * w[:, None]
    return out, T, P


def mirror(points, tris):
    """The left leg's points and triangles as the right's."""
    return points * [-1.0, 1.0, 1.0], tris[:, ::-1]


def segment(J, bone, side):
    """A leg bone's line at rest: its head and its end (`side` 'L' or 'R')."""
    x = 1.0 if side == 'L' else -1.0
    ends = {'thigh': ('thigh', 'knee'), 'shin': ('knee', 'ankle'), 'foot': ('ankle', 'ball'), 'toe': ('ball', 'toe')}[bone]
    return tuple(np.array(J[e], float) * [x, 1.0, 1.0] for e in ends)


def to_line(p, a, b):
    """The nearest point of the segment a-b to each point."""
    d = b - a
    t = np.clip(((p - a) @ d) / float(d @ d), 0.0, 1.0)
    return a + t[:, None] * d


# --- the morphs (wilbur_whateley.MORPHS: what each point is told by wilbur_whateley_pieces.which) ---

def _dominant(bone_names, w):
    return np.asarray(bone_names)[np.arange(len(w)), np.argmax(np.asarray(w), 1)]


def stowed(J, p, bone_names, w, legs, eyes, eye_in):
    """His first phase: each leg's points (`legs`: 'L', 'R' or '') drawn to the line of the bone it rides most, within the trousers and
    the boot; each hip eye's (`eyes`) drawn back into the hip, to `eye_in`."""
    out = np.zeros_like(p)
    dom = _dominant(bone_names, w)
    for s in 'LR':
        on = legs == s
        for bone in LEG_BONES:
            m = on & (dom == bone + s)
            if m.any():
                a, b = segment(J, bone, s)
                out[m] = to_line(p[m], a, b) - p[m]
        top = on & ~np.isin(dom, [b + s for b in LEG_BONES])  # (its top, on the hips: to the thigh's head)
        if top.any():
            out[top] = segment(J, 'thigh', s)[0] - p[top]
    for s in 'LR':
        m = eyes == s
        if m.any():
            out[m] = eye_in[s] - p[m]
    return out


def bare(J, p, bone_names, w, body, cloth):
    """His second phase: the trousers (`body`: points of the body Tripo made; `cloth`: on the coat's skirts) drawn in SHRINK towards
    the lines of the bones they ride, so the fur hides them; the boots drawn into his ankle, to nothing (the saurian foot is smaller)."""
    out = np.zeros_like(p)
    dom = _dominant(bone_names, w)
    for s in 'LR':
        for bone in ('thigh', 'shin'):
            m = body & ~cloth & (dom == bone + s)
            if not m.any():
                continue
            a, b = segment(J, bone, s)
            v = to_line(p[m], a, b) - p[m]
            d = np.linalg.norm(v, axis=1)
            out[m] = v * np.minimum(0.7, SHRINK / np.maximum(d, 1e-6))[:, None]
        m = body & np.isin(dom, ['foot' + s, 'toe' + s])
        out[m] = segment(J, 'foot', s)[0] - p[m]
    return out


# --- the hip eyes ("On each of the hips, deep set in a kind of pinkish, ciliated orbit, was what seemed to be a rudimentary eye") ---

EYE_AT = (40.0, 1.34)  # each eye's angle round the coat's middle from before him, and its height: low on the front of each hip, clear
# of the skirts' flaps (thrown back past 52 degrees) and the lesser feelers' ring
ORBIT = (0.054, 0.02)  # the orbit's ring: its radius and its girth
BALL = 0.034  # the eye's
CILIA = (10, 0.03)  # the lashes round the orbit: how many, how long


def _torus(c, nrm, R, r, n=12, m=5):
    u = np.cross(nrm, [0.0, 1.0, 0.0])
    u /= np.linalg.norm(u)
    v = np.cross(nrm, u)
    pts, tris = [], []
    for i in range(n):
        a = 2 * np.pi * i / n
        ring = np.cos(a) * u + np.sin(a) * v
        for j in range(m):
            b = 2 * np.pi * j / m
            pts.append(c + ring * (R + r * np.cos(b)) + nrm * (r * np.sin(b)))
    for i in range(n):
        for j in range(m):
            a0, a1 = i * m + j, i * m + (j + 1) % m
            b0, b1 = ((i + 1) % n) * m + j, ((i + 1) % n) * m + (j + 1) % m
            tris += [(a0, b0, b1), (a0, b1, a1)]
    return np.array(pts), np.array(tris)


def _sphere(c, r, lat=5, lon=8):
    pts = [c + [0.0, r, 0.0]]
    for i in range(1, lat):
        t = np.pi * i / lat
        for j in range(lon):
            a = 2 * np.pi * j / lon
            pts.append(c + r * np.array([np.sin(t) * np.cos(a), np.cos(t), np.sin(t) * np.sin(a)]))
    pts.append(c - [0.0, r, 0.0])
    tris = [(0, 1 + (j + 1) % lon, 1 + j) for j in range(lon)]
    for i in range(lat - 2):
        for j in range(lon):
            a0, a1 = 1 + i * lon + j, 1 + i * lon + (j + 1) % lon
            b0, b1 = a0 + lon, a1 + lon
            tris += [(a0, a1, b1), (a0, b1, b0)]
    last = len(pts) - 1
    base = 1 + (lat - 2) * lon
    tris += [(base + j, base + (j + 1) % lon, last) for j in range(lon)]
    return np.array(pts), np.array(tris)


def _cilia(c, nrm, R, n, size):
    u = np.cross(nrm, [0.0, 1.0, 0.0])
    u /= np.linalg.norm(u)
    v = np.cross(nrm, u)
    pts, tris = [], []
    for i in range(n):
        a = 2 * np.pi * (i + 0.5) / n
        out = np.cos(a) * u + np.sin(a) * v
        side = np.cross(nrm, out)
        root = c + out * R
        tip = root + (out * 0.8 + nrm * 0.6) * size
        k = len(pts)
        pts += [root + side * 0.005, root - side * 0.005, root + nrm * 0.006, tip]
        tris += [(k, k + 3, k + 1), (k + 1, k + 3, k + 2), (k + 2, k + 3, k)]  # (facing out)
    return np.array(pts), np.array(tris)


def eye_place(s):
    """Where a hip eye sits on the under-skin, and the way out of it there."""
    a = np.radians(EYE_AT[0] * (1 if s == 'L' else -1))
    y = EYE_AT[1]
    r = coat._rings()
    k = int(round((np.degrees(a) % 360.0) / (360.0 / coat.UNDER_SIDES))) % coat.UNDER_SIDES
    rad = float(np.interp(y, coat.UNDER_Y[:2], r[:2, k]))
    c = np.array([rad * np.sin(a), y, float(coat.zc(y)) + rad * np.cos(a)])
    return c, np.array([np.sin(a), 0.0, np.cos(a)])


def hip_eye(s):
    """A hip eye: its orbit's ring, the eye half sunk within it, the cilia round it; all on the hips (an extra piece: wilbur_whateley.extras)."""
    c, nrm = eye_place(s)
    parts = [_torus(c + nrm * 0.008, nrm, *ORBIT), _sphere(c + nrm * 0.006, BALL), _cilia(c + nrm * 0.012, nrm, ORBIT[0] + ORBIT[1] * 0.8, *CILIA)]
    pts, tris, at = [], [], 0
    for p, t in parts:
        pts.append(p)
        tris.append(t + at)
        at += len(p)
    pts = np.concatenate(pts)
    return {'points': pts, 'tris': np.concatenate(tris), 'bones': ['hips'] * len(pts), 'blend': [()] * len(pts)}


EYE_PARTS = tuple(len(t) for t in (_torus(np.zeros(3), np.array([0.0, 0.0, 1.0]), *ORBIT)[1], _sphere(np.zeros(3), BALL)[1],
                                   _cilia(np.zeros(3), np.array([0.0, 0.0, 1.0]), 0.05, *CILIA)[1]))  # a hip eye's triangles: its orbit's, its ball's, its lashes'
EYE_TRIS = sum(EYE_PARTS) * 2
