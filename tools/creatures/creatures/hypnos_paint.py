"""
Hypnos's two pages (docs/creature_models/hypnos.md): a man of black and white, and one dark red. Tripo's own textures found again on the
joined mesh, each shell from the body it was drawn from: the head's marble and raven locks, the coat's black cloth, the hands' marble; the
marble laid well under white (LEVEL), or by lantern and moon the brow "white as the marble of Pentelicus" would burn out the drawing on it.
The poppies are the tale's ("poppy-crowned"), Tripo's own dark red.

The second page is the same man after "It is hideous to see wrinkles form and hair whiten almost before one's eyes": the same locks,
beard and brows "snow-white", and "deep lines in the face"; nothing else differs, so that the page can turn as one looks (`TURN`).

Since 2026-12-28 he wears the generator's own pictures (hypnos_wear.py), as light as they came; of the first page only the inside of his
mouth is seen. What the second changes from the first is carried over to those pictures (wear_skins.py), and is a picture of its own.
"""

from __future__ import annotations

import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

import hypnos_body as made
import hypnos_crown as crown
import hypnos_face as face
import hypnos_hands
import hypnos_mouth
import tripo_paint as tp

smooth = made.smooth

LEVEL = 0.55  # Tripo's marble laid at this much of its light: by lantern at 2.6 m a paler face burnt white, its eyes and beard lost
MARBLE = np.array([0.80, 0.79, 0.765])  # the marble where Tripo had none to give (the neck in the collar, a finger's inside)
RAVEN = 1.35  # the hair's black lifted, so that the locks are told apart by night
CLOTH = 0.100  # how light the coat's black is, at a fold's lit edge about twice as light: it must part from the night
WEAVE = ((0.0, 0.5, 0.85, 1.0), (0.50, 0.66, 1.08, 1.75))  # Tripo's own light and dark in it, ranked from its darkest to its lightest, to shares of CLOTH
THROAT = np.array([0.080, 0.012, 0.014])  # the mouth's inside
PETAL = 1.12
SNOW = 0.79 * np.array([1.0, 1.0, 0.99])  # the whitened hair, "snow-white"; its lit locks are lighter than this, and told apart by lantern
BEARD_AT = ((0.0, 0.06, 0.10, 0.14, 0.18, 0.22, 0.26), (0.232, 0.240, 0.270, 0.325, 0.40, 0.47, 0.55))  # the beard's upper edge, by how far across
BROW_AT = ((0.03, 0.08, 0.14, 0.19, 0.23), (0.622, 0.640, 0.650, 0.640, 0.620))  # and the brows' line
LINES = (  # the creases of his age in the head's units: whose side (0 both), a run of points (across, up), its half width, its depth
    (1, ((-0.02, 0.703), (0.03, 0.716), (0.085, 0.711), (0.130, 0.694)), 0.0075, 0.20),
    (-1, ((0.022, 0.696), (0.070, 0.708), (0.125, 0.699), (0.160, 0.680)), 0.0070, 0.17),
    (1, ((0.045, 0.748), (0.100, 0.744), (0.135, 0.731)), 0.0065, 0.14),
    (-1, ((-0.015, 0.739), (0.045, 0.753), (0.092, 0.749)), 0.0070, 0.16),
    (0, ((0.014, 0.642), (0.021, 0.620), (0.019, 0.602)), 0.0060, 0.22),
    (0, ((0.062, 0.415), (0.090, 0.380), (0.110, 0.335), (0.116, 0.295), (0.110, 0.262)), 0.0100, 0.26),
    (0, ((0.200, 0.556), (0.226, 0.566), (0.246, 0.582)), 0.0052, 0.18),
    (0, ((0.200, 0.546), (0.228, 0.544), (0.250, 0.550)), 0.0052, 0.18),
    (0, ((0.198, 0.536), (0.222, 0.524), (0.242, 0.512)), 0.0052, 0.16),
)
SUNK = (  # and what is sunk in shadow, seen from farther off: about (+-across, up), how wide, how high, how deep; the pouches, the cheeks
    (0.130, 0.513, 0.052, 0.015, 0.28), (0.138, 0.486, 0.050, 0.013, 0.16), (0.215, 0.655, 0.034, 0.050, 0.16),
)
HOLLOW = ((0.226, 0.420), (0.190, 0.384), (0.160, 0.338)), 0.058, 0.17  # and each cheek under its bone, from the ear down toward the mouth: how wide the shade is, how deep


