"""
The Daemon Pipers' bones, and where each piece of them stands on those (docs/creature_models/daemon_pipers.md, Phase 20c). One heap of wet clay
that is no shape, on twelve lobes of its own foot; two necks that stand up out of it and bend over, each closed like a lip about the end of a
flute; five arms with paws, three at the first flute and two at the second. Player `a` is at its right (-x) and plays first; `b` at its left is the
taller, and late. Metres; it faces +z.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import shells
from rig import between, qmul, qrot, quat
from shells import Piece, Pieces, smooth, turned

WIDE, HEAP = 1.42, 1.06  # metres to one across, of the heap as generated; and how high it stands
ROOT = 0.55  # the height, as generated, at which the necks leave it
LOBES = 12
NECK = 8  # joints a neck
SIDES = {'a': -1.0, 'b': 1.0}
GIRTH = {'a': 1.38, 'b': 1.30}  # metres to one across, of a neck as generated

# Each neck's middle as it was generated (turned to face +z), from the heap to the lips, and where that runs in the body.
MADE = {
    'a': np.array([(-.110, .500, .040), (-.128, .580, .062), (-.131, .665, .088), (-.134, .727, .098), (-.152, .786, .112), (-.184, .830, .143), (-.224, .849, .194), (-.283, .841, .252), (-.346, .817, .322), (-.392, .799, .372)]),
    'b': np.array([(.100, .500, .045), (.130, .580, .036), (.155, .657, .028), (.182, .722, .021), (.205, .785, .025), (.232, .829, .042), (.270, .853, .078), (.322, .850, .120), (.378, .838, .166), (.437, .826, .214)]),
}
RUNS = {
    'a': np.array([(-.150, .965, .015), (-.200, 1.130, -.030), (-.265, 1.340, -.085), (-.330, 1.560, -.120), (-.385, 1.770, -.100), (-.425, 1.940, -.020), (-.452, 2.030, .110), (-.470, 2.015, .260), (-.482, 1.930, .385), (-.490, 1.850, .465)]),
    'b': np.array([(.140, .965, .000), (.185, 1.150, -.060), (.240, 1.390, -.130), (.300, 1.650, -.170), (.360, 1.900, -.150), (.410, 2.110, -.070), (.445, 2.235, .060), (.468, 2.245, .215), (.482, 2.170, .345), (.490, 2.090, .430)]),
}
FLUTE_LONG = {'a': 1.30, 'b': 1.16}  # the second is the shorter, and higher
FLUTE_IN = 0.10  # how far up between the lips it goes
FLUTE_WAY = {'a': np.array([0.02, -0.585, 0.811]), 'b': np.array([0.10, -0.66, 0.745])}

# An arm: whose flute it holds, how far down that flute (metres from the lips), where it leaves the flesh, how it sets out, and from which way about
# the flute its paw comes (degrees: 0 from beneath, 90 from its outer side, -90 from between the two).
ARMS = {
    'a1': ('a', 0.27, (-.32, 1.36, -.04), (-.50, -.16, .32), 78.0), 'a2': ('a', 0.60, (-.08, .97, .10), (.22, .10, .45), -52.0), 'a3': ('a', 0.93, (-.27, .80, .16), (-.34, -.02, .38), 26.0),
    'b1': ('b', 0.30, (.33, 1.54, -.09), (.52, -.18, .30), 80.0), 'b2': ('b', 0.70, (.25, .93, .14), (.30, -.04, .42), 14.0),
}
JOINTS = 5  # an arm's
PAW = 0.98  # metres to one of the paw as generated
WRIST, ELBOW_END = 0.36, 0.955  # the heights, as generated, between which it is a limb
LIMB = np.array([-0.057, 0.0, 0.038])  # the limb's middle, as generated
HOLDS = np.array([-0.050, 0.068, 0.0])  # the point, as generated, about which the paw closes: under its palm, inside its toes


# -- the pieces -----------------------------------------------------------------------------------------------------------------------------------


def _mass(g, f):
    return np.maximum(f, 0.004 - g[:, 1])


PIECES = Pieces('daemon_pipers', {
    'mass': Piece('daemon_pipers_a4', 0.0058, 0.008, _mass, (9000, 4300, 1850), turned),
    'paw': Piece('daemon_pipers_paw3', 0.0080, 0.004, lambda g, f: np.maximum(f, g[:, 1] - ELBOW_END), (1180, 560, 240), None, lambda P: [(np.array([0.0, 0.12, 0.06]), 1.45, smooth(0.34, 0.27, P[:, 1]))]),
    'flute': Piece('daemon_pipers_flute', 0.0042, 0.0, lambda g, f: f, (1050, 520, 220)),
})


# -- lines -------------------------------------------------------------------------------------------------------------------------------------------


@lru_cache(maxsize=None)
def _line(which, side, n=160):
    """A neck's middle, evenly along it: points, ways, and a frame carried along it unturned."""
    from scipy.interpolate import CubicSpline
    P = (MADE if which == 'made' else RUNS)[side]
    at = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    s = CubicSpline(at, P)
    t = np.linspace(0.0, at[-1], n)
    q, d = s(t), s(t, 1)
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    side_ = np.zeros((n, 3))
    x = np.array([1.0, 0.0, 0.0])
    for i in range(n):
        x = x - d[i] * (x @ d[i])
        x /= np.linalg.norm(x)
        side_[i] = x
    return q, d, side_, np.cross(d, side_)


