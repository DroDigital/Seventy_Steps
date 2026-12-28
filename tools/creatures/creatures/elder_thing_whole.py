"""
Where the Elder Thing's pieces stand on it, and what bones carry them (docs/creature_models/elder_thing.md, "Rebuilt from its two originals"; 2026-12-27).
The barrel, the neck and the crown are one each, five-sided of themselves; the rest are laid five times round: on the ridges an arm, a leg and an eye on its
stalk, in the furrows a wing of three leaves on the wing's three struts, a mouth-tube over the neck and a reddish tube under the barrel; and each arm's five
tendrils end in five again. The skeleton is
elder_thing.py's and was here first: every piece is laid along its bones as the old body's were. Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

from functools import lru_cache
from math import cos, radians, sin

import numpy as np
from scipy.spatial import cKDTree

from elder_thing_pieces import HIGH, MIDDLE, PIECES, SHIN, UPPER, sole
from elder_thing_ways import FURROWS, RIDGES, Path, about
from shells import Laid, Shell, smooth, steps

CORE = (('base', 0.64), ('belly', 1.12), ('chest', 1.56), ('neck', 1.94), ('head', 2.16))


def core(y):
    """What of the trunk carries what is at a height."""
    y = np.asarray(y, float)
    out = {}
    for i, (name, at) in enumerate(CORE):
        up = smooth(CORE[i - 1][1], at, y) if i else np.ones(len(y))
        over = smooth(at, CORE[i + 1][1], y) if i < len(CORE) - 1 else np.zeros(len(y))
        out[name] = up * (1.0 - over)
    return out


# -- an arm ------------------------------------------------------------------------------------------------------------------------------------------

ARM_ROOT, ARM_FAN = np.array([-0.095, 1.370, 0.235]), radians(46.0)  # where it leaves the first body's barrel, and which way its five tendrils fan from there
ARM_OUT, ARM_AT = 0.385, 1.44  # and where that is on a ridge
ARM_LONG, ARM_WIDE, ARM_RISE = 1.20, 1.05, 0.25  # how much longer and wider it is laid than it was made, and how much less it droops


def _arm_out(p):
    """An arm's points from its root, and how far along its fan each is."""
    d = np.asarray(p, float) * HIGH - ARM_ROOT
    return d, d[:, 2] * cos(ARM_FAN) - d[:, 0] * sin(ARM_FAN)


def _on_ridge(p, k):
    hand = -1.0 if k in (1, 2) else 1.0  # (its left arms are its right ones the other way about)
    d, along = _arm_out(p)
    across = hand * ARM_WIDE * (d[:, 0] * cos(ARM_FAN) + d[:, 2] * sin(ARM_FAN))
    return about(RIDGES[k], ARM_OUT + ARM_LONG * along, ARM_AT + ARM_WIDE * d[:, 1] + ARM_RISE * along, across)


def _arm_shares(p, k):
    x = np.interp(ARM_OUT + ARM_LONG * _arm_out(p)[1], [0.30, 0.36, 0.56, 0.78, 1.13], [0.0, 1.0, 2.0, 3.0, 4.0])
    return steps(x, ['chest', f'armStalk{k}', f'armBranch{k}', f'armTips{k}'])


def arm(k):
    return Shell(f'arm{k}', 'arm', lambda p: _on_ridge(p, k), lambda p: _arm_shares(p, k))


# Each of its five ends in five in turn, "giving each stalk a total of 25 tentacles": where the five end on the first body, which way each is going there, and
# how far about its own way the small one is turned.
TIPS = (
    ((-0.545, 1.171, 0.326), (-0.92, -0.35, 0.18), 0.25), ((-0.410, 1.208, 0.601), (-0.72, -0.40, 0.56), -0.3),
    ((-0.393, 1.092, 0.484), (-0.50, -0.70, 0.50), 0.35), ((-0.149, 1.145, 0.491), (0.15, -0.66, 0.74), -0.35),
    ((-0.320, 1.392, 0.475), (-0.52, 0.26, 0.81), 0.1),
)


def _sprung(p, i):
    """Where on the first body the points of the small arm at the end of tendril `i` are."""
    at, way, turn = (np.asarray(v, float) for v in TIPS[i])
    way = way / np.linalg.norm(way)
    side = np.cross([0.0, 1.0, 0.0], way)
    side /= np.linalg.norm(side)
    over = np.cross(way, side)
    d, along = _arm_out(p)
    thick = np.interp(along, [0.0, 0.10, 0.24, 0.48], [0.13, 0.27, 0.42, 0.50])
    a, b = (d[:, 0] * cos(ARM_FAN) + d[:, 2] * sin(ARM_FAN)) * thick, (d[:, 1] + 0.42 * along) * thick
    a, b = a * np.cos(turn) - b * np.sin(turn), a * np.sin(turn) + b * np.cos(turn)
    return (at + np.outer(0.46 * along - 0.030, way) + np.outer(a, side) + np.outer(b, over)) / HIGH


def sprig(k, i):
    return Shell(f'sprig{k}_{i}', 'sprig', lambda p: _on_ridge(_sprung(p, i), k), lambda p: _arm_shares(_sprung(p, i), k))


