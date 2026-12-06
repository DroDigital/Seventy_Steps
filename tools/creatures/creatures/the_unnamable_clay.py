"""
The Unnamable's clay (its sheet, docs/creature_models/the_unnamable.md): the gelatinous mass heaped on the ground, its six eyes set in
its skin, and the three shapes its wounds name, each a piece of its own that the mass puts out: the horns ("marks of horns on his
chest"), the split hoof ("the print of a split hoof") and the two clawed hands ("apelike claws on his back"). The shapes do not touch
the mass's clay (a gap of some centimetres at rest): each is a skin of its own on its own bone, with a root of jelly behind it on a
bone that moves as it does, so a shape thrown out or swept round the mass tears nothing. Each is placed off the mass's surface, found
here by marching the mass's own field. Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

from math import cos, radians, sin

import numpy as np

from sdf import Clay, dist, smin

CORE = np.array([0.0, 0.95, 0.0])  # the middle of the mass
PIVOT = np.array([0.0, 1.0, 0.0])  # what the hoof and the hands are swept round
HORN_Y = 1.45  # the horns' height where they leave the mass
GROW = 1.4  # the shapes are built at a man's and a beast's size and grown by this: "gigantic bestial forms"
GAP = 0.2  # a shape's root begins this far off the mass's skin (its end is round, and grown), so the two skins stay two

LOBES = {  # the mass: lumps of jelly heaped and sagging, each on its own bone (bone: centre, radii)
    'bulk': ((0.0, 0.95, 0.0), (0.75, 0.70, 0.70)),
    'base': ((0.0, 0.36, 0.0), (1.02, 0.33, 0.98)),
    'foreL': ((0.40, 1.05, 0.55), (0.48, 0.55, 0.50)),
    'foreR': ((-0.42, 0.85, 0.60), (0.46, 0.46, 0.48)),
    'lip': ((0.0, 0.42, 0.84), (0.50, 0.24, 0.30)),
    'back': ((0.08, 1.15, -0.50), (0.60, 0.60, 0.50)),
    'sideL': ((0.70, 0.80, -0.10), (0.42, 0.50, 0.50)),
    'sideR': ((-0.68, 0.95, -0.12), (0.44, 0.60, 0.50)),
    'top': ((-0.05, 1.70, -0.02), (0.48, 0.42, 0.46)),
}
LUMPS = [  # what boils on it: (the way from its middle, radius), each on the lobe it rises from
    ((0.7, 0.6, 0.4), 0.15), ((-0.6, 0.75, -0.3), 0.13), ((0.2, 0.95, -0.25), 0.16), ((-0.2, 0.3, -0.95), 0.14), ((0.9, 0.1, -0.45), 0.12),
    ((-0.95, -0.2, 0.25), 0.11), ((0.55, -0.3, 0.8), 0.10), ((-0.3, 0.55, 0.78), 0.12), ((0.35, 0.2, -0.93), 0.17), ((-0.75, 0.45, -0.5), 0.10),
    ((0.1, 1.0, 0.2), 0.11), ((0.85, 0.5, -0.1), 0.09), ((-0.5, -0.35, 0.8), 0.08), ((0.0, 0.7, -0.7), 0.12),
]
EYE_WAYS = [  # its six eyes ("There were eyes": the count is the game's, kept): the way from its middle, radius. The first is the blemished one.
    ((0.36, 0.26, 0.90), 0.15), ((-0.46, -0.06, 0.90), 0.10), ((0.03, -0.46, 0.89), 0.085),
    ((-0.30, 0.90, 0.35), 0.11), ((0.98, 0.0, -0.12), 0.09), ((-0.93, 0.36, 0.02), 0.12),
]
REST = {'hoof': (190.0, 0.95), 'handR': (166.0, 0.68), 'handL': (168.0, 1.62)}  # where each limb lies at rest: its arc about the mass (0 ahead, 90 its right), its height


def way(arc):
    """The level direction at `arc` degrees: 0 ahead (+z), 90 to its right (-x), 180 behind: as the game's hit sphere goes round."""
    a = radians(arc)
    return np.array([-sin(a), 0.0, cos(a)])


