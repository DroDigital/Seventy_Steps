"""
What Yith's archivist carries that is made of another's piece (tools/creatures/wear_retouch.py): a book's case of the Yekubian's steel box, the mirror of his
machine and its wheels of Hastur's clasp, his pen of the Man-Lizard's tube. Each is another picture of that piece, his own: the clasp Hastur wears has the
Yellow Sign let into it.
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

SKY, HAZE, GROUND = (174, 191, 208), (223, 228, 228), (44, 50, 56)  # what a mirror out of doors has in it
BRONZE = (132, 98, 52)


def _drawn(u, v):
    """The figures cut in a case's broad sides, `u` across and `v` up it (-1 to 1 each): how far each place is in a line of them."""
    def line(d, wide=0.032):
        return ramp(wide, 0.45 * wide, np.abs(d))

    def edge(a, b):
        run = b - a
        t = np.clip(((u - a[0]) * run[0] + (1.32 * v - a[1]) * run[1]) / (run @ run), 0.0, 1.0)
        return line(np.hypot(u - a[0] - t * run[0], 1.32 * v - a[1] - t * run[1]))

    frame = line(np.maximum(np.abs(u) - 0.86, np.abs(1.32 * v) - 1.17))
    r = np.hypot(u, 1.32 * v - 0.34)
    rings = np.maximum(line(r - 0.62), line(r - 0.36))
    corners = [np.array([0.62 * np.sin(a), 0.34 + 0.62 * np.cos(a)]) for a in np.radians([0.0, 120.0, 240.0])]
    three = np.maximum.reduce([edge(corners[k], corners[(k + 1) % 3]) for k in range(3)])
    # below them, a curve that dies away along a line, and the strokes it is told by
    y, on = 1.32 * v + 0.72, np.abs(u) < 0.74
    wave = line(y - 0.24 * np.cos(9.0 * u) * np.exp(-1.6 * (u + 0.7)), 0.036) * on
    ticks = line((u * 5.4) % 1.0 - 0.5, 0.10) * (np.abs(y + 0.30) < 0.055) * on
    return np.maximum.reduce([frame, rings, three, wave, line(y + 0.02, 0.022) * on, ticks])


def _case(p):
    """“of a strange, extremely light rustless metal of greyish hue, decorated with mathematical designs” (The Shadow Out of Time): the box came nearly white
    and plain. A grey now, and the figures cut in its two broad sides."""
    q, _ = p.at
    p.light(0.76).dye((150, 160, 166), 0.5)
    cut = _drawn(q[..., 0] / 0.40, 2.0 * q[..., 1] - 1.0) * ramp(0.30, 0.36, np.abs(q[..., 2]))
    p.light(0.40, cut)


def _mirror(p):
    """“queer mixture of rods, wheels, and mirrors”, the “central mirror ... circular and convex”: a glass in the clasp's round, the clasp its frame. A convex
    glass draws the whole of what is before it together: the ground low and dark, a bright line where the sky begins, and the sky."""
    q, _ = p.at
    x, y = q[..., 0] / 0.40, (q[..., 1] - 0.5) / 0.40
    r = np.hypot(x, y)
    glass, level = ramp(1.02, 0.94, r), y - 0.18 * (1.0 - x * x)
    sky, haze = ramp(-0.12, 0.02, level), 0.9 * ramp(0.16, 0.0, np.abs(level))
    p.dye(GROUND, 1.0, glass, least=1.0)
    p.L = p.L + (0.32 + 0.12 * (p.L - 0.4) - p.L) * glass
    p.L = p.L + (0.80 - p.L) * glass * sky
    p.L = p.L + (0.91 - p.L) * glass * haze
    p.dye(SKY, 1.0, glass * sky).dye(HAZE, 1.0, glass * haze)
    p.light(1.0 - 0.45 * ramp(0.70, 1.0, r), glass)
    p.light(1.35, glass * ramp(0.24, 0.10, np.hypot(x + 0.34, y - 0.44)))


def _wheel(p):
    """And its “wheels”: the clasp without the Yellow Sign, which is none of Yith's, and of old bronze where that was a black stone."""
    q, _ = p.at
    disc = ramp(1.10, 0.98, np.hypot(q[..., 0], q[..., 1] - 0.5) / 0.40)
    p.L = p.L + (0.17 + 0.5 * p.L) * disc
    p.dye(BRONZE, 0.7, disc, least=0.6)


def _pen(p):
    """“Sometimes writing diligently with a penlike rod gripped in the greenish head-tentacles”: the tube came the brown of old bronze, and was lost among
    them. The pale metal of his books' cases, its wear and its gleams left on it."""
    mean = float(p.L[p.laid].mean())
    p.L = np.clip(0.76 + 0.9 * (p.L - mean), 0.30, 0.96)
    p.dye((150, 160, 166), 0.9)


MENDED = {'yithian_case': _case, 'yithian_mirror': _mirror, 'yithian_wheel': _wheel, 'yithian_pen': _pen}
COPIES = {'yithian_case': 'yekubian_box', 'yithian_mirror': 'hastur_clasp', 'yithian_wheel': 'hastur_clasp', 'yithian_pen': 'eryx_tube'}
