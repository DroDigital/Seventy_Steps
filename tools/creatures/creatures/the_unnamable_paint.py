"""
The Unnamable's skin (its sheet, docs/creature_models/the_unnamable.md). The tale gives its matter and no colour: "It was everywhere--a
gelatin--a slime--yet it had shapes, a thousand shapes of horror beyond all memory. There were eyes--and a blemish." So a grey jelly, the grey the
game already gives its matter and its death (data/reviewedLook.ts, data/bossDeathsWaking.ts), clotted and wet. It is built in code and no
generator ever made it, so it is dressed in what the generator made for others (wear_swatch.py, 2026-12-28): a moon-beast's wet folds for the
jelly, the glossed and clotted slime on the breast of one of the Other Gods where it is thickest, both gone grey. The shapes are the same
slime set hard toward their ends: that god's creased hide on the hands and the shank, then horn: Lilith's ringed horn wound about its two,
the claws of a gug on its fingers and its split hoof. Its eyes are eyes and no more, those of Rhan-Tegoth's head, wet and with a gleam in
them; one of them blemished, the blind white of a flying polyp's as a milky film over half of it. Nothing of it is lit of itself: the tale
gives it no light.
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter1d, map_coordinates

import the_unnamable_clay as body
import wear_swatch as swatch
from wear_retouch import shown

JELLY = ('moon_beast', 0, (-0.20, 0.20, 0.15, 0.51), -90)
CLOTTED = ('other_gods', 0, (-0.25, 0.10, 0.27, 0.70), -90)
HIDE = ('other_gods', -60, (-0.28, 0.02, 0.28, 0.50), -60)  # its flank: grey, and creased along
HORN = ('lilith_horn', 0, (-0.16, 0.16, 0.30, 0.86), 90)
CLAW = ('gug_arm', -90, (0.046, 0.080, 0.055, 0.100), -90)
SKULL = 'rhan_head'
BALLS = [((0.005, 0.790), 0.097), ((-0.210, 0.565), 0.080), ((0.210, 0.560), 0.080)]  # its three eyes: where on it, how large
BLIND = ('flying_polyp_boss', 0, (0.030, 0.100, 0.555, 0.625), 0)  # a ball with nothing in it but white
MASS, CLOTS, SET, NAIL = 4.2, 5.6, 3.0, 2.6  # metres those bodies would stand, as large as what is taken from them is laid here

GREY = (0.262, 0.272, 0.250)
CLOT = (0.214, 0.222, 0.202)
DARK = (0.232, 0.230, 0.214)  # the slime set to a hide
BONE = (0.400, 0.372, 0.308)  # horn, at a horn's foot
WALL = (0.270, 0.246, 0.205)  # the hoof's wall
DEEP = np.array([0.040, 0.044, 0.042])  # under it and in its folds
TIP = np.array([0.090, 0.080, 0.070])  # horn, dark at its point
FILM = (0.690, 0.695, 0.660)  # the blemish
LOOKS = [(0, 0.0), (2, 0.35), (1, -0.4), (2, -0.9), (1, 0.8), (0, 2.4)]  # which of the three each of its six eyes is, and how far it is rolled (radians)


def mix(a, b, t):
    t = np.clip(t, 0, 1)
    return a + (b - a) * (t[..., None] if np.ndim(t) == 2 else t)


def smooth(lo, hi, x):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def sagging(p, n):
    """Which way the jelly hangs: down, and outward over the ground."""
    return np.stack([0.5 * p[:, 0], np.full(len(p), -1.0), 0.5 * p[:, 2]], 1)


def wound(surf, kind, on, line):
    """A limb of an original, seen from its side, wound about a line of the body from its foot to its end: what the piece shows from edge to edge goes round
    the front, and back again round behind. Display colours, 0..1, and how far along the line each texel lies."""
    what = swatch.matter(*kind)
    rows = np.flatnonzero(what.on.any(1))
    edges = np.array([[np.flatnonzero(what.on[r])[i] for i in (0, -1)] for r in rows], float)
    edges = gaussian_filter1d(edges, 6.0, axis=0, mode='nearest')
    p, line = surf.pos[on], np.asarray(line, float)
    d = np.diff(line, axis=0)
    reach = np.r_[0.0, np.cumsum(np.linalg.norm(d, axis=1))]
    least, along, off = np.full(len(p), np.inf), np.zeros(len(p)), np.zeros((len(p), 3))
    for i, step in enumerate(d):
        t = np.clip((p - line[i]) @ step / (step @ step), 0, 1)
        away = p - line[i] - t[:, None] * step
        far = np.linalg.norm(away, axis=1)
        near = far < least
        least[near], along[near], off[near] = far[near], (reach[i] + t * np.linalg.norm(step))[near] / reach[-1], away[near]
    whole = (line[-1] - line[0]) / np.linalg.norm(line[-1] - line[0])
    side = np.cross(whole, np.array([0.0, 0.0, 1.0]))
    side /= np.linalg.norm(side)
    round_ = np.clip(off @ side / np.maximum(np.linalg.norm(off - (off @ whole)[:, None] * whole, axis=1), 1e-9), -1, 1)
    row = (1.0 - along) * (len(rows) - 1)
    left, right = (np.interp(row, np.arange(len(rows)), edges[:, i]) for i in (0, 1))
    at = np.stack([rows[0] + row, 0.5 * (left + right) + 0.46 * (right - left) * round_])
    page, far_ = np.zeros((*on.shape, 3), np.float32), np.zeros(on.shape)
    page[on] = shown(np.stack([map_coordinates(what.ok[..., c], at, order=1, mode='nearest') for c in range(3)], -1)) / 255.0
    far_[on] = along
    return page, far_


def seen_of(r):
    """How wide an eye's ball stands out of its lids (the_unnamable_clay.py: the ball 2 cm before its place, the lids' swelling 4 cm behind it)."""
    x = ((1.28 * r) ** 2 - r ** 2 - 0.0012) / 0.12
    return float(np.sqrt(max(r ** 2 - (x - 0.02) ** 2, 0.0))) if x > 0.02 else r


def eyed(surf, col, eye, look, blemished, ragged):
    """The skin with one of its eyes in it: the ball as it came, its lids gone to the jelly's grey."""
    _, at, r, d = eye
    (x, y), wide = BALLS[look[0]]
    room = 1.75 * wide
    kind = (SKULL, 0, (x - room, x + room, y - room, y + room), 0)
    level = np.cross([0.0, 1.0, 0.0], d)
    level /= np.linalg.norm(level)
    rise = np.cross(d, level)
    across = np.cos(look[1]) * level + np.sin(look[1]) * rise
    up = np.cross(d, across)
    ball = seen_of(r)
    size = 0.97 * ball / wide
    there = surf.mask & (np.linalg.norm(surf.pos - at, axis=-1) < 2.2 * r)
    page, on = swatch.thrown(surf, kind, size, at, across, up)
    on &= there
    off = surf.pos - at
    far = np.hypot(off @ across, off @ up) / ball
    if blemished:  # a milky film over the lower outer half of the ball, its edge ragged, what lies under it hardly to be seen
        film, white = swatch.thrown(surf, BLIND, 2.1 * ball / 0.07, at, across, up)
        film = swatch.toned(film, white, FILM, contrast=1.4, hues=0.6)
        half = (off @ np.array([0.6, -0.8, 0.0])) / ball
        page = mix(page, film, 0.88 * smooth(-0.12, 0.10, half + 0.5 * (ragged - 0.5)) * smooth(1.04, 0.92, far) * (white & on))
    lids = swatch.toned(page, on, GREY, contrast=1.0, hues=0.45, of=on & (far > 1.15))
    page = mix(page, lids, smooth(0.98, 1.10, far))
    return np.where(on[..., None], mix(page, col, smooth(1.25, 1.62, far)), col)