def sweep(arc):
    """The level direction a thing at `arc` moves in as its arc falls (the threshing goes from behind round its right to before it)."""
    a = radians(arc)
    return np.array([cos(a), 0.0, sin(a)])


def mass() -> Clay:
    c = Clay()
    for bone, (at, r) in LOBES.items():
        c.ball(bone, at, r, k=0.22)
    return c


def _field(c, q):
    f = np.full(len(q), 1.0)
    for p in c.prims:
        f = smin(f, dist(p, q), p.k)
    return f


def skin_at(c, origin, direction, far=2.6):
    """How far from `origin` along `direction` the mass's skin lies (its furthest crossing)."""
    d = np.asarray(direction, float)
    d = d / np.linalg.norm(d)
    t = np.arange(0.0, far, 0.005)
    inside = np.nonzero(_field(c, np.asarray(origin, float) + t[:, None] * d) < 0)[0]
    return float(t[inside[-1]]) if len(inside) else 0.0


def owner_at(c, point):
    """The bone of the mass's clay nearest a point."""
    return min(c.prims, key=lambda p: float(dist(p, np.asarray(point, float)[None])[0])).bone


def _swell(c, lumps, eyes):
    for bone, at, r in lumps:
        c.ball(bone, at, r, k=0.07)
    for i, (_, at, r, d) in enumerate(eyes):
        c.ball(f'eye{i}', at - d * 0.04, r * 1.28, k=0.05)  # the lids: a swelling of the skin about it
        c.ball(f'eye{i}', at + d * 0.02, r, k=0.012)  # the ball


def _placed():
    c = mass()
    lumps = []
    for d, r in LUMPS:
        d = np.asarray(d, float) / np.linalg.norm(d)
        at = CORE + d * (skin_at(c, CORE, d) - 0.3 * r)
        lumps.append((owner_at(c, at), at, r))
    eyes = []
    for d, r in EYE_WAYS:
        d = np.asarray(d, float) / np.linalg.norm(d)
        at = CORE + d * (skin_at(c, CORE, d) - 0.25 * r)
        eyes.append((owner_at(c, at), at, r, d))
    _swell(c, lumps, eyes)  # (the shapes stand off the skin as it is with its lumps and its eyes)
    limbs = {name: (arc, y, skin_at(c, (0.0, y, 0.0), way(arc)) + GAP) for name, (arc, y) in REST.items()}
    horn_z = max(skin_at(c, (0.2 * s, HORN_Y + dy, 0.0), (0, 0, 1)) for s in (1, -1) for dy in (-0.1, 0.0, 0.1)) + GAP + 0.1
    return lumps, eyes, limbs, horn_z


LUMPS_AT, EYES, LIMBS, HORN_Z = _placed()
HORN_PIVOT = np.array([0.0, HORN_Y, HORN_Z - 0.45])


def _grown(build, about):
    """The clay `build` lays, grown by GROW about a point."""
    c = Clay()
    build(c)
    for p in c.prims:
        p.a = about + (p.a - about) * GROW
        p.b = None if p.b is None else about + (p.b - about) * GROW
        p.ra, p.rb, p.k = p.ra * GROW, p.rb * GROW, p.k * GROW
        p.r = None if p.r is None else p.r * GROW
    return c


def _horn_root(s):
    return np.array([0.20 * s, HORN_Y - 0.02, HORN_Z - 0.14])


def _horn_small(s):
    b = np.array([0.20 * s, HORN_Y, HORN_Z])
    return [b, b + [0.05 * s, 0.07, 0.20], b + [0.08 * s, 0.19, 0.36], b + [0.09 * s, 0.33, 0.46]]


def horn_points(s):
    """A horn's middle line from its foot to its tip, as it is built."""
    return [_horn_root(s) + (p - _horn_root(s)) * GROW for p in _horn_small(s)]


def limb_frame(name):
    """A limb's start off the skin, the way it points, the way it rakes and up."""
    arc, y, r0 = LIMBS[name]
    u = way(arc)
    return np.array([0.0, y, 0.0]) + u * r0, u, sweep(arc), np.array([0.0, 1.0, 0.0])


def hoof_tip():
    o, u, _, _ = limb_frame('hoof')
    return o + u * 0.70 * GROW


