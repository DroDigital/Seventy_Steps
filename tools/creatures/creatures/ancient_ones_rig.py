"""
One of the Ancient Ones' bones, and where each piece of it stands on them (docs/creature_models/ancient_ones.md, Phase 20c). A six-sided stone that
is part of the body; a seated Shape of cloth on it, a spine of six and a hood with nobody in it; a mitre on the hood; at its right a long fold,
knotted about a sceptre; and the hem of the cloth, that hangs over the stone's rim on fourteen chains, long at three places and short between them,
so that the stone's corners and signs show. A bearing is degrees from +z toward +x, its left. Metres.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import shells
from shells import Piece, Pieces, smooth, turned

TOP = 0.70  # the stone's height
CORNER = 0.69  # from its middle to a corner
RAW_STONE = 0.176  # the height the stone was cut from the seated figure it was generated with
CLOTH = 1.86  # metres to one of the cloth as generated
LAP = 0.196  # the height, as generated, at which it lay on its own stone

SHOULDER, GRIP = np.array([-0.20, 1.60, 0.02]), np.array([-0.43, 1.49, 0.40])  # where the fold leaves the body, and where it is knotted about the sceptre
ROD_FOOT, ROD_LONG = 0.755, 1.86  # the sceptre stands on the cloth over the rim
MITRE_FOOT, MITRE_TALL = 2.065, 0.86

HEMS = 14
SPINE = [f'spine{i}' for i in range(1, 7)]
SPINE_AT = np.array([(0.0, 1.04, -0.10), (0.0, 1.19, -0.13), (0.0, 1.34, -0.15), (0.0, 1.49, -0.15), (0.0, 1.63, -0.13), (0.0, 1.76, -0.10)])
NECK, CROWN = np.array([0.0, 1.88, -0.07]), np.array([0.0, 2.08, -0.03])
KNEE = {'L': np.array([0.30, 1.27, 0.42]), 'R': np.array([-0.20, 1.42, 0.36])}  # not where knees are, and no two alike
ARM = ['fold1', 'fold2', 'fold3', 'knot']
CAPES = {'capeF': 0.0, 'capeL': 90.0, 'capeB': 180.0, 'capeR': 270.0}


def way(deg):
    a = np.radians(deg)
    return np.array([np.sin(a), 0.0, np.cos(a)])


# -- the pieces -----------------------------------------------------------------------------------------------------------------------------------


def _stone(g, f):
    return np.maximum(np.maximum(f, g[:, 1] - RAW_STONE), 0.004 - g[:, 1])


def _robe(g, f):
    """Without the stone it was made on, and without the stray pipe at its left side."""
    x, y, z = g.T
    side = 0.176 + 0.030 * smooth(0.27, 0.20, y) + 0.014 * np.sin(78.0 * z + 9.0 * y) - 1.6 * (z + 0.05) ** 2  # (the cloth's own side where the pipe came out of it: folds of our own)
    pipe = np.maximum(side - x, np.maximum(y - 0.37, np.abs(z + 0.05) - 0.10))
    bore = np.maximum(np.maximum(x - side, 0.02 - x), np.maximum(y - 0.335, np.abs(z + 0.05) - 0.098))  # (and what it left open behind it)
    return np.maximum(np.maximum(np.minimum(f, bore), LAP - y), -pipe)


def _mitre(g, f):
    """Cut above its foot; the cleft is shut lower down, where there was a row of something in it."""
    x, y, z = g.T
    return np.maximum(np.minimum(f, np.maximum(np.maximum(np.abs(x) - 0.055, np.abs(z) - 0.030), y - 0.80)), 0.080 - y)


def _fold(g, f):
    return np.maximum(f, 0.02 - g[:, 2])


PIECES = Pieces('ancient_ones', {
    'stone': Piece('ancient_ones', 0.0052, 0.0, _stone, (4000, 1700, 650), turned),
    'robe': Piece('ancient_ones_a2', 0.0050, 0.010, _robe, (7500, 3850, 1700), turned, lambda P: [(np.array([0.0, 0.88, 0.05]), 1.35, smooth(0.70, 0.80, P[:, 1]))], 4),
    'mitre': Piece('ancient_ones_mitre2', 0.0060, 0.0, _mitre, (1500, 700, 280)),
    'fold': Piece('ancient_ones_fold', 0.0085, 0.012, _fold, (2300, 1100, 480), None, lambda P: [(np.array([0.0, 0.86, 0.70]), 1.5, smooth(0.62, 0.68, P[:, 2]))]),
    'sceptre': Piece('ancient_ones_sceptre', 0.0042, 0.0, lambda g, f: f, (1700, 850, 390), None, lambda P: [(np.array([0.0, 0.9, 0.0]), 1.7, smooth(0.74, 0.80, P[:, 1]))]),
})


# -- where each stands ------------------------------------------------------------------------------------------------------------------------------


def edge(deg):
    """How far out the stone's side is at a bearing: as it was cut, for it is only more six-sided than otherwise."""
    return np.interp(np.asarray(deg, float) % 360.0, np.arange(0.0, 365.0, 5.0), _sides())