def along(side, u):
    """A neck's middle in the body at `u` (0 its root, 1 the lips)."""
    q = _line('runs', side)[0]
    x = np.clip(np.asarray(u, float), 0.0, 1.0) * (len(q) - 1)
    return np.stack([np.interp(x, np.arange(len(q)), q[:, k]) for k in range(3)], -1)


def _where(p, side):
    """How far along its neck each point is as it was generated (0..1; past the ends it goes on), and where across it."""
    from scipy.spatial import cKDTree
    q, d, x, y = _line('made', side)
    n = len(q)
    dist, i = cKDTree(q).query(p, k=9)
    w = 1.0 / (dist ** 2 - dist[:, :1] ** 2 + 2e-4)
    at = (w * i).sum(1) / w.sum(1)
    k = np.clip(at.astype(int), 0, n - 2)
    s = (at - k)[:, None]
    lerp = lambda v: v[k] * (1 - s) + v[k + 1] * s  # noqa: E731
    r = p - lerp(q)
    ahead = np.where((i[:, 0] == n - 1) | (i[:, 0] == 0), (r * lerp(d)).sum(1), 0.0)
    return at / (n - 1), (r * lerp(x)).sum(1), (r * lerp(y)).sum(1), ahead


def _whose(p):
    """How far each point is a neck's, and whose."""
    up = smooth(ROOT - 0.035, ROOT + 0.075, p[:, 1])
    return up, p[:, 0] < 0.0


# -- where each stands ------------------------------------------------------------------------------------------------------------------------------


def _heaped(p):
    y = np.maximum(p[:, 1] - 0.004, 0.0) / ROOT
    in_ = 1.0 - 0.10 * smooth(0.3, 1.0, y)
    return np.stack([p[:, 0] * WIDE * in_, HEAP * np.where(y < 1.0, 0.86 * y + 0.14 * y * y, 1.0 + 0.6 * (y - 1.0)), p[:, 2] * WIDE * in_], 1)


def mass_place(p):
    p = np.asarray(p, float)
    out = _heaped(p)
    up, a = _whose(p)
    for side, mine in (('a', a), ('b', ~a)):
        m = mine & (up > 0.0)
        if not m.any():
            continue
        u, x, y, ahead = _where(p[m], side)
        q, d, sx, sy = _line('runs', side)
        n = len(q)
        k = np.clip((u * (n - 1)).astype(int), 0, n - 2)
        s = (u * (n - 1) - k)[:, None]
        lerp = lambda v: v[k] * (1 - s) + v[k + 1] * s  # noqa: B023,E731
        girth = GIRTH[side] * (1.10 - 0.16 * smooth(0.0, 0.85, u))
        at = lerp(q) + lerp(sx) * (x * girth)[:, None] + lerp(sy) * (y * girth)[:, None] + lerp(d) * (ahead * 1.35)[:, None]
        out[m] += (at - out[m]) * up[m][:, None]
    return out