def shells(surf, sk):
    """Which shell each texel is of (hypnos_body.PARTS; 4 and on the poppies, one by one): the one most of its connected piece lies on (point by
    point, the skirt under his fingertips was taken here and there for the hand, and stood marble white)."""
    lod = surf.lod
    P, _, part = made.joined()
    near = part[cKDTree(P).query(lod['pos'])[1]]
    at = np.unique(np.round(lod['pos'], 5), axis=0, return_inverse=True)[1].ravel()  # (a page's seams split its points)
    a, b = at[lod['tris'][:, [0, 1]].ravel()], at[lod['tris'][:, [1, 2]].ravel()]
    piece = connected_components(coo_matrix((np.ones(len(a)), (a, b)), shape=(at.max() + 1,) * 2), directed=False)[1][at]
    votes = np.zeros((piece.max() + 1, len(made.PARTS)))
    np.add.at(votes, (piece, near), 1.0)
    of = votes.argmax(1)[piece]
    owner = np.array(sk.names)[lod['bi'][np.arange(len(lod['pos'])), lod['bw'].argmax(1)]]
    for i, name in enumerate(crown.BONES):
        of = np.where(owner == name, len(made.PARTS) + i, of)
    first = of[lod['tris'][:, 0]]
    return np.where(surf.mask, first[np.maximum(surf.tri, 0)], -1)


def _marble(shade):
    return MARBLE * np.clip(shade, 0.0, 1.2)[..., None]


def _haired(u, lum, column):
    """How much each texel of the head is hair, by where it is and how dark: the locks, the beard, the brows; a shadow on the face is none."""
    a, y = np.abs(u[:, 0]), u[:, 1]
    bare = made._bare(u) * smooth(0.02, 0.10, u[:, 2])
    locks = smooth(0.42, 0.24, lum) * (1.0 - bare)
    edge = np.interp(a, BEARD_AT[0], BEARD_AT[1])
    beard = smooth(0.52, 0.32, lum) * smooth(edge + 0.012, edge - 0.012, y)
    over = np.interp(a, BROW_AT[0], BROW_AT[1])
    brows = smooth(0.40, 0.22, lum) * smooth(0.032, 0.018, np.abs(y - over)) * smooth(0.235, 0.215, a) * (u[:, 2] > 0.15)
    hairline = smooth(0.24, 0.13, lum) * smooth(0.60, 0.66, y)
    return np.maximum.reduce([locks, beard, brows, hairline]) * (1.0 - column)


EVEN_AT = (  # from how far across his left side's colours are taken for his right's, and over how wide a step, by height
    (0.25, 0.40, 0.46, 0.50, 0.600, 0.620, 0.665, 0.685, 0.76), (0.06, 0.07, 0.10, 0.195, 0.205, 0.020, 0.020, 0.10, 0.12),
    (0.10, 0.10, 0.09, 0.05, 0.05, 0.03, 0.03, 0.09, 0.10),
)


def _evened(p, u, col):
    """The face's sides as one: Tripo laid a brown shadow over his right cheek, temple and brow, so there his left's colour is taken,
    mirrored; the eye keeps its own."""
    a, y = np.abs(u[:, 0]), u[:, 1]
    inner, step = np.interp(y, EVEN_AT[0], EVEN_AT[1]), np.interp(y, EVEN_AT[0], EVEN_AT[2])
    k = smooth(inner, inner + step, a) * (u[:, 0] < 0) * smooth(-0.02, 0.06, u[:, 2]) * smooth(0.80, 0.74, y)
    near = np.nonzero(k > 0.0)[0]
    if len(near):
        other = made.head().colour(p[near] * np.array([-1.0, 1.0, 1.0]))
        col = col.copy()
        col[near] += (other - col[near]) * k[near, None]
    return col


