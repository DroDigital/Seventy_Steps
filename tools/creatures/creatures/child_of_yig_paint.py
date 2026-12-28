"""
A rattler's hide (the brood's sheet, docs/creature_models/child_of_yig.md). What the tale gives ("The Curse of Yig"), a "brown-speckled mass of wriggling
rattlesnakes": a tan back speckled in brown, brown blotches down the spine, each with a darker edge and a pale line about it as a prairie rattler has them,
drawn together into rings before the rattle; the belly pale, widest and palest under the jaw; the rattle dry horn, ringed darker; the eyes dark, lit of
nothing. The snake is built in code and no generator ever made it, so it is dressed in what the generator made for its father Yig (wear_swatch.py, 2026-12-28):
the scales of his back, tanned, and the broad plates of his belly, wound along the snake as it lies: as many rows about its thin neck as about its middle.
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter1d, map_coordinates
from scipy.spatial import cKDTree

import wear_swatch as swatch
from wear_retouch import shown

SCALES = ('yig_a4', 180, (-0.045, 0.05, 0.215, 0.42), 270)  # his back over the coil: diamonds, their tips down
PLATES = ('yig_a4', 0, (-0.049, 0.032, 0.30, 0.52), 270)  # the plates down his breast
SCALE, PLATE = 0.40, 0.17  # metres he would stand, as large as his scales and his plates are laid here (where the snake is THICK)
THICK, THIN = 0.02, 0.011  # half its thickness there, and where its scales grow no smaller

TAN = np.array([0.660, 0.545, 0.375])
BROWN = np.array([0.285, 0.190, 0.118])  # the blotches down the back, and the speckles
DARK = np.array([0.130, 0.088, 0.058])  # each blotch's edge
PALE = np.array([0.850, 0.760, 0.565])  # the line about it
BELLY = np.array([0.800, 0.735, 0.560])
CHIN = np.array([0.880, 0.830, 0.680])
HORN = np.array([0.700, 0.600, 0.420])  # the rattle
GUM = np.array([0.560, 0.360, 0.320])
EYE = np.array([0.055, 0.042, 0.030])
GLEAM = np.array([0.74, 0.70, 0.58])


def smooth(lo, hi, x):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    return a + (b - a) * np.clip(t, 0, 1)[..., None]


def turned(v, axis, angle):
    """A vector turned about an axis (radians)."""
    return v * np.cos(angle) + np.cross(axis, v) * np.sin(angle) + axis * (axis @ v) * (1 - np.cos(angle))


class Line:
    """The snake's middle from its rattle to its snout, a step of half a millimetre at a time: `at` the places, `far` how far along (metres), `thick` half its
    thickness, `rows` how far along in thicknesses, `ahead` which way it runs there and `back` which way its back faces. It lies belly down and holds its
    head level; what twist that asks for is taken up in the foot of the raised neck."""

    def __init__(self, mod):
        points = np.array([*mod.BODY, mod.SNOUT], float)
        girth = np.array([*mod.GIRTH, 0.012])
        far = np.r_[0.0, np.cumsum(np.linalg.norm(np.diff(points, axis=0), axis=1))]
        self.far = np.arange(0.0, far[-1], 0.0005)
        self.at = np.stack([gaussian_filter1d(np.interp(self.far, far, points[:, k]), 16, mode='nearest') for k in range(3)], 1)
        self.thick = np.interp(self.far, far, girth)
        self.rows = np.cumsum(0.0005 / np.maximum(self.thick, THIN))
        self.ahead = np.gradient(self.at, axis=0)
        self.ahead /= np.linalg.norm(self.ahead, axis=1, keepdims=True)
        up = np.array([0.0, 1.0, 0.0]) - self.ahead * self.ahead[:, 1:2]
        self.back = up / np.maximum(np.linalg.norm(up, axis=1, keepdims=True), 1e-6)
        foot, nape = np.searchsorted(self.far, [far[7] - 0.012, far[8] + 0.012])
        carried = [self.back[foot]]
        for i in range(foot + 1, nape + 1):
            v = carried[-1] - self.ahead[i] * (carried[-1] @ self.ahead[i])
            carried.append(v / np.linalg.norm(v))
        last, to = carried[-1], self.back[nape]
        twist = np.arctan2(np.cross(last, to) @ self.ahead[nape], last @ to)
        for i, v in enumerate(carried):
            self.back[foot + i] = turned(v, self.ahead[foot + i], twist * smooth(0, nape - foot, float(i)))

    def of(self, p):
        """For each place: which step of the line is nearest, and how far round from the back it lies (radians, its left positive)."""
        near = cKDTree(self.at).query(p, workers=-1)[1]
        off, ahead, back = p - self.at[near], self.ahead[near], self.back[near]
        side = np.cross(back, ahead)
        return near, np.arctan2((off * side).sum(1), (off * back).sum(1))


def wound(surf, kind, size, rows, round_):
    """A kind of matter wound along the snake, its top toward the head: Oklab, one row a texel. It is laid again and again along the line, each length over the
    end of the last where the two are of one height, so that the rows of scales run on."""
    what, per = swatch._grained(surf, kind, size)
    ok = what.evened(0.75, 0.2 * what.on.shape[1])
    high = (ok[..., 0] - ok[..., 0].mean()) / ok[..., 0].std()
    h, w = what.on.shape
    x = np.clip(w / 2 + round_ * THICK * per, 1, w - 2) if kind is PLATES else np.abs((round_ * THICK * per + w / 2) % (2 * w) - w)
    length, y = 0.92 * h, rows * THICK * per
    ink, stand = [], []
    for k in range(2):
        turn = (y / length + 0.5 * k) % 1.0
        at = np.stack([0.96 * h - turn * length, np.clip(x + 0.31 * w * k * (kind is not PLATES), 0, 2 * w)])
        at[1] = np.where(at[1] > w - 1, 2 * (w - 1) - at[1], at[1])
        ink.append(np.stack([map_coordinates(ok[..., c], at, order=1, mode='reflect') for c in range(3)], -1))
        stand.append(1 - np.abs(2 * turn - 1) + 0.12 * np.clip(map_coordinates(high, at, order=1, mode='reflect'), -2, 2))
    return ink[0] + (ink[1] - ink[0]) * smooth(-0.06, 0.06, stand[1] - stand[0])[:, None]


def page_of(on, ok):
    """The page with those colours (Oklab) on the texels that are `on`, as they are displayed, 0..1."""
    page = np.zeros((*on.shape, 3), np.float32)
    page[on] = shown(ok) / 255.0
    return page


def paint(surf, kit, skin, mod, sk):
    on = surf.mask
    p, n = surf.pos[on], surf.nrm[on]
    bone = np.array(sk.names)[surf.bone[on]]
    line = Line(mod)
    near, round_ = line.of(p)
    rows, far = line.rows[near], line.far[near]
    wide, end = np.abs(round_), line.far[-1]
    fine, broad, grain = kit.noise(150.0, seed=5)[on], kit.noise(45.0, seed=3)[on], kit.noise(260.0, seed=9, octaves=2)[on]
    head = np.isin(bone, ['head', 'jaw'])

    # 1. the scales of the back, tanned; brown speckles all over them
    scales = swatch.toned(page_of(on, wound(surf, SCALES, SCALE, rows, round_)), on, TAN, contrast=1.3, hues=0.35)[on]
    shade = scales / TAN  # what each scale has of light and dark
    col = scales * (0.88 + 0.24 * broad)[:, None]
    col = mix(col, BROWN * shade, 0.8 * smooth(0.57, 0.66, grain) * smooth(0.40, 0.55, fine))

    # 2. the blotches down the spine, darker at the edge, a pale line about each; smaller ones on the flanks between them; rings before the rattle
    beat = 2.9
    tail = smooth(0.26, 0.15, far)
    u, v = (rows / beat) % 1.0 - 0.5, (rows / beat + 0.5) % 1.0 - 0.5
    ragged = 0.35 * (broad - 0.5) + 0.75 * (fine - 0.5) + 0.75 * (grain - 0.5)  # (its edge runs from scale to scale)
    reach = 1.30 + 1.6 * tail
    blot = (np.abs(u) / 0.36) ** 1.5 + (wide / reach) ** (1.6 + 3 * tail) + ragged
    spot = np.hypot(v / 0.20, (wide - 1.62) / 0.36) + 0.8 * ragged + 9.0 * (tail > 0.4)
    body = smooth(end - 0.035, end - 0.055, far)
    for ring, inner in ((blot, 0.62), (spot, 0.5)):
        col = mix(col, PALE * shade, 0.8 * smooth(1.42, 1.22, ring) * body)
        col = mix(col, DARK * shade, smooth(1.12, 1.0, ring) * body * (0.7 + 0.6 * grain))
        col = mix(col, BROWN * shade, smooth(inner + 0.12, inner - 0.05, ring) * body * (1 - 0.8 * tail))

    # 3. the belly's plates, pale; widest and palest under the jaw
    page = page_of(on, wound(surf, PLATES, PLATE, rows, np.where(round_ > 0, round_ - np.pi, round_ + np.pi)))
    throat = smooth(end - 0.15, end - 0.07, far)
    under = wide > 1.3
    lies = np.zeros(on.shape, bool)
    lies[on] = under
    plates = swatch.toned(page, lies, BELLY, contrast=1.15, hues=0.8)[on]
    plates = plates * mix(np.ones(3), CHIN / BELLY, throat)
    edge = 2.02 - 0.42 * throat
    col = mix(col, plates, smooth(edge - 0.09, edge + 0.09, wide + 0.15 * (broad - 0.5)) * under)

    chin = swatch.toned(page_of(on, wound(surf, SCALES, SCALE, rows, round_)), on, CHIN, contrast=0.7, hues=0.2)[on]
    col = mix(col, chin, (bone == 'jaw') * smooth(0.156, 0.1535, p[:, 1]))

    # 4. the head: a dark band through each eye to the corner of the jaw, pale above it and below; the inside of the mouth flesh
    eyes = [np.array(mod.ANCHORS[k][1]) for k in ('eyeL', 'eyeR')]
    drop = p[:, 1] - (eyes[0][1] - 0.35 * (eyes[0][2] - p[:, 2]))  # over or under the line that falls from the eye to the back of the jaw
    behind = head & (np.abs(p[:, 0]) > 0.006) & (p[:, 2] < eyes[0][2] + 0.012) & (p[:, 1] > 0.143)
    col = mix(col, PALE * shade, 0.85 * smooth(0.0068, 0.0052, np.abs(drop)) * behind)
    col = mix(col, DARK * 1.3 * shade, smooth(0.0040, 0.0030, np.abs(drop)) * behind)
    lips = head & (p[:, 2] > 0.130)  # the line of the shut mouth, from the snout back
    col = mix(col, DARK, 0.85 * smooth(0.0016, 0.0008, np.abs(p[:, 1] - 0.1520)) * lips)
    inside = head & (np.abs(p[:, 1] - 0.1505) < 0.004) & (surf.ao[on] < 0.55) & (np.abs(n[:, 1]) > 0.5)
    col = mix(col, GUM, 0.9 * inside)

    # 5. the rattle: dry horn, a dark groove between its rings
    tip = 1.0 - np.linalg.norm(p - np.array(mod.BODY[0]), axis=1) / np.linalg.norm(np.subtract(mod.BODY[1], mod.BODY[0]))
    part = (tip - 0.32) / 0.22
    groove = np.abs((part % 1.0) - 0.5) * 2  # 1 in the groove between two rings, 0 at the middle of one
    groove = 1 - groove
    horn = HORN * (1.05 - 0.75 * smooth(0.62, 0.95, 1 - groove) + 0.25 * (fine - 0.5))[:, None]
    col = mix(col, horn, smooth(0.20, 0.23, tip) * (bone == 'tail3'))

    col = col * (0.55 + 0.5 * surf.ao[on])[:, None]

    # 6. the eyes: dark, wet, nothing of them lit
    for e in eyes:
        away = np.linalg.norm(p - e, axis=1)
        col = mix(col, EYE, smooth(0.0062, 0.0046, away))
        col = mix(col, GLEAM, 0.85 * smooth(0.0018, 0.0010, np.linalg.norm(p - e - [0.0, 0.0022, 0.0014], axis=1)))
    out = np.zeros((*on.shape, 3))
    out[on] = np.clip(col, 0, 1)
    return out, np.zeros(on.shape)