def lips(side):
    q, d, x, y = _line('runs', side)
    return q[-1], d[-1]


def flute_frame(side):
    """Where a flute begins (between the lips), and its turn: its length was +y, and its holes +x; they face up."""
    way = FLUTE_WAY[side] / np.linalg.norm(FLUTE_WAY[side])
    q = between(np.array([0.0, -1.0, 0.0]), way)  # (its foot, as generated, is away from the lips)
    holes = qrot(q, np.array([1.0, 0.0, 0.0]))
    up = np.array([0.0, 1.0, 0.0]) - way * way[1]
    up /= np.linalg.norm(up)
    turn = np.degrees(np.arctan2(np.cross(holes, up) @ way, holes @ up))
    return lips(side)[0], way, qmul(quat(way, turn), q)


def flute_place(side):
    at, way, q = flute_frame(side)
    long = FLUTE_LONG[side]

    def place(p):
        p = np.asarray(p, float) - [0.0, 1.0, 0.0]
        return at - way * FLUTE_IN + np.array([qrot(q, v) for v in p * [1.18 * long, long, 1.18 * long]])
    return place


def held(name):
    """Where an arm's paw closes on its flute, and its turn: its limb comes from +y, its toes go over on the side of its +x, the flute lies along its z."""
    side, down, _, _, about = ARMS[name]
    at, way, _ = flute_frame(side)
    under = np.array([0.0, -1.0, 0.0]) + way * way[1]
    under /= np.linalg.norm(under)
    outer = np.cross(way, under)
    outer *= np.sign(outer[0] * SIDES[side])
    a = np.radians(about)
    y = under * np.cos(a) + outer * np.sin(a)  # from the flute back up the limb
    over = -under if abs(about) > 45.0 else outer  # which way its toes go over
    x = np.cross(y, way)
    z = way if x @ over > 0.0 else -way
    x = np.cross(y, z)
    return at + way * down, turn_of(np.stack([x, y, z], 1))


def turn_of(m):
    """A turn from the three ways it carries x, y and z to."""
    k = np.array([[m[0, 0] - m[1, 1] - m[2, 2], 0, 0, 0], [m[1, 0] + m[0, 1], m[1, 1] - m[0, 0] - m[2, 2], 0, 0],
                  [m[2, 0] + m[0, 2], m[2, 1] + m[1, 2], m[2, 2] - m[0, 0] - m[1, 1], 0], [m[2, 1] - m[1, 2], m[0, 2] - m[2, 0], m[1, 0] - m[0, 1], np.trace(m)]])
    return np.linalg.eigh(k)[1][:, -1]


BOW, BOW_END, YIELD = 0.3, -0.3, 1.0  # how much of its lost length an arm bows with, at the flesh and at the wrist; how far it yields toward its flute


def arm_line(name, shoulder=None, out=None, at=None, q=None):
    """An arm's four points: out of the flesh, and to the wrist the way the paw lies."""
    h, r = held(name) if at is None else (at, q)
    wrist = h + qrot(r, (np.array([0.0, WRIST, 0.0]) + LIMB - HOLDS) * PAW)
    s = np.array(ARMS[name][2]) if shoulder is None else shoulder
    o = np.array(ARMS[name][3]) if out is None else out
    back = qrot(r, np.array([0.0, 1.0, 0.0]))
    long, whole = np.linalg.norm(wrist - s), _whole(name)
    end = long
    if shoulder is not None and long < whole:  # its flute has come near it: it bows, as flesh of one length does, and leaves the heap toward where it goes
        way = (wrist - s) / max(long, 1e-6)
        size = float(np.linalg.norm(o))  # (a way out of the flesh is as long as its arm leaves it straight)
        o = o / size
        c, near = float(o @ way), 1.0 - long / whole
        side = o - way * c + np.array([0.0, 0.35, 0.0]) * near
        o = o + (way * max(c, 0.35) + side / max(np.linalg.norm(side), 1e-6) * 0.94 - o) * near * YIELD
        o = o * size / max(np.linalg.norm(o), 1e-6)
        long, end = long + BOW * (whole - long), long + BOW_END * (whole - long)
    return np.array([s, s + o * 0.75 * long, wrist + back * 0.40 * end, wrist])