@lru_cache(maxsize=1)
def _sides():
    from scipy.ndimage import gaussian_filter1d, maximum_filter1d
    q = stone_place(PIECES.whole('stone')[0])
    q = q[q[:, 1] > 0.10]
    a, r = np.degrees(np.arctan2(q[:, 0], q[:, 2])), np.hypot(q[:, 0], q[:, 2])
    out = np.array([np.percentile(r[np.abs((a - b + 180.0) % 360.0 - 180.0) < 3.0], 98) for b in range(0, 360, 5)])
    out = gaussian_filter1d(maximum_filter1d(out, 3, mode='wrap'), 0.8, mode='wrap')
    return np.append(out, out[0])


def hem(deg):
    """How near the floor the cloth comes at a bearing: a hand from it at three places."""
    a = np.radians(np.asarray(deg, float))
    long = sum(np.exp((np.cos(a - np.radians(at)) - 1.0) * tight) * deep for at, tight, deep in ((14.0, 11.0, 0.42), (128.0, 9.0, 0.40), (236.0, 13.0, 0.44)))
    return 0.545 - long + 0.022 * np.sin(5.0 * a + 0.8) + 0.014 * np.sin(11.0 * a)


def stone_place(p):
    p = np.asarray(p, float)
    big = CORNER / 0.405
    return np.stack([p[:, 0] * big, (p[:, 1] - 0.004) / (RAW_STONE - 0.004) * TOP, p[:, 2] * big], 1)


BEARINGS, HEIGHTS, REACH = 72, 14, 0.42  # the cloth's outline is measured so finely, up to so far over the stone (metres)


@lru_cache(maxsize=1)
def _outline():
    """How far out the cloth stands at each bearing and height near its foot, its folds smoothed away."""
    from scipy.ndimage import gaussian_filter
    q = _seated(PIECES.whole('robe')[0])
    r, a, h = _round(q)
    out = np.zeros((HEIGHTS, BEARINGS))
    for i in range(HEIGHTS):
        on = np.abs(h - max(0.012, REACH * i / (HEIGHTS - 1))) < 0.018
        at = (a[on] / (360.0 / BEARINGS)).astype(int) % BEARINGS
        for b in range(BEARINGS):
            near = np.minimum(np.abs(at - b), BEARINGS - np.abs(at - b)) <= 1
            out[i, b] = np.percentile(r[on][near], 90) if near.any() else np.nan
        out[i] = np.where(np.isnan(out[i]), np.nanmean(out[i]), out[i])
    return gaussian_filter(out, (1.0, 2.6), mode=('nearest', 'wrap'))


AXIS = np.array([0.0, 0.0, -0.03])