# -- a wing ------------------------------------------------------------------------------------------------------------------------------------------

STRUTS = {  # which leaf stands on a strut, from where to where (out, up), which way about, and how far to a side of its fellows
    'top': ('upper', UPPER, (0.27, 1.62), (0.92, 1.950), 1.0, 0.014),
    'mid': ('middle', MIDDLE, (0.27, 1.50), (1.00, 1.545), 1.0, 0.0),
    'low': ('middle', MIDDLE, (0.28, 1.38), (0.88, 1.135), -1.0, -0.014),
}
FLAT, BROAD = 0.55, 1.22  # how much of a leaf's own bend it keeps; and how much broader it is laid, so that the three close into one fan


def _on_strut(p, strut):
    _, leaf, root, tip, hand, _ = STRUTS[strut]
    d = np.asarray(p, float) * HIGH - leaf.stem
    a, w, n = leaf.ways
    way = np.subtract(tip, root)
    size = float(np.linalg.norm(way)) / leaf.long
    way = way / np.linalg.norm(way)
    along, across = d @ a * size, d @ w * size * hand * BROAD
    return along, root[0] + along * way[0] - across * way[1], root[1] + along * way[1] + across * way[0], d @ n * FLAT


def leaf(k, strut):
    kind, _, _, _, _, aside = STRUTS[strut]

    def place(p):
        _, r, y, out = _on_strut(p, strut)
        return about(FURROWS[k], r, y, out + aside)

    def shares(p):
        along, r, _, _ = _on_strut(p, strut)
        if strut == 'top':
            return steps(np.interp(r, [0.27, 0.50, 0.72, 0.94], [0.0, 1.0, 2.0, 3.0]), [f'wingRoot{k}', f'wingMid{k}', f'wingTip{k}'])
        own = smooth(-0.03, 0.24, along)
        return {f'wingRoot{k}': 1.0 - own, f'wingRib{"A" if strut == "mid" else "B"}{k}': own}
    return Shell(f'wing{k}_{strut}', kind, place, shares)


# -- a leg -------------------------------------------------------------------------------------------------------------------------------------------

LEG = Path((0.110, 0.620), (0.275, 0.505), (0.41, 0.34), (0.485, 0.155), (0.555, 0.040), (0.74, 0.016))
JOINTS = [LEG.of(0.16, 0.64), LEG.of(0.36, 0.44), LEG.of(0.48, 0.16), LEG.of(0.545, 0.05)]  # hip, knee, ankle, paddle


HIP, ANKLE = SHIN.of(0.185, 0.135), SHIN.of(0.587, 0.042)  # what of it is laid from the barrel to the foot


def _shares(k, down):
    x = np.interp(down, [-0.10, *JOINTS, LEG.long], [0.0, 1.0, 2.0, 3.0, 4.0, 5.0])
    return steps(x, ['base', f'footHip{k}', f'footKnee{k}', f'footAnkle{k}', f'footPaddle{k}'])


def _down_shank(p):
    """How far down the leg each point is, how far across it and how far over its middle: seven inches thick at the barrel, two and a half at the foot, where
    it closes about the web's small end."""
    q = np.asarray(p, float) * HIGH
    s, over = SHIN.on(-q[:, 2], q[:, 1])
    t = (s - HIP) / (ANKLE - HIP)
    thick = np.interp(t, [0.0, 0.45, 1.0], [1.36, 1.02, 0.74]) * np.sqrt(np.clip((1.02 - t) / 0.09, 0.0, 1.0)) ** 0.8
    return np.interp(t, [-0.2, 0.0, 1.0], [-0.12, 0.02, JOINTS[2] + 0.030]) + np.minimum(t + 0.2, 0.0), (q[:, 0] - 0.009) * thick, over * thick


def shank(k):
    def place(p):
        down, across, over = _down_shank(p)
        return about(RIDGES[k], *LEG.off(down, over), across)
    return Shell(f'shank{k}', 'shank', place, lambda p: _shares(k, _down_shank(p)[0]))


def _down_foot(p):
    q = np.asarray(p, float) * HIGH
    s = q[:, 2]
    down = np.interp(s, [0.40, 0.48, 0.62, 0.76, 0.93], [JOINTS[2] - 0.012, JOINTS[3] - 0.020, JOINTS[3] + 0.125, JOINTS[3] + 0.185, JOINTS[3] + 0.232])
    wide = np.interp(s, [0.40, 0.48, 0.60, 0.66, 0.93], [0.26, 0.40, 0.60, 0.72, 0.72])
    return down, (q[:, 0] - np.interp(s, [0.40, 0.92], [-0.018, -0.035])) * wide, (q[:, 1] - sole(s)) * np.interp(s, [0.40, 0.50, 0.62], [0.42, 0.62, 0.74])


def foot(k):
    def place(p):
        down, across, over = _down_foot(p)
        r, y = LEG.off(down, over)
        return about(RIDGES[k], r, np.maximum(y, 0.0), across)  # (its sole is flat on the ground)
    return Shell(f'foot{k}', 'foot', place, lambda p: _shares(k, _down_foot(p)[0]))