@lru_cache(maxsize=None)
def _whole(name):
    """How far its wrist is from the flesh it leaves, as it is made."""
    h, r = held(name)
    return float(np.linalg.norm(h + qrot(r, (np.array([0.0, WRIST, 0.0]) + LIMB - HOLDS) * PAW) - np.array(ARMS[name][2])))


def bend(p, t):
    a, b, c, d = p
    t = np.asarray(t, float)[..., None]
    u = 1.0 - t
    return a * u ** 3 + 3 * b * u * u * t + 3 * c * u * t * t + d * t ** 3, 3 * u * u * (b - a) + 6 * u * t * (c - b) + 3 * t * t * (d - c)


@lru_cache(maxsize=None)
def _arm(name, n=80):
    """An arm's middle: points, ways and a frame along it that ends as the paw lies."""
    p, d = bend(arm_line(name), np.linspace(0.0, 1.0, n))
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    _, q = held(name)
    x = qrot(q, np.array([1.0, 0.0, 0.0]))
    side = np.zeros((n, 3))
    for i in range(n - 1, -1, -1):
        x = x - d[i] * (x @ d[i])
        x /= np.linalg.norm(x)
        side[i] = x
    return p, d, side, np.cross(d, side)


def paw_place(name):
    h, q = held(name)

    def place(p):
        p = np.asarray(p, float)
        paw = h + np.array([qrot(q, v) for v in (p - HOLDS) * PAW])
        t = np.clip((ELBOW_END - p[:, 1]) / (ELBOW_END - WRIST), 0.0, 1.0)
        c, d, x, z = _arm(name)
        k = np.clip((t * (len(c) - 1)).astype(int), 0, len(c) - 2)
        s = (t * (len(c) - 1) - k)[:, None]
        lerp = lambda v: v[k] * (1 - s) + v[k + 1] * s  # noqa: E731
        thick = PAW * (1.26 + 0.34 * smooth(0.45, 0.0, t))
        limb = lerp(c) + lerp(x) * ((p[:, 0] - LIMB[0]) * thick)[:, None] + lerp(z) * ((p[:, 2] - LIMB[2]) * thick)[:, None]
        on = smooth(WRIST - 0.06, WRIST + 0.10, p[:, 1])[:, None]
        return paw + (limb - paw) * on
    return place


# -- the bones -------------------------------------------------------------------------------------------------------------------------------------


def lobe(k):
    a = 2.0 * np.pi * k / LOBES
    return np.array([np.sin(a), 0.0, np.cos(a)])


def neck_bones(side):
    return [f'neck_{side}{i}' for i in range(1, NECK + 1)]


def arm_bones(name):
    return [f'arm_{name}_{i}' for i in range(1, JOINTS)] + [f'paw_{name}']


NECK_AT = np.linspace(0.02, 0.93, NECK)  # how far along it each joint is
ARM_AT = np.linspace(0.0, 1.0, JOINTS)
HEAPS = {'heap1': 0.30, 'heap2': 0.58, 'heap3': 0.84}