def _seated(p):
    """The cloth as generated, in metres, sat on the stone: its lap goes on too far, and its knees are not where knees are."""
    p = np.asarray(p, float)
    q = np.stack([p[:, 0] * CLOTH, (p[:, 1] - LAP) * CLOTH + TOP, p[:, 2] * CLOTH], 1)
    lap = smooth(0.02, 0.26, q[:, 2]) * smooth(1.62, 1.36, q[:, 1])
    q[:, 2] += 0.13 * lap
    for s, to, y in ((1.0, np.array([0.055, -0.10, 0.05]), 1.36), (-1.0, np.array([0.030, 0.075, -0.02]), 1.36)):
        near = np.exp(-(((q[:, 0] - s * 0.23) / 0.17) ** 2 + ((q[:, 1] - y) / 0.22) ** 2)) * lap
        q += near[:, None] * to
    return q


def _round(q):
    d = q - AXIS
    return np.hypot(d[:, 0], d[:, 2]), np.degrees(np.arctan2(d[:, 0], d[:, 2])) % 360.0, q[:, 1] - TOP


def _at(table, a, h):
    x, y = a / (360.0 / BEARINGS), np.clip(h / REACH, 0.0, 1.0) * (HEIGHTS - 1)
    i, j = np.floor(y).astype(int), np.floor(x).astype(int)
    i = np.minimum(i, HEIGHTS - 2)
    u, v = y - i, x - j
    g = lambda m, n: table[m, n % BEARINGS]  # noqa: E731
    return (g(i, j) * (1 - v) + g(i, j + 1) * v) * (1 - u) + (g(i + 1, j) * (1 - v) + g(i + 1, j + 1) * v) * u


def robe_place(p):
    """The cloth: from the lap up as it sits; its foot led out over the rim and let down the stone's sides, its folds kept."""
    p = np.asarray(p, float)
    q = _seated(p)
    r, a, h = _round(q)
    low = h < REACH
    if not low.any():
        return q
    r, a, h = r[low], a[low], np.maximum(h[low], 0.0)
    t = 1.0 - h / REACH  # nought where it begins to be led out, one at its hem
    out, stand = way_all(a), _at(_outline(), a, np.full(len(a), REACH))
    rim = edge(a) + 0.046
    down = np.maximum(TOP + 0.030 - hem(a), 0.05)
    slant = np.hypot(rim - stand, REACH - 0.030)
    long = slant + down
    s = REACH * t + (long - REACH) * t ** 2.2

    def line(s):
        on = np.clip(s / slant, 0.0, 1.0)
        over_ = np.maximum(s - slant, 0.0)
        return np.stack([stand + (rim - stand) * on + 0.018 * over_ / 0.6, TOP + REACH + (0.030 - REACH) * on - over_], 1)
    mid, ahead = sum(line(s + d) for d in (-0.09, -0.045, 0.0, 0.045, 0.09)) / 5.0, line(s + 0.05) - line(s - 0.05)
    soft = smooth(0.0, 0.25, t)[:, None]
    mid = line(s) + (mid - line(s)) * soft
    n = np.stack([-ahead[:, 1], ahead[:, 0]], 1)
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-6)
    off = r - _at(_outline(), a, h)
    inside = smooth(0.985, 0.999, t) * smooth(-0.035, -0.10, off)  # (what is under the cloth goes into the stone; a fold never does)
    lies = smooth(0.35, 0.75, t)
    fold = np.where(off < 0.0, off * (1.0 - lies) + lies * -0.020 * np.tanh(-off / 0.03), off)
    off = fold * (1.0 - inside) + off * inside
    n = n * smooth(0.0, 0.3, t)[:, None] + np.array([1.0, 0.0]) * (1.0 - smooth(0.0, 0.3, t)[:, None])
    at = mid + n * off[:, None]
    q[low] = AXIS * [1.0, 0.0, 1.0] * (1.0 - smooth(0.0, 0.6, t))[:, None] + out * at[:, :1] + np.array([0.0, 1.0, 0.0]) * at[:, 1:]
    return q


def way_all(deg):
    a = np.radians(deg)
    return np.stack([np.sin(a), np.zeros(len(a)), np.cos(a)], 1)