def _head(p, ao):
    """The head's colours and how much of each texel is hair (its locks, its beard, its brows)."""
    u = made._own(p)
    col = _evened(p, u, made.head().colour(p))
    lum = tp.luma(col)
    a = np.abs(u[:, 0])
    col = _pale_ears(p, col, lum)
    lum = _shaven(a, u, tp.luma(col))
    column, tone = _neck(p, ao)
    col = col + (_marble(tone) - col) * column[:, None]  # Tripo's own neck is a brown shadow
    ball = (np.abs(a - 0.134) < 0.064) & (u[:, 1] > np.interp(a, face.ACROSS, face.LOWER) - 0.003) & (u[:, 1] < np.interp(a, face.ACROSS,
            face.UPPER) + 0.003) & (u[:, 2] > 0.2)
    dark = _haired(u, lum, column) * ~ball
    skin = _lipped(a, u, _skin(col, lum, np.ones(len(col)))) * (1.0 - column)[:, None] + col * column[:, None]
    out = skin * LEVEL + (col * RAVEN - skin * LEVEL) * dark[:, None]
    eye = col * np.where(lum > 0.5, 0.9, 0.8)[:, None]
    rim = smooth(0.25, 0.45, lum) * smooth(0.0, 0.025, col[:, 0] - col[:, 2])  # (the lids' pale edge: marble too; the glint is blue)
    return np.where(ball[:, None], eye + (out - eye) * rim[:, None], out), dark, u


def _neck(p, ao):
    """How much each texel is the bare throat's, up the neck and out under the jaw to where the beard hangs, and the one tone it is of:
    darker down in the collar and in under the beard."""
    ahead = 0.045 + 0.045 * smooth(0.062, 0.040, np.abs(p[:, 0]))
    bare = np.maximum(smooth(1.762, 1.735, p[:, 1]) * smooth(ahead + 0.018, ahead - 0.004, p[:, 2]), smooth(1.69, 1.675, p[:, 1]))
    under = smooth(0.046, 0.064, p[:, 2]) * smooth(1.690, 1.700, p[:, 1])  # (the jaw's underside, which the light seldom finds: paler for it)
    down = 0.16 + 0.84 * np.maximum(smooth(1.655, 1.742, p[:, 1]), under)
    return bare, (0.62 + 0.38 * ao) * down * (1.0 + 0.16 * under) * (1.0 - 0.30 * smooth(0.070, 0.104, p[:, 2]))


def _pale_ears(p, col, lum):
    """The ears' insides, which Tripo left the brown of a shadow, as the marble in shadow."""
    brown = (col.max(1) - col.min(1)) / np.maximum(col.max(1), 1e-3)
    ear = smooth(0.076, 0.084, np.abs(p[:, 0])) * smooth(1.780, 1.790, p[:, 1]) * smooth(1.880, 1.870, p[:, 1])
    ear = ear * smooth(-0.022, -0.012, p[:, 2]) * smooth(0.078, 0.068, p[:, 2]) * smooth(0.12, 0.18, brown) * smooth(0.08, 0.13, lum)
    return col + (_marble(0.48 + 0.75 * lum) - col) * ear[:, None]


def _shaven(a, u, lum):
    """The skin's light with the brown shadow about the lips lifted out of it, which smears as the mouth opens; the nostrils kept."""
    y = u[:, 1] - hypnos_mouth.LINE
    about = smooth(0.17, 0.12, a) * smooth(-0.050, -0.030, y) * smooth(0.072, 0.052, y) * (u[:, 2] > 0.25)
    return lum + np.maximum(0.78 - lum, 0.0) * 0.72 * about


def _lipped(a, u, skin):
    """The lips drawn on the marble: a little duller than the face, and dark where they meet."""
    y = u[:, 1] - hypnos_mouth.LINE
    across = np.sqrt(np.clip(1.0 - (a / 0.100) ** 2, 0.0, 1.0))
    lip = smooth(1.15, 0.85, np.where(y > 0.0, y / (0.030 * across + 1e-3), -y / (0.040 * across + 1e-3))) * (u[:, 2] > 0.25) * (a < 0.100)
    seam = np.exp(-((y / 0.0052) ** 2)) * smooth(0.112, 0.094, a) * (u[:, 2] > 0.25)
    return skin * (1.0 - lip[:, None] * np.array([0.10, 0.19, 0.20])) * (1.0 - 0.70 * seam)[:, None]