def bones(sk):
    sk.bone('root', None, (0.0, 0.0, 0.0))
    sk.bone('mass', 'root', (0.0, 0.06, 0.0), (0.0, 0.4, 0.0))
    up = 'mass'
    for n, y in HEAPS.items():
        sk.bone(n, up, (0.0, y, 0.0), (0.0, y + 0.25, 0.0))
        up = n
    for k in range(LOBES):
        sk.bone(f'lobe{k}', 'mass', tuple(0.46 * lobe(k) + [0.0, 0.16, 0.0]), tuple(0.70 * lobe(k) + [0.0, 0.10, 0.0]))
    for k in range(4):  # folds of the heap that slide on one another
        a = np.radians(45.0 + 90.0 * k)
        sk.bone(f'fold{k}', 'heap1', (0.42 * np.sin(a), 0.56, 0.42 * np.cos(a)), (0.50 * np.sin(a), 0.40, 0.50 * np.cos(a)))
    for side in SIDES:
        up = 'heap3'
        for n, u in zip(neck_bones(side), NECK_AT):
            sk.bone(n, up, tuple(along(side, u)), **({'tail': tuple(lips(side)[0])} if n.endswith(str(NECK)) else {}))
            up = n
        at, way, _ = flute_frame(side)
        sk.bone('lip_' + side, up, tuple(at - 0.05 * lips(side)[1]), tuple(at + 0.04 * lips(side)[1]))
        sk.bone('flute_' + side, 'lip_' + side, tuple(at), tuple(at + way * (FLUTE_LONG[side] - FLUTE_IN)))
    for name in ARMS:
        up = SHOULDERS[name]
        p, _ = bend(arm_line(name), ARM_AT)
        for n, at in zip(arm_bones(name), p):
            sk.bone(n, up, tuple(at), **({'tail': tuple(held(name)[0])} if n.startswith('paw') else {}))
            up = n
    return sk


SHOULDERS = {'a1': 'neck_a3', 'a2': 'heap3', 'a3': 'heap2', 'b1': 'neck_b3', 'b2': 'heap2'}  # what each arm comes out of


# -- what carries each point --------------------------------------------------------------------------------------------------------------------------


def mass_shares(p):
    raw = np.asarray(p, float)
    q = mass_place(raw)
    up, a = _whose(raw)
    out = {}
    heap = 1.0 - up
    r = np.hypot(q[:, 0], q[:, 2])
    b = np.degrees(np.arctan2(q[:, 0], q[:, 2])) % 360.0
    low = heap * smooth(0.50, 0.16, q[:, 1]) * smooth(0.22, 0.50, r)
    for k in range(LOBES):
        d = np.abs((b - 360.0 * k / LOBES + 180.0) % 360.0 - 180.0) / (360.0 / LOBES)
        out[f'lobe{k}'] = low * smooth(1.0, 0.0, d)
    mid = (heap - low) * smooth(0.30, 0.50, r) * smooth(0.28, 0.46, q[:, 1]) * smooth(0.86, 0.68, q[:, 1]) * 0.8
    for k in range(4):
        d = np.abs((b - 45.0 - 90.0 * k + 180.0) % 360.0 - 180.0) / 90.0
        out[f'fold{k}'] = mid * smooth(1.0, 0.0, d)
    chain = shells.steps(np.interp(q[:, 1], [0.0, *HEAPS.values(), 1.12], [0.4, 1.0, 2.0, 3.0, 4.0]), ['mass', *HEAPS], 0.5)
    for n, v in chain.items():
        out[n] = (heap - low - mid) * v
    for side, mine in (('a', a), ('b', ~a)):
        u = np.zeros(len(raw))
        m = mine & (up > 0.0)
        if m.any():
            u[m] = _where(raw[m], side)[0]
        names = [*neck_bones(side), 'lip_' + side]
        own = shells.steps(np.interp(u, [*NECK_AT, 0.985], np.arange(NECK + 1.0)), names, 0.5)
        for n, v in own.items():
            out[n] = up * mine * v
    return out


def paw_shares(name):
    def shares(p):
        y = np.asarray(p, float)[:, 1]
        t = np.clip((ELBOW_END - y) / (ELBOW_END - WRIST), 0.0, 1.0)
        own = shells.steps(np.interp(t, ARM_AT, np.arange(float(JOINTS))) + 0.0, arm_bones(name), 0.5)
        root = smooth(0.16, 0.0, t) * 0.8  # (its end goes with the flesh it comes out of)
        out = {n: v * (1.0 - root) for n, v in own.items()}
        out[SHOULDERS[name]] = root
        return out
    return shares


ONE = lambda bone: lambda p: {bone: np.ones(len(p))}  # noqa: E731
LAID = shells.Laid(PIECES, [
    shells.Shell('mass', 'mass', mass_place, mass_shares),
    *(shells.Shell('flute_' + s, 'flute', flute_place(s), ONE('flute_' + s)) for s in SIDES),
    *(shells.Shell('paw_' + n, 'paw', paw_place(n), paw_shares(n)) for n in ARMS),
])