def claw_tip(name):
    o, u, v, w = limb_frame(name)
    return o + (u * 0.70 + v * 0.22 + w * 0.035) * GROW


def _horn(c, s):
    p = _horn_small(s)
    c.cone('hornsRoot', _horn_root(s), p[0], 0.03, 0.09, k=0.02)  # the jelly it stands out of
    for (a, b), (ra, rb) in zip(zip(p, p[1:]), ((0.08, 0.06), (0.06, 0.04), (0.04, 0.012))):
        c.cone('horns', a, b, ra, rb, k=0.015)
    for t in (0.25, 0.5, 0.75):  # its growth rings
        c.ball('horns', p[0] + (p[1] - p[0]) * t, 0.082 - 0.02 * t, k=0.008)


def _hoof(c):
    o, u, v, w = limb_frame('hoof')
    c.cone('hoofRoot', o, o + u * 0.16, 0.05, 0.12, k=0.02)
    c.cone('hoof', o + u * 0.16, o + u * 0.40, 0.12, 0.085, k=0.02)  # a shank
    c.ball('hoof', o + u * 0.42, 0.10, k=0.03)  # the fetlock
    c.cone('hoof', o + u * 0.42, o + u * 0.52, 0.085, 0.10, k=0.02)
    for s in (1, -1):  # the two toes of a split hoof, side by side, the cleft between them
        c.cone('hoof', o + u * 0.50 + v * 0.060 * s, o + u * 0.70 + v * 0.088 * s - w * 0.01, 0.078, 0.056, k=0.012)
        c.ball('hoof', o + u * 0.47 + v * 0.07 * s + w * 0.05, 0.04, k=0.02)  # the coronet
    c.cone('hoof', o + u * 0.55, o + u * 0.78, 0.02, 0.03, k=0.006, cut=True)  # the cleft, cut clean


def _hand(c, name):
    o, u, v, w = limb_frame(name)
    side = 1.0 if name.endswith('L') else -1.0
    c.cone(name + 'Root', o, o + u * 0.14, 0.04, 0.085, k=0.02)
    c.cone(name, o + u * 0.14, o + u * 0.27, 0.085, 0.07, k=0.02)  # a wrist
    palm = o + u * 0.36
    c.ball(name, palm, (0.12, 0.15, 0.055), rot=np.stack([u, w, v], 1), k=0.02)
    for i, off in enumerate((-0.11, -0.038, 0.035, 0.105)):  # four long fingers, hooked the way it rakes, each ended in a claw
        long = (0.92, 1.05, 1.0, 0.85)[i]
        a = palm + u * 0.10 + w * off
        b = a + (u * 0.13 + v * 0.03) * long + w * off * 0.25
        d = b + (u * 0.09 + v * 0.09) * long
        c.cone(name, a, b, 0.036, 0.031, k=0.012)
        c.ball(name, b, 0.035, k=0.01)  # the knuckle
        c.cone(name, b, d, 0.03, 0.024, k=0.012)
        c.cone(name, d, d + (u * 0.02 + v * 0.10) * long, 0.023, 0.007, k=0.008)
    a = palm - w * 0.13 * side + u * 0.02  # the thumb, low on the palm
    b = a + u * 0.08 - w * 0.07 * side + v * 0.04
    c.cone(name, a, b, 0.036, 0.03, k=0.012)
    c.cone(name, b, b + u * 0.03 + v * 0.09, 0.026, 0.007, k=0.008)


def clay() -> Clay:
    c = mass()
    _swell(c, LUMPS_AT, EYES)
    c.ball('lip', (0.30, 0.20, 1.02), (0.16, 0.10, 0.14), k=0.08)  # what runs from it over the ground
    c.ball('base', (-0.86, 0.14, 0.52), (0.22, 0.09, 0.2), k=0.1)
    c.ball('base', (0.62, 0.12, -0.80), (0.24, 0.08, 0.22), k=0.1)
    for s in (1, -1):
        c.extend(_grown(lambda k, s=s: _horn(k, s), _horn_root(s)))
    c.extend(_grown(_hoof, limb_frame('hoof')[0]))
    for name in ('handL', 'handR'):
        c.extend(_grown(lambda k, name=name: _hand(k, name), limb_frame(name)[0]))
    return c