def paint(surf, kit, skin, mod, sk):
    p, n, on = surf.pos, surf.nrm, surf.mask
    up = n[..., 1]
    names = np.array(sk.names)[surf.bone]
    fine = kit.noise(26.0, seed=7, octaves=2)

    # 1. the slime: a grey jelly in wet folds, clotted here and there; darkest underneath and where one lump lies on another
    jelly = swatch.toned(swatch.laid(surf, JELLY, MASS, sagging, seed=3, wide=0.34, even=0.5, crisp=0.2), on, GREY, contrast=2.4, hues=0.5)
    clotted = swatch.toned(swatch.laid(surf, CLOTTED, CLOTS, sagging, seed=5, wide=0.40, crisp=0.2), on, CLOT, contrast=1.25, hues=0.2)
    col = mix(jelly, clotted, smooth(0.38, 0.60, kit.noise(1.7, seed=3, octaves=2)))
    col = mix(col, DEEP, 0.55 * smooth(0.1, -0.8, up))
    col = col * (0.30 + 0.75 * surf.ao)[..., None]

    # 2. the shapes: out of the slime, set to a creased hide, horn toward their ends
    for s in (1, -1):
        mine = (names == 'horns') & (p[..., 0] * s > 0) & on
        horn, along = wound(surf, HORN, mine, body.horn_points(s))
        horn = mix(swatch.toned(horn, mine, BONE, contrast=1.1, hues=0.7), TIP, 0.85 * smooth(0.45, 0.97, along))
        col = np.where(mine[..., None], mix(col, horn, smooth(0.02, 0.16, along + 0.10 * (fine - 0.5))), col)
    for name in ('hoof', 'handL', 'handR'):
        o, u, v, w = body.limb_frame(name)
        rel = (p - o) / body.GROW
        reach, hook, high = rel @ u, rel @ v, rel @ w
        mine = (names == name) & on
        hide = swatch.toned(swatch.laid(surf, HIDE, SET, u, seed=9, on=mine, wide=0.16), mine, DARK, contrast=1.25, hues=0.4)
        if name == 'hoof':
            horn = mine & (reach > 0.44)
            nail = swatch.toned(swatch.laid(surf, CLAW, NAIL, u, seed=13, on=horn, wide=0.08), horn, WALL, contrast=0.8, hues=0.4)
            nail = mix(nail * 0.62, nail * 1.25, smooth(0.62, 0.72, reach))  # paler and worn at its edge
            share = smooth(0.475, 0.50, reach + 0.03 * (fine - 0.5))
        else:
            hide = hide * (1.0 + 0.30 * smooth(0.0, 0.06, hook) * smooth(0.5, 0.42, reach))[..., None]  # the palm, paler
            thumb = np.abs(high) > 0.165
            root = np.where(thumb, 0.062, 0.116)
            horn = mine & (hook > root - 0.012) & (reach > 0.40)
            nail = swatch.toned(swatch.laid(surf, CLAW, NAIL, v, seed=13, on=horn, wide=0.06), horn, BONE, contrast=0.9, hues=0.6)
            nail = mix(nail, TIP, 0.8 * smooth(root + 0.02, root + 0.095, hook))
            share = smooth(root - 0.004, root + 0.004, hook) * (reach > 0.40)
        hide = mix(col, hide, smooth(0.15, 0.27, reach + 0.05 * (fine - 0.5))) * (0.45 + 0.62 * surf.ao)[..., None]
        col = np.where(mine[..., None], np.where(horn[..., None], mix(hide, nail, share), hide), col)

    # 3. its eyes, each looking the way it stands out of the mass; the first is the blemished one
    swirl = kit.noise(9.0, seed=21, octaves=3)
    for i, (eye, look) in enumerate(zip(body.EYES, LOOKS)):
        col = eyed(surf, col, eye, look, i == 0, swirl)
    return np.clip(col, 0, 1) * on[..., None], np.zeros(on.shape)
