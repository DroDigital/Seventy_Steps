"""
The Venusian man-lizard's snout (docs/creature_models/venusian_man_lizard.md: "a snout like a tapir's", which the tale gives to one of
them and the author to all, 2026-12-22): the ringed snout Tripo AI made alone (`snout p1`, build/eryx_snout). It came as a hollow sock
flared at its root, hanging down and curled forward at its lip. So it is read here as its outer skin alone, a girth for each place along
its middle line and each angle about it; that skin is laid along a line of the module's own, out of the flat face above the middle of the
mouth and drooping over it, and joined to the face before the body is meshed (venusian_man_lizard_body.py), so nose and face are one
skin. Three bones carry it. Left +x, faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import tripo
from tube_dress import _along, _frames, _project, _resample, _smooth

BONES = ('snout0', 'snout1', 'snout2')
ROOT, WAY, LONG, DROOP = (0.0, 1.922, 0.296), (0.0, -0.22, 1.0), 0.2, 72.0  # where it leaves the face, which way, how long, how far it turns down
SAMPLES = 72
# its middle line as Tripo made it (x is nought), from inside its flared root to its lip: height and depth, of a part a metre high
MIDDLE = np.array([[0.0, 0.93, 0.03], [0.0, 0.8, -0.03], [0.0, 0.62, -0.115], [0.0, 0.46, -0.15], [0.0, 0.32, -0.125], [0.0, 0.215, -0.045], [0.0, 0.155, 0.05],
                   [0.0, 0.125, 0.13]])
ROWS, TURNS = 40, 36  # its girth is read at so many places along it and angles about it


def girth(t):
    """How thick it is on the body: spread at its root into the face it grows from, even, a little less toward its lip (radius)."""
    t = np.clip(np.asarray(t, float), 0.0, 1.0)
    return 0.047 + 0.018 * (1.0 - t) ** 3 - 0.008 * t ** 2


def _curve():
    """Its rest line on the body."""
    way = np.asarray(WAY) / np.linalg.norm(WAY)
    a0 = np.arctan2(-way[1], way[2])
    s = np.linspace(0.0, 1.0, SAMPLES)
    a = a0 + np.radians(DROOP) * s ** 0.8
    d = np.stack([np.zeros(SAMPLES), -np.sin(a), np.cos(a)], 1)
    step = LONG / (SAMPLES - 1)
    return np.asarray(ROOT) + np.concatenate([[np.zeros(3)], np.cumsum(0.5 * (d[1:] + d[:-1]) * step, 0)])


LINE = _curve()
JOINTS = [LINE[int(round((SAMPLES - 1) * k / len(BONES)))] for k in range(len(BONES) + 1)]


def _placed(line, p):
    """Each point's place about a line: its share along it (past 1 beyond its end), its angle (radians, 0 up its front, + to its left) and
    its distance; past the end, about the end's own middle."""
    s = _project(line, p)
    long = float(np.linalg.norm(np.diff(line, axis=0), axis=1).sum())
    d, _, _ = _frames(line)
    k = np.clip(np.round(np.clip(s / long, 0.0, 1.0) * (len(line) - 1)).astype(int), 0, len(line) - 1)
    off = p - _along(line, np.clip(s, None, long))
    left = np.broadcast_to([1.0, 0.0, 0.0], off.shape)
    up = np.cross(d[k], left)  # (square to the line in the plane it bends in: its outer, upper side)
    return s / long, np.arctan2(off[:, 0], (off * up).sum(1)), np.linalg.norm(off, axis=1)


_READ = {}


def _source():
    return _READ.setdefault('body', tripo.Body('eryx_snout', 1.0)) if 'body' not in _READ else _READ['body']