def mitre_place(p):
    p = np.asarray(p, float)
    wide = MITRE_TALL * 1.75
    shape = np.interp(p[:, 1], [0.08, 0.20, 0.42, 0.70, 0.90, 1.0], [0.96, 1.10, 1.16, 0.98, 0.72, 0.50])  # (it was made blunt: a mitre comes to a point)
    q = np.stack([p[:, 0] * wide * shape, (p[:, 1] - 0.080) / 0.920 * MITRE_TALL, p[:, 2] * wide * 0.95], 1)
    a = np.radians(-3.0)  # it leans back a little
    return np.stack([q[:, 0], q[:, 1] * np.cos(a) - q[:, 2] * np.sin(a), q[:, 1] * np.sin(a) + q[:, 2] * np.cos(a)], 1) + [0.0, MITRE_FOOT, CROWN[2]]


FOLD_ROLL = 0.875  # the height of the middle of the roll it was hung over, as generated
_ARM_LINE = np.array([SHOULDER, SHOULDER + [-0.13, 0.015, 0.10], SHOULDER + [-0.20, -0.045, 0.24], GRIP])


def arm_line(t):
    """The fold's line from the shoulder (0) to the knot (1)."""
    t = np.clip(np.asarray(t, float), 0.0, 1.0)[..., None]
    a, b, c, d = _ARM_LINE
    u = 1.0 - t
    return a * u ** 3 + 3 * b * u ** 2 * t + 3 * c * u * t ** 2 + d * t ** 3


def _arm_frame(t):
    d = arm_line(np.clip(t + 0.02, 0, 1)) - arm_line(np.clip(t - 0.02, 0, 1))
    d /= np.linalg.norm(d, axis=-1, keepdims=True)
    side = np.cross(np.array([0.0, 1.0, 0.0]), d)
    side /= np.linalg.norm(side, axis=-1, keepdims=True)
    return d, side


FOLD_LONG, FOLD_WIDE, FOLD_DEEP = 0.72, 0.80, 0.80  # its knot's middle, as generated; metres to one across; metres to one of what hangs


def fold_place(p):
    """The fold: its roll laid along the line to the knot, and what hangs of it hangs plumb, shorter toward the body."""
    p = np.asarray(p, float)
    t = (p[:, 2] - 0.02) / (FOLD_LONG - 0.02)
    d, side = _arm_frame(np.clip(t, 0.0, 1.0))
    past = np.maximum(t - 1.0, 0.0) * (FOLD_LONG - 0.02) * 0.9
    h = p[:, 1] - FOLD_ROLL
    hangs = np.where(h < 0.0, h * FOLD_DEEP * (0.62 + 0.32 * smooth(0.1, 0.8, t)), h * 0.80)
    knot = smooth(0.90, 0.97, t)
    hangs = np.where(h < 0.0, hangs * (1.0 - knot) + h * 0.80 * knot, hangs)
    wide = FOLD_WIDE * (1.05 + 0.25 * smooth(0.5, 0.0, t))
    q = arm_line(t) + d * past[:, None] + side * (p[:, 0] * wide)[:, None]
    q[:, 1] += hangs
    return q


def sceptre_place(p):
    p = np.asarray(p, float)
    head = smooth(0.70, 0.80, p[:, 1])
    wide = ROD_LONG * (1.05 + 0.10 * head)
    return np.stack([p[:, 0] * wide + GRIP[0], p[:, 1] * ROD_LONG + ROD_FOOT, p[:, 2] * wide + GRIP[2] + 0.055], 1)


# -- the bones ----------------------------------------------------------------------------------------------------------------------------------------


def hem_bones(k):
    return [f'hem{k}a', f'hem{k}b']


def hem_line(k):
    """The joints of a hem's chain: on the rim, half way down, at its end."""
    a = 360.0 * k / HEMS
    r, end = float(edge(a)), float(hem(a))
    top = TOP + 0.03
    return np.array([way(a) * (r + 0.046) + [0, top, 0], way(a) * (r + 0.054) + [0, top - 0.42 * (top - end), 0], way(a) * (r + 0.064) + [0, end, 0]])


