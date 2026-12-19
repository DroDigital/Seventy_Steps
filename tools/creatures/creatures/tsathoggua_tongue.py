"""
Tsathoggua's tongue (docs/creature_models/tsathoggua.md: "Give the tongue its own retracting chain ... Stow the tongue in the mouth at
rest"): made by hand on the finished body (Tripo's has none), a flat strap on a chain of eight bones from its root at the front of the
mouth's floor (a toad's is fixed there and flips out), laid at rest as a flat spiral in the mouth's hollow (tsathoggua_body.CAVITY), its
broad sticky tip innermost. Each length rides its own bone rigid; the rings at a joint ride the two bones that meet there, half each.
Its clips straighten the chain and throw it out through the opened lips (tsathoggua_blows.py). Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

from math import cos, sin, tau

import numpy as np

N = 8  # its bones
LENGTH = 0.3  # each bone's, metres: 2.4 m in all, out to the tip
Y = 2.56  # the strap's middle, laid flat on the hollow's floor (its half thickness inside the hollow's height there)
CENTRE = np.array([0.0, 1.6])  # the hollow's middle, seen from above (x, z)
HALF = np.array([0.72, 0.66])  # its half breadth and depth
START, END = 0.76, 0.32  # the spiral's reach, a share of the hollow's: from the root at the front, inward
WIDE, THICK = (0.075, 0.11), (0.035, 0.045)  # half breadth and half thickness, at the root and at the tip
RED = (0x5a, 0x24, 0x26)  # its dark wet red (invented: no frame shows it)
NAMES = [f'tongue{i + 1}' for i in range(N)]
SIDES = 8


def joints():
    """The chain's nine joints at rest, from the root to the tip: points on a spiral walked at a bone's length apart."""
    out = []
    fine = np.linspace(0.0, 1.25 * tau, 4000)
    s = START + (END - START) * fine / fine[-1]
    curve = np.stack([CENTRE[0] + HALF[0] * s * np.sin(fine), np.full_like(s, Y), CENTRE[1] + HALF[1] * s * np.cos(fine)], 1)
    at = curve[0]
    out.append(at)
    for p in curve[1:]:
        if np.linalg.norm(p - at) >= LENGTH:
            at = at + (p - at) * (LENGTH / np.linalg.norm(p - at))
            out.append(at)
            if len(out) == N + 1:
                break
    assert len(out) == N + 1, 'the spiral is too short for the tongue'
    return np.array(out)


def bones():
    """(name, parent, head, tail) for each of its bones; the first on the jaw (the mouth's floor)."""
    j = joints()
    return [(NAMES[i], 'jaw' if i == 0 else NAMES[i - 1], tuple(j[i]), tuple(j[i + 1])) for i in range(N)]


def _ring(c, d, share):
    """A flat ring about `c` across the way `d`, as broad and thick as `share` of the way to the tip."""
    w = WIDE[0] + (WIDE[1] - WIDE[0]) * share ** 2
    t = THICK[0] + (THICK[1] - THICK[0]) * share ** 2
    u = np.cross([0.0, 1.0, 0.0], d)
    u /= np.linalg.norm(u)
    v = np.cross(d, u)
    return [c + u * w * cos(a) + v * t * sin(a) for a in np.linspace(0.0, tau, SIDES, endpoint=False)]


def made():
    """The strap as one piece: rings along each bone and at each joint, closed at both ends."""
    j = joints()
    pts, owner, blend, rings = [], [], [], 0
    for i in range(N):
        d = (j[i + 1] - j[i]) / LENGTH
        stops = [0.0, 0.33, 0.66] if i else [0.0, 0.33, 0.66]
        for k, t in enumerate(stops):
            share = (i + t) / N
            ring = _ring(j[i] + (j[i + 1] - j[i]) * t, d, share)
            pts += ring
            if k == 0 and i > 0:  # a joint's ring: half on each bone
                owner += [NAMES[i]] * SIDES
                blend += [((NAMES[i - 1], 0.5), (NAMES[i], 0.5))] * SIDES
            else:
                owner += [NAMES[i]] * SIDES
                blend += [()] * SIDES
            rings += 1
    d = (j[N] - j[N - 1]) / LENGTH
    pts += _ring(j[N] - d * 0.02, d, 1.0)
    owner += [NAMES[-1]] * SIDES
    blend += [()] * SIDES
    rings += 1
    pts += [j[0] - (j[1] - j[0]) / LENGTH * 0.04, j[N] + d * 0.06]  # the two ends' points: the root's, and the round of the tip
    owner += [NAMES[0], NAMES[-1]]
    blend += [(), ()]
    tris = []
    for r in range(rings - 1):
        for k in range(SIDES):
            a, b = r * SIDES + k, r * SIDES + (k + 1) % SIDES
            tris += [(a, b, b + SIDES), (a, b + SIDES, a + SIDES)]
    root, tip = rings * SIDES, rings * SIDES + 1
    last = (rings - 1) * SIDES
    for k in range(SIDES):
        tris.append((root, (k + 1) % SIDES, k))
        tris.append((tip, last + k, last + (k + 1) % SIDES))
    return [{'points': np.array(pts), 'tris': np.array(tris), 'bones': owner, 'blend': blend}]