def _skin():
    """Its outer skin as Tripo made it: the girth at each place along and angle about its middle line (ROWS + 1 past its lip, TURNS), its
    mean at each place, and that line."""
    if 'skin' not in _READ:
        line, _ = _resample(_smooth(_resample(MIDDLE, SAMPLES)[0], 6), SAMPLES)
        P = _source().P
        t, a, r = _placed(line, P)
        near = (r < 0.42) & (t >= 0.0)
        row = np.clip((t * ROWS).astype(int), 0, ROWS)
        col = np.floor((a + np.pi) / (2 * np.pi) * TURNS).astype(int) % TURNS
        R = np.zeros((ROWS + 1, TURNS))
        np.maximum.at(R, (row[near], col[near]), r[near])  # (the outermost: the sock's inside is behind it)
        for _ in range(6):  # (an angle nothing was read at: its neighbours')
            gap = R <= 0.0
            if not gap.any():
                break
            fill = np.max([np.roll(R, 1, 1), np.roll(R, -1, 1), np.vstack([R[:1], R[:-1]]), np.vstack([R[1:], R[-1:]])], 0)
            R[gap] = fill[gap]
        _READ['skin'] = (R, R[:ROWS].mean(1), line)
    return _READ['skin']


def _read(R, t, a):
    """The skin's girth between the places it was read at."""
    x = np.clip(t * ROWS - 0.5, 0.0, ROWS - 1.0)
    y = (a + np.pi) / (2 * np.pi) * TURNS - 0.5
    i, j = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = x - i, y - j
    i1 = np.minimum(i + 1, ROWS - 1)
    v = lambda p, q: R[p, q % TURNS]  # noqa: E731
    return (v(i, j) * (1 - fy) + v(i, j + 1) * fy) * (1 - fx) + (v(i1, j) * (1 - fy) + v(i1, j + 1) * fy) * fx


def field(p):
    """How far each point is outside the snout as it is laid on the body (negative inside)."""
    R, mean, _ = _skin()
    t, a, r = _placed(LINE, p)
    k = np.clip((np.clip(t, 0.0, 1.0) * ROWS - 0.5), 0, ROWS - 1)
    rel = _read(R, np.clip(t, 0.0, 1.0), a) / np.interp(k, np.arange(ROWS), mean)  # (its rings and folds, of its mean girth there)
    return r - girth(t) * rel - np.where(t < 0.0, t * LONG, 0.0)


def share(p):
    """How much of each point of the body is the snout's (0..1), and its share along it."""
    t, _, r = _placed(LINE, p)
    from region_skin import smooth
    return smooth(0.02, 0.2, t) * smooth(girth(t) * 1.9, girth(t) * 1.35, r), np.clip(t, 0.0, 1.0)


def colour(p):
    """Tripo's colour for points on the laid snout: read where its own skin is at that place and angle."""
    R, mean, line = _skin()
    t, a, _ = _placed(LINE, p)
    t = np.clip(t, 0.0, 1.0)
    d, _, _ = _frames(line)
    k = np.clip(np.round(t * (SAMPLES - 1)).astype(int), 0, SAMPLES - 1)
    up = np.cross(d[k], [1.0, 0.0, 0.0])
    r = _read(R, t, a)
    out = np.outer(np.ones(len(p)), [1.0, 0.0, 0.0]) * np.sin(a)[:, None] + up * np.cos(a)[:, None]
    return _source().colour(line[k] + out * r[:, None])


def add(sk):
    for i, b in enumerate(BONES):
        sk.bone(b, 'head' if i == 0 else BONES[i - 1], tuple(JOINTS[i]), tuple(JOINTS[i + 1]), kin=('head', 'jaw'))


def weigh(names, w, p):
    """The shaped body's weights `w`, the snout's given to its three bones (each shared with the next about their joint)."""
    s, t = share(p)
    x = t * len(BONES)
    give = np.zeros((len(p), len(BONES)))
    for i in range(len(BONES)):
        give[:, i] = np.clip(1.0 - np.abs(x - (i + 0.5)), 0.0, 1.0)
    give[x > len(BONES) - 0.5] = [0.0, 0.0, 1.0]
    low = x < 0.5
    give[low, 0] = 0.5 + x[low]
    rest = 1.0 - give.sum(1)
    out = w * (1.0 - s)[:, None]
    for i, b in enumerate(BONES):
        out[:, names.index(b)] += s * give[:, i]
    out[:, names.index('head')] += s * np.maximum(rest, 0.0)
    return out


def capsules():
    return [(b, JOINTS[i], JOINTS[i + 1], float(girth((i + 0.5) / len(BONES)))) for i, b in enumerate(BONES)]