DRAPES = [f'drape{k}{c}' for k in range(3) for c in 'ab']
DRAPE_AT = (0.22, 0.52, 0.80)  # how far along the fold each hangs


def drape_line(k):
    top = arm_line(DRAPE_AT[k]) - [0.0, 0.10, 0.0]
    deep = 0.875 * FOLD_DEEP * (0.62 + 0.32 * float(smooth(0.1, 0.8, DRAPE_AT[k])))
    return np.array([top, top - [0.0, 0.48 * (deep - 0.10), 0.0], top - [0.0, deep - 0.12, 0.0]])


def bones(sk):
    sk.bone('root', None, (0.0, 0.0, 0.0))
    sk.bone('stone', 'root', (0.0, 0.02, 0.0), (0.0, TOP, 0.0))
    sk.bone('seat', 'stone', (0.0, 0.86, 0.0))
    up = 'seat'
    for n, at in zip(SPINE, SPINE_AT):
        sk.bone(n, up, tuple(at))
        up = n
    sk.bone('head', up, tuple(NECK))
    sk.bone('mitre1', 'head', tuple(CROWN))
    sk.bone('mitre2', 'mitre1', tuple(CROWN + [0.0, 0.40, 0.0]), tuple(CROWN + [0.0, 0.84, 0.03]))
    sk.bone('nimbus', 'head', tuple(CROWN + [0.0, 0.02, -0.10]), tuple(CROWN + [0.0, 0.42, -0.10]))
    for n, a in CAPES.items():
        sk.bone(n, 'spine6', tuple(way(a) * [0.20, 0.0, 0.17] + [0.0, 1.78, -0.10]), tuple(way(a) * [0.29, 0.0, 0.25] + [0.0, 1.60, -0.12]))
    for s, at in KNEE.items():
        sk.bone('knee' + s, 'seat', tuple(at), tuple(at + [0.0, -0.40, 0.06]))
    up = 'spine4'
    for n, t in zip(ARM, (0.0, 0.33, 0.66, 0.95)):
        sk.bone(n, up, tuple(arm_line(t)), **({'tail': tuple(arm_line(1.0) + 0.06 * _arm_frame(1.0)[0])} if n == 'knot' else {}))
        up = n
    sk.bone('sceptre', 'knot', tuple(GRIP + [0.0, 0.0, 0.055]), (GRIP[0], ROD_FOOT + ROD_LONG, GRIP[2] + 0.055))
    for k in range(3):
        line = drape_line(k)
        sk.bone(f'drape{k}a', ARM[k], tuple(line[0]))
        sk.bone(f'drape{k}b', f'drape{k}a', tuple(line[1]), tuple(line[2]))
    for k in range(HEMS):
        line = hem_line(k)
        a, b = hem_bones(k)
        sk.bone(a, 'stone', tuple(line[0]))
        sk.bone(b, a, tuple(line[1]), tuple(line[2]))
    return sk


# -- what carries each point --------------------------------------------------------------------------------------------------------------------------


