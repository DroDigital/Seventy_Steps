"""
Simon Orne's smallsword (docs/creature_models/simon_orne.md): the tale gives him no blade, nor any body ("The Case of Charles Dexter
Ward"); a gentleman of Salem about 1720 wore one at his hip, so (invented, fitting: the sheet) a slender smallsword drawn in his right
hand, made by hand on the finished body and rigid on a bone of its own (`sword`) that his fist carries. The scabbard Tripo hung at his
left hip is left there empty: the hilt it put in it is pressed back into the scabbard's mouth (simon_orne.py `_sheathed`). A pommel, a
grip wound dark, a small round shell for a guard with its knuckle-bow, and a blade of three faces, narrowing to the point. Its left is
+x, it faces +z; metres.
"""

from __future__ import annotations

from math import cos, sin, tau

import numpy as np

GRIP = np.array([-0.73, 1.372, 0.048])  # the middle of the right fist at rest (the T of the download): the grip runs ahead (+z) through it
AHEAD = np.array([0.0, 0.0, 1.0])
BLADE = 0.8  # the blade's length, from the guard to the point (a smallsword's: about 32 inches)
GUARD = 0.06  # from the fist's middle to the shell
TIP = GRIP + AHEAD * (GUARD + BLADE)
BONE = (tuple(GRIP), tuple(TIP))  # the sword's bone: from the fist along the blade to its point
MID = GRIP + AHEAD * (GUARD + BLADE * 0.55)  # the blade's middle (what the riposte's cut lays on)


def _frame():
    u = np.array([1.0, 0.0, 0.0])
    v = np.cross(AHEAD, u)
    return u, v


def _lathe(t0, t1, profile, sides, flat=1.0):
    """A body of revolution along the blade's line from t0 to t1 (metres from the fist): `profile` (share along, radius), closed;
    `flat` squeezes it across (a shell seen edge on, a blade's faces)."""
    u, v = _frame()
    a, L = GRIP + AHEAD * t0, t1 - t0
    pts = [a + AHEAD * profile[0][0] * L]
    for t, r in profile:
        for k in range(sides):
            ang = tau * k / sides + tau / (2 * sides) * (sides == 3)
            pts.append(a + AHEAD * t * L + (u * cos(ang) + v * sin(ang) * flat) * r)
    pts.append(a + AHEAD * profile[-1][0] * L)
    tris, n = [], len(profile)
    for k in range(sides):
        k1 = (k + 1) % sides
        tris.append((0, 1 + k1, 1 + k))
        for i in range(n - 1):
            p, q = 1 + i * sides, 1 + (i + 1) * sides
            tris += [(p + k, p + k1, q + k1), (p + k, q + k1, q + k)]
        last = 1 + (n - 1) * sides
        tris.append((len(pts) - 1, last + k, last + k1))
    return np.array(pts), np.array(tris)


def _bow():
    """The knuckle-bow: a thin bar from the shell back round the fist's knuckles (outside, -x) to the pommel."""
    u, v = _frame()
    pts, tris = [], []
    path = [GRIP + AHEAD * GUARD + u * -0.035, GRIP + AHEAD * 0.03 + u * -0.055, GRIP + AHEAD * -0.03 + u * -0.055, GRIP + AHEAD * -0.07 + u * -0.02]
    for i, c in enumerate(path):
        for k in range(3):
            ang = tau * k / 3
            pts.append(c + (v * cos(ang) + AHEAD * sin(ang) * 0.3 + u * sin(ang) * 0.3) * 0.005)
        if i:
            p, q = 3 * (i - 1), 3 * i
            for k in range(3):
                k1 = (k + 1) % 3
                tris += [(p + k, p + k1, q + k1), (p + k, q + k1, q + k)]
    return np.array(pts), np.array(tris)


def made():
    """The pommel, the grip, the shell, the bow and the blade, all on the sword's bone (simon_orne_paint.py tells steel from grip)."""
    parts = [
        _lathe(-0.085, -0.06, [(0.0, 0.004), (0.4, 0.014), (1.0, 0.006)], 6),  # the pommel
        _lathe(-0.062, 0.05, [(0.0, 0.009), (0.5, 0.011), (1.0, 0.008)], 5),  # the grip, wound
        _lathe(GUARD - 0.008, GUARD + 0.006, [(0.0, 0.008), (0.25, 0.034), (0.6, 0.036), (1.0, 0.01)], 8, flat=0.7),  # the shell
        _lathe(GUARD + 0.004, GUARD + BLADE, [(0.0, 0.012), (0.12, 0.011), (0.7, 0.007), (1.0, 0.0008)], 3),  # the blade: three faces
        _bow(),
    ]
    return [{'points': p, 'tris': t, 'bones': ['sword'] * len(p)} for p, t in parts]


STEEL = ('pommel', 'shell', 'blade', 'bow')  # what of it is steel (the grip is wound dark)


def which(points):
    """For points of the sword at rest: 0 steel, 1 the grip (its paint)."""
    t = (np.asarray(points, float) - GRIP) @ AHEAD
    r = np.linalg.norm((np.asarray(points, float) - GRIP) - t[..., None] * AHEAD, axis=-1)
    return ((t > -0.06) & (t < GUARD - 0.009) & (r < 0.013)).astype(int)