def _skin(col, lum, share):
    """The face as marble: the brown that Tripo laid in its shadows brought near the stone's own grey, and lifted a little."""
    lifted = lum + np.maximum(0.60 - lum, 0.0) * 0.30 * smooth(0.10, 0.25, lum)
    stone = lifted[:, None] * MARBLE / tp.luma(MARBLE)
    return col + (stone - col) * (0.72 * share)[:, None]


def _coat(p, ao):
    """Black cloth all over, of the black Tripo gave it: the light and dark it painted in its folds, drawn apart, and nowhere the marble of
    the hands it had made with it."""
    told = made.coat().colour(p)
    lum = tp.luma(told)
    pale = smooth(0.17, 0.26, lum)
    middle = float(np.median(lum[pale == 0.0]))
    lit = lum + (middle - lum) * pale
    ranked = np.sort(lit[:: max(1, len(lit) // 20000)])
    rank = np.searchsorted(ranked, lit) / len(ranked)
    hue = (told + 0.03) / (lum + 0.03)[:, None]  # (black has little hue to go by)
    hue += (np.median(hue[pale == 0.0], axis=0) - hue) * pale[:, None]
    return hue * (CLOTH * np.interp(rank, WEAVE[0], WEAVE[1]))[:, None]


def _hand(p, side, ao):
    q = p * np.array([float(side), 1.0, 1.0])
    col = hypnos_hands.body().colour(q)
    lum = tp.luma(col)
    bad = smooth(0.42, 0.30, lum)[:, None]  # (cloth, or the shadow where two fingers touched)
    col = col + (_marble(0.80 + 0.2 * ao) - col) * bad
    return _skin(col, tp.luma(col), np.ones(len(col))) * LEVEL


def paint(surf, kit, skin_name, mod, sk):
    of = shells(surf, sk)
    col = np.zeros(surf.pos.shape)
    hairs, units = np.zeros(surf.mask.shape), np.zeros(surf.pos.shape)
    for i, name in enumerate(made.PARTS):
        m = of == i
        if not m.any():
            continue
        p, ao = surf.pos[m], surf.ao[m]
        if name == 'coat':
            col[m] = _coat(p, ao)
        elif name == 'head':
            col[m], hairs[m], units[m] = _head(p, ao)
        else:
            col[m] = _hand(p, 1 if name == 'handL' else -1, ao)
    for i in range(len(crown.BONES)):
        m = of == len(made.PARTS) + i
        if m.any():
            col[m] = crown.colour(surf.pos[m], surf.nrm[m], i) * PETAL
    if skin_name == 'white':
        head = of == 1
        col[head] = _aged(col[head], hairs[head], units[head], kit.noise(60.0, seed=7, octaves=2)[head], kit.noise(22.0, seed=19, octaves=2)[head])
    within = hypnos_mouth.inside(surf.pos) * (of == 1)
    col = col + (THROAT - col) * within[..., None]
    col *= (0.80 + 0.22 * surf.ao)[..., None]
    return np.clip(col, 0, 1) * surf.mask[..., None], np.zeros(surf.mask.shape)


def _aged(col, dark, u, fine, slow):
    """The head's texels as the second page has them: every hair white, its painted locks kept, and the face creased and sunk: no line
    level, none unbroken, each with a paler ridge of skin under it."""
    lum = tp.luma(col)
    lock = np.clip(lum / 0.115, 0.0, 1.6)  # the lock's own light and dark
    snow = SNOW * (0.56 + 0.40 * lock + 0.10 * (fine - 0.5))[:, None]
    hair = np.maximum(smooth(0.04, 0.35, dark), _fringed(u, lum)) * (1.0 - _no_hair(u, lum))
    out = col + (snow - col) * hair[:, None]
    ahead = (u[:, 2] > 0.05) * (1.0 - hair)
    crease, ridge = np.zeros(len(col)), np.zeros(len(col))
    for side, run, half, depth in LINES:
        x = np.abs(u[:, 0]) if side == 0 else side * u[:, 0]
        d, up = _off(run, x + 0.016 * (fine - 0.5), u[:, 1] + 0.030 * (slow - 0.5))
        kept = smooth(0.30, 0.55, fine + 0.35 * (slow - 0.5))  # (broken as it goes)
        crease = np.maximum(crease, depth * (0.55 * np.exp(-(d / (2.4 * half)) ** 2) + 0.35 * np.exp(-(d / (0.8 * half)) ** 2)) * kept)  # (a fold of flesh, with a fine line at its bottom)
        ridge = np.maximum(ridge, 0.35 * depth * np.exp(-((up + 1.9 * half) / half) ** 2) * (d < 3.2 * half) * kept)
    run, wide, depth = HOLLOW
    sunk = depth * np.exp(-(_off(run, np.abs(u[:, 0]), u[:, 1])[0] / wide) ** 2) * (0.8 + 0.4 * (slow - 0.5))
    for x, y, wide, high, depth in SUNK:
        sunk = np.maximum(sunk, depth * np.exp(-((np.abs(u[:, 0]) - x) / wide) ** 2 - ((u[:, 1] - y) / high) ** 2) * (0.75 + 0.5 * (slow - 0.5)))
    return out * ((1.0 - crease * ahead) * (1.0 - sunk * ahead) * (1.0 + ridge * ahead))[:, None]


def _fringed(u, lum):
    """The black hairs at the edge of what is hair on the first page (its marble is about 0.42 light): they stood as a dark fringe about the whitened brows,
    beard and locks."""
    a, y, z = np.abs(u[:, 0]), u[:, 1], u[:, 2]
    brows = smooth(0.37, 0.30, lum) * smooth(0.040, 0.026, np.abs(y - np.interp(a, BROW_AT[0], BROW_AT[1]))) * smooth(0.250, 0.225, a) * (z > 0.15)
    edge = np.interp(a, BEARD_AT[0], BEARD_AT[1])
    beside = 1.0 - made._bare(np.stack([a + 0.035, y, z], 1))  # (the face's own margin, along the temples and the cheeks)
    near = np.maximum.reduce([smooth(edge + 0.036, edge + 0.014, y) * smooth(0.10, 0.14, z), smooth(0.655, 0.690, y), beside * smooth(0.40, 0.44, y) * (z > 0.06)])
    return np.maximum(brows, smooth(0.30, 0.20, lum) * near)


def _no_hair(u, lum):
    """Where what is dark is a shadow and no hair: the hollows of his ears, his neck between the locks and the beard, and about his mouth down to the beard."""
    a, y, z = np.abs(u[:, 0]) * made.SIZE, u[:, 1] * made.SIZE + made.TOP - made.SIZE, u[:, 2] * made.SIZE + made.AHEAD
    ear = smooth(1.0, 0.8, np.hypot((z - 0.019) / 0.017, (y - 1.833) / 0.022)) * (a > 0.074)
    neck = smooth(1.798, 1.786, y) * smooth(-0.085, -0.075, z) * smooth(0.050, 0.040, z) * smooth(0.15, 0.23, lum)
    mouth = smooth(0.212, 0.226, u[:, 1]) * smooth(0.40, 0.36, u[:, 1]) * smooth(0.130, 0.105, np.abs(u[:, 0])) * (u[:, 2] > 0.1)
    return np.maximum.reduce([ear, neck, mouth])


def _off(run, x, y):
    """How far each (x, y) lies from a run of points, and how far above it."""
    best, above = np.full(len(x), 9.0), np.zeros(len(x))
    for (x0, y0), (x1, y1) in zip(run[:-1], run[1:]):
        dx, dy = x1 - x0, y1 - y0
        t = np.clip(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy), 0.0, 1.0)
        ex, ey = x - (x0 + dx * t), y - (y0 + dy * t)
        d = np.hypot(ex, ey)
        nearer = d < best
        best, above = np.where(nearer, d, best), np.where(nearer, ey, above)
    return best, above
