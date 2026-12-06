"""
What Keziah Mason has that is made by hand on the finished body (keziah_mason.extras). Her "shapeless brown garments" below the waist,
"a little old woman in rags" ("The Dreams in the Witch House"): one garment from her hips nearly to the ground, closed all round and hung
as cloth (drape.py), its hem gone to rags (each point of it at a height of its own). In her right fist "a gleaming,
grotesque-hafted knife", the haft knobbed, the blade long for her ("the huge, grotesque knife"); by a handle in her left fingers "a
queerly proportioned pale metal bowl ... having delicate lateral handles", shallow and wide, a little out of round.
"""

from __future__ import annotations

from math import cos, pi, sin

import numpy as np

import biped_clay as anatomy
import drape
import keziah_mason as body

S = body.S

# her hem rotted to rags: how far each of its points round her is raised (drape.AROUND of them, from straight ahead on to her left)
RAGS = (0.05, 0.01, 0.04, 0.0, 0.05, 0.02, 0.0, 0.04, 0.01, 0.06, 0.0, 0.03, 0.0, 0.04, 0.01, 0.06, 0.02, 0.0, 0.03, 0.05, 0.0, 0.04, 0.0, 0.03)


def skirts():
    """Her garments below the waist, closed all round (drape.py), the hem ragged."""
    return [drape.made(body.ROWS, body.ROBE_Z, body.TAILS, ragged=RAGS)]


def _lathe(axis, u, v, origin, profile, sides, bone, cap=True):
    """A solid of turning: `profile` (along the axis, radius) rings of `sides` points about `axis` from `origin`, closed at each end."""
    pts, tris = [], []
    for h, r in profile:
        for k in range(sides):
            a = 2 * pi * k / sides
            pts.append(origin + axis * h + (u * cos(a) + v * sin(a)) * r)
    for i in range(len(profile) - 1):
        for k in range(sides):
            a, b = i * sides + k, i * sides + (k + 1) % sides
            c, d = a + sides, b + sides
            tris += [(a, b, c), (b, d, c)]
    if cap:
        for end, flip in ((0, True), (len(profile) - 1, False)):
            mid = len(pts)
            pts.append(origin + axis * profile[end][0])
            for k in range(sides):
                a, b = end * sides + k, end * sides + (k + 1) % sides
                tris.append((mid, b, a) if flip else (mid, a, b))
    return {'points': np.array(pts), 'tris': np.array(tris), 'bones': [bone] * len(pts)}


def knife():
    """The knife in her right fist: a knobbed haft through it, a short guard, and a long blade out past the thumb, its edge down along
    the fingers; the blade a flat diamond in section, two-sided."""
    grip, tip = np.array(body.KNIFE[0]), np.array(body.KNIFE[1])
    along, across, palm = anatomy.frame_of(body.J, 'R')
    d = (tip - grip) / np.linalg.norm(tip - grip)
    u = palm - d * (palm @ d)
    u /= np.linalg.norm(u)
    v = np.cross(d, u)
    haft = _lathe(d, u, v, grip, [(-0.072, 0.0), (-0.064, 0.018), (-0.045, 0.012), (-0.02, 0.015), (0.02, 0.012), (0.05, 0.013)], 6, 'knife',
                  cap=False)  # (the pommel's knob, the haft's knots)
    guard = _lathe(d, u, v, grip, [(0.05, 0.0), (0.057, 0.027), (0.064, 0.0)], 6, 'knife', cap=False)
    blade = []
    for t, w in ((0.064, 0.016), (0.16, 0.021), (0.25, 0.014), (0.3, 0.0)):
        c = grip + d * t
        blade += [c + v * w, c + u * 0.004, c - v * w * 0.5, c - u * 0.004]  # (the edge to v, the back to -v)
    blade = np.array(blade)
    tris = []
    for i in range(3):
        for k in range(4):
            a, b = i * 4 + k, i * 4 + (k + 1) % 4
            tris += [(a, b, a + 4), (b, b + 4, a + 4)]
    return [haft, guard, {'points': blade, 'tris': np.array(tris), 'bones': ['knife'] * len(blade)}]


def bowl():
    """The bowl by its near handle in her left fingers: shallow and wide, a little out of round ("queerly proportioned"), turned with
    its rim's lip and a low foot, and its two delicate handles out at the sides of the rim."""
    grip = np.array(body.BOWL[0])
    along, across, palm = anatomy.frame_of(body.J, 'L')
    up = -along  # (its mouth up as the arm hangs)
    out = -palm
    rim = grip + out * 0.088
    side = np.cross(up, out)
    r0 = 0.072
    profile = [(0.0, r0), (-0.026, r0 * 0.88), (-0.046, r0 * 0.55), (-0.058, r0 * 0.32), (-0.06, 0.0)]
    outer = _lathe(up, out * 1.0, side * 1.12, rim, profile, 10, 'bowl', cap=False)  # (wider across than out: out of round)
    n = len(outer['points'])
    inner = _lathe(up, out * 1.0, side * 1.12, rim, [(0.0, r0 * 0.96), (-0.036, r0 * 0.7), (-0.05, 0.0)], 10, 'bowl', cap=False)
    inner['tris'] = inner['tris'][:, ::-1]  # (facing up, into the bowl)
    lip = []
    for k in range(10):  # the lip, from the outer rim to the inner
        a, b = k, (k + 1) % 10
        lip += [(n + a, b, a), (n + a, n + b, b)]
    pts = np.concatenate([outer['points'], inner['points']])
    tris = np.concatenate([outer['tris'], inner['tris'] + n, np.array(lip)])
    made = [{'points': pts, 'tris': tris, 'bones': ['bowl'] * len(pts)}]
    for sgn in (1.0, -1.0):  # the handles, at the near side (in her fingers) and the far
        at = rim + out * r0 * sgn
        made.append(_lathe(out * sgn, up, side, at, [(0.0, 0.008), (0.016, 0.008), (0.02, 0.0)], 4, 'bowl', cap=False))
    return made


def made():
    return skirts() + knife() + bowl()
