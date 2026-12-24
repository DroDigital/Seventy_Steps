"""
Azathoth's bones, and where each of his pieces lies on them (docs/creature_models/azathoth.md). A sprawl of domes thirty metres across, low before
and heaped behind; on it, tipped toward whoever stands before him, a second and smaller sprawl whose hollow is the whirl; four great domes, eight
mouths and twelve ropes. Every lobe is a bone that swells, and round the edge twelve more, on the floor. A bearing is degrees from +z toward +x,
his left. Metres.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import azathoth_pieces as pieces
from azathoth_pieces import smooth

WIDE, HIGH = 8.5, 11.4  # metres to one of the sprawl as generated, across and up
CORE = np.array([0.0, 3.0, -1.0])
CROWN = np.array([0.0, 9.4, -3.0])  # the middle of the second sprawl's underside
TIP, TURNED = 49.0, 100.0  # how far it is tipped toward +z, and how it is turned on the first, so that no two lobes stand alike
CROWN_WIDE, CROWN_HIGH, CROWN_DEEP = 4.9, 6.6, 6.5  # its size, and how far its underside is let down into the heap behind
HOLLOW = np.array([0.0, 0.22, 0.0])  # the bottom of the hollow, in the piece as generated
WHIRL_R = 4.3  # metres from its middle to where the whirl is lost among the lobes

LOBE = [f'lobe{i}' for i in range(17)]
RIM = [f'rim{i}' for i in range(12)]
KNOB = [f'knob{i}' for i in range(9)]
DOMES = (  # where, how large (the ball's own half), which way its top looks, what it lies on
    ((8.4, 4.6, 1.4), 4.3, (0.80, 1.0, 0.35), 'core'), ((-8.0, 5.4, -2.6), 5.0, (-0.85, 1.0, 0.05), 'core'),
    ((2.0, 10.4, -10.2), 5.4, (0.20, 1.0, -0.95), 'crown'), ((-2.6, 2.0, 8.0), 3.1, (-0.25, 1.0, 0.45), 'core'))
FLAT = 0.86  # and how much lower it lies than it is broad
MOUTHS = (  # bearing, height, how large, how it is rolled, how it looks up
    (-33.0, 3.1, 6.2, 8.0, 10.0), (7.0, 3.68, 7.2, -5.0, 12.0), (46.0, 3.0, 5.8, 11.0, 8.0), (92.0, 3.9, 5.8, -9.0, 8.0),
    (138.0, 4.6, 6.4, 6.0, 12.0), (186.0, 5.0, 6.0, -7.0, 10.0), (234.0, 4.4, 6.2, 9.0, 12.0), (289.0, 3.8, 5.8, -11.0, 8.0))
ROPES, LINKS = 12, 8
LOW = (24.0, 70.0, 115.0, 162.0, 213.0, 262.0, 334.0)  # the bearings of the seven that lie out over him and the floor
HIGH_AT = (-115.0, -62.0, 62.0, 118.0, 180.0)  # and where on the second sprawl's ring the five stand that rise (0: its front)
ROPE_LONG = (15.0, 17.0, 16.0, 17.5, 17.0, 16.5, 15.5, 16.0, 15.0, 15.5, 16.5, 17.5)
ROPE_GIRTH = (0.80, 0.86, 0.78, 0.92, 0.84, 0.80, 0.76, 0.82, 0.74, 0.78, 0.84, 0.90)  # half its thickness at the root


def way(deg):
    a = np.radians(deg)
    return np.array([np.sin(a), 0.0, np.cos(a)])


def about(deg):
    """The turn that takes +z to a bearing, as a matrix (rows for points: p @ m)."""
    a = np.radians(deg)
    return np.array([[np.cos(a), 0.0, -np.sin(a)], [0.0, 1.0, 0.0], [np.sin(a), 0.0, np.cos(a)]])


def rolled(deg):
    a = np.radians(deg)
    return np.array([[np.cos(a), np.sin(a), 0.0], [-np.sin(a), np.cos(a), 0.0], [0.0, 0.0, 1.0]])


def tipped(deg):
    """What stood up leans toward +z."""
    a = np.radians(deg)
    return np.array([[1.0, 0.0, 0.0], [0.0, np.cos(a), np.sin(a)], [0.0, -np.sin(a), np.cos(a)]])


def standing(n):
    """The turn that takes +y to a direction, no more twisted than it must be (rows)."""
    n = np.asarray(n, float) / np.linalg.norm(n)
    x = np.cross([0.0, 0.0, 1.0] if abs(n[2]) < 0.9 else [0.0, 1.0, 0.0], n)
    x = np.cross(n, [0.0, 0.0, 1.0])
    x /= np.linalg.norm(x)
    return np.stack([x, n, np.cross(x, n)])


# -- where a point of a piece as generated lies ------------------------------------------------------------------------------------------------


def base_place(p):
    p = np.asarray(p, float)
    high = HIGH * (0.42 + 0.64 * smooth(1.35, -1.0, p[..., 2]))
    return np.stack([p[..., 0] * WIDE, p[..., 1] * high, p[..., 2] * WIDE - 0.6], -1)


_CROWN_M = about(TURNED) @ tipped(TIP)
AXIS = np.array([0.0, 1.0, 0.0]) @ _CROWN_M  # which way the hollow looks


def crown_place(p):
    p = np.asarray(p, float)
    r = np.hypot(p[..., 0], p[..., 2]) / 1.88
    under = smooth(0.10, 0.02, p[..., 1]) * np.sqrt(np.clip(1.0 - r * r, 0.0, 1.0))
    q = np.stack([p[..., 0] * CROWN_WIDE, p[..., 1] * CROWN_HIGH - CROWN_DEEP * under, p[..., 2] * CROWN_WIDE], -1)
    return q @ _CROWN_M + CROWN


def dome_place(k, p):
    at, r, n, _ = DOMES[k]
    q = (np.asarray(p, float) - [0.0, 0.42, 0.0]) * [1.0, FLAT, 1.0] * (r / 0.60) @ standing(n) + np.array(at)
    return np.stack([q[..., 0], np.maximum(q[..., 1], 0.12), q[..., 2]], -1)  # (its torn skirt lies on the floor, under him)


@lru_cache(maxsize=None)
def edge(bearing, y, share):
    """How far out he goes there, at that height: the outermost `share` (a hundredth) of his skin."""
    P = base_place(pieces.whole('mass')[0])
    d = way(bearing)
    near = (np.abs(P @ np.cross(d, [0.0, 1.0, 0.0])) < 1.2) & (np.abs(P[:, 1] - y) < 0.8) & (P @ d > 0)
    return float(np.percentile(P[near] @ d, share))


@lru_cache(maxsize=None)
def mouth_frame(k):
    bearing, y, big, roll, up = MOUTHS[k]
    m = rolled(roll) @ np.linalg.inv(tipped(up)) @ about(bearing)
    return way(bearing) * (edge(bearing, y, 82) - 0.10 * big) + [0.0, y, 0.0], m, big


def mouth_place(k, p):
    at, m, big = mouth_frame(k)
    return (np.asarray(p, float) - [0.0, 0.5, 0.0]) * big @ m + at


@lru_cache(maxsize=None)
def rope_line(k):
    """The joints of a rope as the skin is made: straight from its root."""
    if k < len(LOW):
        d = way(LOW[k])
        y = 5.4 if k else 4.6
        a = d * (edge(LOW[k], y, 70) - 1.6) + [0.0, y, 0.0]
        d = d * np.cos(np.radians(14.0)) - [0.0, np.sin(np.radians(14.0)), 0.0]
    else:
        phi = np.radians(HIGH_AT[k - len(LOW)] - TURNED)
        g = np.array([1.12 * np.sin(phi), 0.62, 1.12 * np.cos(phi)])
        a = crown_place(g)
        d = AXIS * 0.62 + (crown_place(g * [1.0, 0.0, 1.0] + [0, 0.62, 0]) - crown_place(np.array([0.0, 0.62, 0.0]))) / 9.0 + [0.0, 0.55, 0.0]
        d /= np.linalg.norm(d)
    return a + np.linspace(0.0, ROPE_LONG[k], LINKS + 1)[:, None] * d


def rope_place(k, p):
    p = np.asarray(p, float)
    line = rope_line(k)
    t = np.clip((pieces.ROPE_TOP - p[..., 1]) / (pieces.ROPE_TOP - pieces.ROPE_FOOT), 0.0, 1.0)
    off = (p[..., [0, 2]] - pieces.rope_axis(p[..., 1])) / 0.070
    d = (line[-1] - line[0]) / np.linalg.norm(line[-1] - line[0])
    side = np.cross(d, [0.0, 1.0, 0.0])
    side /= np.linalg.norm(side)
    up = np.cross(side, d)
    girth = ROPE_GIRTH[k] * (1.15 - 0.62 * t ** 1.2)
    return line[0] + t[..., None] * (line[-1] - line[0]) + girth[..., None] * (off[..., :1] * side + off[..., 1:] * up)


# -- the bones ---------------------------------------------------------------------------------------------------------------------------------


@lru_cache(maxsize=1)
def lobes():
    """The lobes of the first sprawl (its domes, then what lies between them), then its edge, as generated."""
    return pieces.tops(0.13, len(LOBE), 0.46, len(RIM))


@lru_cache(maxsize=1)
def knobs():
    return pieces.tops(0.16, len(KNOB), 0.66)


def mouth_bones(k):
    return [f'mouth_{k}', f'lip_{k}', f'jaw_{k}', f'throat_{k}']


MOUTH_JOINTS = {'mouth': (0.0, 0.5, -0.10), 'lip': (0.0, 0.72, 0.02), 'jaw': (0.0, 0.30, 0.02), 'throat': (0.0, 0.52, -0.02)}


def rope_bones(k):
    return [f'rope{k}_{i}' for i in range(LINKS)]


def rope_on(k):
    return 'core' if k < len(LOW) else 'crown'


def nearest_lobe(at):
    c = base_place(lobes()[:len(LOBE)])
    return LOBE[int(np.linalg.norm((c - at) * [1.0, 0.5, 1.0], axis=1).argmin())]


def bones(sk):
    sk.bone('root', None, (0.0, 0.0, 0.0))
    sk.bone('core', 'root', CORE, CROWN)
    sk.bone('crown', 'core', CROWN, CROWN + AXIS * 4.0)
    for n, g in zip(LOBE + RIM, lobes()):
        c = base_place(np.asarray(g))
        low = c * [1.0, 0.35, 1.0]
        sk.bone(n, 'core' if n in LOBE else 'root', low, c + [0.0, 0.05, 0.0])
    for n, g in zip(KNOB, knobs()):
        sk.bone(n, 'crown', crown_place(np.asarray(g) * [1.0, 0.45, 1.0]), crown_place(np.asarray(g)))
    sk.bone('whirl', 'crown', crown_place(HOLLOW), crown_place(HOLLOW) + AXIS)
    for k, (at, r, n, on) in enumerate(DOMES):
        n = np.asarray(n) / np.linalg.norm(n)
        sk.bone(f'dome_{k}', on, np.array(at) - 0.55 * r * n, np.array(at) + r * n)
    for k in range(len(MOUTHS)):
        at = {b: mouth_place(k, np.array(p)) for b, p in MOUTH_JOINTS.items()}
        base, lip, jaw, throat = mouth_bones(k)
        sk.bone(base, nearest_lobe(at['mouth']), at['mouth'], mouth_place(k, np.array([0.0, 0.5, 0.40])))
        sk.bone(lip, base, at['lip'], mouth_place(k, np.array([0.0, 0.78, 0.44])))
        sk.bone(jaw, base, at['jaw'], mouth_place(k, np.array([0.0, 0.22, 0.44])))
        sk.bone(throat, base, at['throat'], mouth_place(k, np.array([0.0, 0.52, 0.2])))
    for k in range(ROPES):
        j, up = rope_line(k), rope_on(k)
        for i, n in enumerate(rope_bones(k)):
            sk.bone(n, up, j[i], j[i + 1])
            up = n
    return sk
