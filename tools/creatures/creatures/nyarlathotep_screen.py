"""
What is "shadowed on a screen" in the Black Pharaoh's robe (docs/creature_models/nyarlathotep.md, Phase 20e): this hall, seen from where he stands, with the
investigator in it, a moment from now. The two rows of the giants with their torches, the floor between, somebody small with a lantern who looks up; and behind
them, that they have not seen, a robe with too many hands. A lit picture, all in shadows on a pale ground as a lantern throws them, painted here: the page of
a light. It is seen small and from across a hall, so its shapes are few and plain.
"""

from __future__ import annotations

import numpy as np

from shells import hexed, smooth

INK, PALE, FIRE = hexed(0x0a0c0b), hexed(0xb9bd98), hexed(0xffcf86)
ROBE = ((0.0, 0.62), (0.08, 0.58), (0.55, 0.42), (0.76, 0.50), (0.81, 0.20), (0.85, 0.16), (0.93, 0.19), (1.0, 0.02))  # half as wide as it is, up a robed figure
COAT = ((0.0, 0.09), (0.10, 0.10), (0.12, 0.21), (0.14, 0.23), (0.52, 0.145), (0.62, 0.150), (0.76, 0.185), (0.80, 0.150), (0.825, 0.055), (0.85, 0.060), (0.88, 0.075), (0.905, 0.075), (0.912, 0.165), (0.930, 0.165), (0.936, 0.082), (0.99, 0.070), (1.0, 0.0))


def _blob(X, Y, x, y, rx, ry):
    return np.exp(-(((X - x) / rx) ** 2 + ((Y - y) / ry) ** 2))


def _body(X, Y, outline, x, foot, tall, wide=1.0, lean=0.0):
    """How far a standing figure covers each place; `outline`: half its width by its height, in its heights."""
    t = (foot - Y) / tall
    half = tall * wide * np.interp(t, [p[0] for p in outline], [p[1] for p in outline])
    return smooth(0.005, -0.005, np.abs(X - x - lean * np.clip(t, 0, 1) ** 2) - half) * (t > 0) * (t < 1)


def _line(X, Y, a, b, r):
    a, b = np.array(a), np.array(b)
    d = b - a
    t = np.clip(((X - a[0]) * d[0] + (Y - a[1]) * d[1]) / (d @ d), 0.0, 1.0)
    return smooth(1.35, 0.65, np.hypot(X - a[0] - t * d[0], Y - a[1] - t * d[1]) / r)


def picture(w, h, seed=82):
    """(h, w, 3), its first row the top."""
    X, Y = np.meshgrid((np.arange(w) + 0.5) / w, (np.arange(h) + 0.5) / w)
    H, rng = h / w, np.random.default_rng(seed)
    eye = 0.50 * H  # the horizon of it
    lit = 0.16 + 0.62 * _blob(X, Y, 0.5, eye - 0.10, 0.36, 0.42 * H)  # a haze with light in it, down the middle
    depth = 0.30 / np.maximum(Y - eye, 1e-3)  # and flags, going away
    flags = np.maximum(smooth(0.80, 0.95, np.abs((depth * 2.0) % 1.0 * 2 - 1)), smooth(0.86, 0.96, np.abs(((X - 0.5) * depth * 5.0 + 0.5) % 1.0 * 2 - 1)))
    lit = np.where(Y > eye, (0.20 + 0.52 * np.exp(-(((X - 0.5) / 0.36) ** 2))) * (1.0 - 0.30 * flags), lit)
    col = lit[..., None] * PALE

    def shadow(cover, depth_=1.0):
        nonlocal col
        col = col * (1.0 - depth_ * cover[..., None]) + (depth_ * cover)[..., None] * INK

    for z, deep in ((6.4, 0.34), (4.3, 0.46), (2.9, 0.60), (2.0, 0.74)):  # the giants, the farthest first, each with a torch
        for s in (-1, 1):
            x, foot, tall = 0.5 + s * 0.86 / z, eye + 0.62 / z, 2.05 / z
            shadow(np.maximum(_body(X, Y, ROBE, x, foot, tall, 0.28), _line(X, Y, (x, foot - tall * 0.66), (x - s * 0.17 / z, foot - tall * 0.80), 0.030 / z)), deep)
            fx, fy = x - s * 0.17 / z, foot - tall * 0.86
            col = col + FIRE * (1.1 * _blob(X, Y, fx, fy, 0.040 / z + 0.004, 0.085 / z) + 0.30 * _blob(X, Y, fx, fy, 0.20 / z, 0.24 / z))[..., None]
    # what is behind the investigator, and has too many hands
    foot, tall, x = 0.79 * H, 0.60 * H, 0.565
    cover = _body(X, Y, ROBE, x, foot, tall, 0.40, lean=-0.06)
    for a, b, c in (((0.60, 0.36), (0.83, 0.33), (0.80, 0.45)), ((0.57, 0.34), (0.74, 0.24), (0.66, 0.15)), ((0.50, 0.36), (0.27, 0.34), (0.23, 0.47)), ((0.53, 0.34), (0.35, 0.22), (0.41, 0.13)), ((0.62, 0.45), (0.80, 0.54), (0.69, 0.61)), ((0.48, 0.45), (0.27, 0.55), (0.33, 0.63))):
        a, b, c = (np.array(p) * [1.0, H] for p in (a, b, c))
        cover = np.maximum(cover, np.maximum(_line(X, Y, a, b, 0.021), _line(X, Y, b, c, 0.016)))
        on = np.arctan2(c[1] - b[1], c[0] - b[0])
        for q in range(6):  # (one finger too many)
            t = on - 0.95 + 0.38 * q
            cover = np.maximum(cover, _line(X, Y, c, c + 0.070 * np.array([np.cos(t), np.sin(t)]), 0.0085))
    shadow(cover, 0.985)
    hx, hy = x - 0.047, foot - tall * 0.90
    col = col + PALE * (0.42 * np.exp(-(((np.hypot((X - hx) / 0.055, (Y - hy) / 0.070) - 1.0) / 0.20) ** 2)))[..., None]  # (the rim of a hollow, where a face would be)
    # and the investigator, with a lantern, looking up
    foot, tall, x = 0.90 * H, 0.36 * H, 0.42
    lx, ly = x + 0.135, foot - 0.40 * tall
    col = col + FIRE * (0.62 * _blob(X, Y, lx, ly + 0.06, 0.20, 0.17 * H))[..., None]
    shadow(np.maximum(_body(X, Y, COAT, x, foot, tall), _line(X, Y, (x + 0.10, foot - 0.74 * tall), (lx, ly - 0.045), 0.026)), 0.96)
    shadow(_line(X, Y, (x + 0.02, foot), (x - 0.10, foot + 0.17), 0.060) * 0.5 * (Y > foot))
    col = col + FIRE * (1.7 * _blob(X, Y, lx, ly, 0.026, 0.036))[..., None]
    # a film, and an old one: a light in the middle of it, its grain, two scratches
    col = col * (0.42 + 0.78 * np.exp(-(((X - 0.5) / 0.55) ** 2 + ((Y / H - 0.52) / 0.55) ** 2)))[..., None]
    grey = (col @ [0.30, 0.55, 0.15])[..., None] * np.array([1.02, 1.04, 0.86])
    col = (0.55 * col + 0.45 * grey) * (0.94 + 0.12 * rng.random((h, w)))[..., None] + 0.018
    for x in (0.20, 0.77):
        col = col + (0.09 * smooth(1.4, 0.4, np.abs(X - x - 0.004 * np.sin(9 * Y)) * w))[..., None]
    return np.clip(col * 1.30, 0.0, 1.0)