# -- the eyes and the mouths -------------------------------------------------------------------------------------------------------------------------

STALK = Path((0.262, 2.180), (0.325, 2.252), (0.380, 2.318))
LOOK = radians(8.0)  # how far up an eye looks


def stalk(k):
    def at(p):
        q = np.asarray(p, float) * HIGH
        t = (q[:, 1] - 2.215) / 0.165
        return q, t

    def place(p):
        q, t = at(p)
        r, y = STALK.off(t * STALK.long, (np.interp(t, [0.0, 1.0], [0.119, 0.112]) - q[:, 2]) * 0.62)
        return about(RIDGES[k], r, y, (q[:, 0] + 0.007) * 0.62)
    return Shell(f'stalk{k}', 'stalk', place, lambda p: steps(np.interp(at(p)[1], [-0.1, 0.10, 1.1], [0.4, 1.0, 2.0]), ['head', f'eyeStalk{k}']))


def globe(k):
    def place(p):
        p = np.asarray(p, float)
        r, y = 0.380 + 0.022, 2.318 + 0.024
        return about(RIDGES[k], r + p[:, 2] * cos(LOOK) - p[:, 1] * sin(LOOK), y + p[:, 2] * sin(LOOK) + p[:, 1] * cos(LOOK), p[:, 0])
    return Shell(f'globe{k}', 'globe', place, lambda p: {f'eyeStalk{k}': np.ones(len(p))})


MOUTH = Path((0.115, 2.165), (0.215, 2.135), (0.288, 2.030))
UNDER = Path((0.130, 0.560), (0.250, 0.455), (0.305, 0.245))


def tube(name, k, path, size, shares):
    def at(p):
        q = np.asarray(p, float) * HIGH + [0.017, 0.0, 0.0]  # (its own middle)
        return q, (1.925 - q[:, 1]) / 0.177

    def place(p):
        q, t = at(p)
        r, y = path.off(t * path.long, (q[:, 2] - 0.120) * size)  # its open side is up and out
        return about(FURROWS[k], r, y, q[:, 0] * size)
    return Shell(name, 'tube', place, lambda p: shares(at(p)[1]))


def _mouth(t):
    own = smooth(-0.1, 0.4, t)
    return {'head': 1.0 - own, 'mouthRing': own}


def _sides(p):
    left = smooth(-0.03, 0.03, np.asarray(p, float)[:, 0])
    return {'ciliaL': left, 'ciliaR': 1.0 - left}


def _one(name, shares):
    return Shell(name, name, lambda p: np.asarray(p, float), shares)


def _by_height(p):
    return core(np.asarray(p, float)[:, 1])


def _beneath(p):
    """The "bulbous light-gray pseudo-neck" under the barrel, from which the legs go out: the neck again, on its head."""
    x, y, z = np.asarray(p, float).T
    return np.stack([0.86 * x, 0.645 - 0.62 * (y - 1.82), 0.86 * z], 1)


SHELLS = [
    _one('barrel', _by_height), _one('neck', _by_height), _one('crown', lambda p: {'head': np.ones(len(p))}), _one('cilia', _sides),
    Shell('pseudo', 'neck', _beneath, lambda p: {'base': np.ones(len(p))}),
    *(s(k) for s in (stalk, globe, arm, shank, foot) for k in range(5)),
    *(sprig(k, i) for k in range(5) for i in range(5)),
    *(leaf(k, strut) for k in range(5) for strut in STRUTS),
    *(tube(f'mouth{k}', k, MOUTH, 1.08, _mouth) for k in range(5)),
    *(tube(f'under{k}', k, UNDER, 0.95, lambda t: {'base': np.ones(len(t))}) for k in range(5)),
]
LAID = Laid(PIECES, SHELLS)


# -- its colours where the generator put them ------------------------------------------------------------------------------------------------------------


@lru_cache(maxsize=None)
def _cloud(kind):
    """A piece's skin, thick with points, and the colour of its original at each."""
    piece = PIECES.of[kind]
    if piece.made:
        P, _, R = PIECES.drawn(kind)
        R = R / HIGH
    else:
        P = R = PIECES.whole(kind)[0]
    raw = PIECES.raw(kind)
    return P, raw[2][cKDTree(raw[0]).query(R, workers=-1)[1]]


def colour(shell, points):
    """The original's colour at places on a laid shell."""
    P, rgb = _cloud(shell.kind)
    d, i = cKDTree(shell.place(P)).query(points, k=4, workers=-1)
    w = 1.0 / (d + 0.001)
    return (rgb[i] * (w / w.sum(1, keepdims=True))[:, :, None]).sum(1)


def tip(k):
    """Where an arm's longest tendril ends."""
    P = np.concatenate([s.place(PIECES.whole('arm')[0]) for s in SHELLS if s.name.startswith(f'sprig{k}_')])
    out = np.hypot(P[:, 0], P[:, 2])
    return P[np.argsort(-out)[:12]].mean(0)