def robe_shares(p):
    raw = np.asarray(p, float)
    q = robe_place(raw)
    seated = _seated(raw)
    y = q[:, 1]
    out = {}
    # the hem: by bearing, between the two chains it is between
    r, a, h = _round(seated)
    t = np.clip(1.0 - h / REACH, 0.0, 1.0)
    lies = smooth(0.40, 0.72, t)
    x = a / (360.0 / HEMS)
    for k in range(HEMS):
        d = np.abs((x - k + HEMS / 2) % HEMS - HEMS / 2)
        round_ = smooth(1.0, 0.0, d)
        top, end = TOP + 0.03, float(hem(360.0 * k / HEMS))
        lower = smooth(top - 0.18 * (top - end), top - 0.75 * (top - end), y)
        out[f'hem{k}a'] = lies * round_ * (1.0 - lower)
        out[f'hem{k}b'] = lies * round_ * lower
    left = 1.0 - lies
    # the trunk, up the spine
    levels = np.concatenate([[0.98], SPINE_AT[:, 1], [NECK[1]]])
    up = np.interp(y, np.concatenate([[TOP], levels]), np.arange(len(levels) + 1.0))
    chain = shells.steps(up, ['seat', *SPINE, 'head'], 0.5)
    hood = smooth(0.795, 0.845, raw[:, 1])  # (the hood is the head's, its cape the shoulders')
    front = smooth(-0.02, 0.05, raw[:, 2]) * smooth(0.115, 0.085, np.abs(raw[:, 0])) * smooth(0.74, 0.82, raw[:, 1])
    hood = np.maximum(hood, front)
    for n in chain:
        chain[n] = chain[n] * (1.0 - hood)
    chain['spine6'] = chain['spine6'] + chain['head'] + 0.0
    chain['head'] = hood
    cape = smooth(0.665, 0.70, raw[:, 1]) * smooth(0.835, 0.765, raw[:, 1]) * (1.0 - hood)
    b = np.degrees(np.arctan2(raw[:, 0], raw[:, 2] + 0.045)) % 360.0
    outside = _on_cape(raw)
    for n, at in CAPES.items():
        d = np.abs((b - at + 180.0) % 360.0 - 180.0) / 90.0
        out[n] = left * cape * outside * smooth(1.0, 0.0, d) * 0.85
    left = left - sum(out[n] for n in CAPES)
    # the knees
    for s, at in KNEE.items():
        d = np.linalg.norm((q - at) / [0.21, 0.34, 0.26], axis=1)
        out['knee' + s] = left * smooth(1.0, 0.15, d) * 0.9 * smooth(1.60, 1.45, y)
    left = left - out['kneeL'] - out['kneeR']
    for n, v in chain.items():
        out[n] = left * v
    return out


def _on_cape(raw):
    """Whether a point is on the hood's cape, that lies over the shoulders, and not on the cloak under it: the outermost cloth there."""
    r = np.hypot(raw[:, 0] / 1.0, (raw[:, 2] + 0.045) / 0.9)
    return smooth(0.085, 0.115, r)


def mitre_shares(p):
    y = np.asarray(p, float)[:, 1]
    up = smooth(0.38, 0.66, y)
    return {'mitre1': 1.0 - up, 'mitre2': up}


def fold_shares(p):
    p = np.asarray(p, float)
    t = np.clip((p[:, 2] - 0.02) / (FOLD_LONG - 0.02), 0.0, 1.05)
    out = shells.steps(np.interp(t, [0.0, 0.33, 0.66, 0.93, 1.05], [0.0, 1.0, 2.0, 3.0, 4.0]), ARM, 0.45)
    knot = smooth(0.90, 0.96, t)
    down = smooth(FOLD_ROLL - 0.05, FOLD_ROLL - 0.28, p[:, 1]) * (1.0 - knot)
    at = np.array(DRAPE_AT)
    x = np.interp(t, at, np.arange(3.0))
    given = {}
    for k in range(3):
        near = np.clip(1.0 - np.abs(x - k), 0.0, 1.0)
        low = smooth(0.55, 0.32, p[:, 1])
        given[f'drape{k}a'], given[f'drape{k}b'] = down * near * (1.0 - low), down * near * low
    for n in ARM:
        out[n] = out[n] * (1.0 - down)
    root = smooth(0.10, 0.0, t)  # (its end inside the body goes with the shoulder)
    out = {**{n: v * (1.0 - root) for n, v in out.items()}, **{n: v * (1.0 - root) for n, v in given.items()}}
    out['spine4'] = root
    return out


ONE = lambda bone: lambda p: {bone: np.ones(len(p))}  # noqa: E731
LAID = shells.Laid(PIECES, [
    shells.Shell('stone', 'stone', stone_place, ONE('stone')), shells.Shell('robe', 'robe', robe_place, robe_shares),
    shells.Shell('mitre', 'mitre', mitre_place, mitre_shares), shells.Shell('fold', 'fold', fold_place, fold_shares),
    shells.Shell('sceptre', 'sceptre', sceptre_place, ONE('sceptre')),
])
