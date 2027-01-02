"""
Cthulhu's page (docs/creature_models/cthulhu.md): what the sea has made of his hide. The body's colours are the ones Tripo AI gave it from the
picture drawn for him (near-black green hide, the barnacles and the moss of his shoulders, his arms and his back, horn at the ends of his
claws), its light and dark drawn apart so that his folds read from thirty metres off, its moss brought back to green and what is under him
let go darker and wetter. His feelers go from his hide's green to a browner flesh at their ends, creased across, two rows of suckers
along them; his wings are read off their own picture (cthulhu_wings.py); the weed is made here, strand by strand. Only his eyes keep
a light in the dark.

Since 2026-12-28 his hide is the generator's own picture (cthulhu_wear.py, mends/cthulhu.py). What no generator made keeps the page this
painter laid, for the wings' picture is not at hand to lay it anew (wear_kept.py): the wings, the feelers, the weed, the eyes with their lids
and the flaps he bursts into, what of them is his hide turned to the picture's green.
"""

from __future__ import annotations

import numpy as np

import cthulhu_eyes as eyes
import cthulhu_flesh as flesh
import cthulhu_limbs as parts
import cthulhu_pieces as pieces
import cthulhu_source as source
import cthulhu_weed as weed
import cthulhu_wings as wings
import one_skin
import tripo_paint as tp
from paint import _value_noise
from region_skin import smooth


def _rgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255


HIDE, HIGH, DEEP = _rgb('343b33'), _rgb('6f7263'), _rgb('090c0b')  # his hide, where it catches the light, and its folds
MOSS, SLIME = _rgb('4b4a26'), _rgb('232c1f')
SHELL = _rgb('8f856d')
FLESH, PALE, CUP, RIM = _rgb('5a4f42'), _rgb('80705f'), _rgb('2a1d1a'), _rgb('a08d7c')  # a feeler's back, its end, its suckers
WEED, SLOUGH, DRY = _rgb('3d3e20'), _rgb('191b13'), _rgb('716640')
RAW, VEIN, WET = _rgb('4d5c44'), _rgb('1d2a1c'), _rgb('8c9c72')  # within the mantle: the green of its cloud
GOLD, RUST, SLITS = _rgb('f0c534'), _rgb('8c4a10'), _rgb('060505')
SHINE = 0.42  # how much of their own colour his eyes keep in the dark
MIDDLE, OPENED = 0.241, 0.062  # what Tripo AI painted, how light it is by the middle, and how far from that the whole of its light and dark goes: opened out to a hide's
KEPT = 0.62  # how much of each texel's own hue is Tripo AI's, the rest his hide's


def _mix(a, b, k):
    return a + (b - a) * np.clip(np.asarray(k, float), 0.0, 1.0)[..., None]


def _many(c, n):
    return np.tile(c, (n, 1))


# --- the hide ---

def _relief():
    """For each point of the skin as Tripo AI made it, how far it stands from the skin smoothed about it (metres: a fold under 0), fine and broad."""
    P, N, T = flesh._trunk()
    return one_skin.kept(source.ID, 'relief', ('v1', len(P), round(float(P.sum()), 1)), lambda: _measured(P, N, T))


def _measured(P, N, T):
    from scipy.sparse import coo_matrix
    a, b = T.ravel(), np.roll(T, -1, 1).ravel()
    A = coo_matrix((np.ones(2 * len(a)), (np.r_[a, b], np.r_[b, a])), shape=(len(P), len(P))).tocsr()
    A.data[:] = 1.0
    deg = np.asarray(A.sum(1)).ravel()[:, None]
    out, Q = [], P.copy()
    for rounds in (8, 60):
        for _ in range(rounds):
            Q = 0.5 * Q + 0.5 * (A @ Q) / deg
        out.append(((P - Q) * N).sum(1))
    return out


def _at_skin(q):
    from scipy.spatial import cKDTree
    d, i = cKDTree(flesh._trunk()[0]).query(q, k=3, workers=-1)
    w = 1.0 / np.maximum(d, 1e-3)
    w /= w.sum(1, keepdims=True)
    return [(v[i] * w).sum(1) for v in _relief()]


def _hide(q, nrm):
    """His hide at points of his skin."""
    raw, fine, broad = one_skin.kept(source.ID, f'hide_{len(q)}', ('v1', flesh.SHAPE, round(float(q.sum()), 2)), lambda: [source.made().colour(q), *_at_skin(q)])
    lum = tp.luma(raw)
    grey = np.clip(1.0 + (lum - MIDDLE) / OPENED, 0.12, 3.0)
    hue = raw / np.maximum(lum, 0.02)[:, None]
    green = np.clip((raw[:, 1] - 0.5 * (raw[:, 0] + raw[:, 2])) / np.maximum(lum, 0.03), -0.3, 1.0)
    mottle = 0.6 * _value_noise(q * 0.42, 3) + 0.4 * _value_noise(q * 1.3, 5)
    col = _mix(_many(HIDE, len(q)), hue * tp.luma(HIDE), KEPT) * ((0.28 + 0.72 * grey) * (0.72 + 0.56 * mottle))[:, None]
    col = _mix(col, HIGH * (0.55 + 0.45 * np.minimum(grey, 1.4))[:, None], 0.42 * smooth(0.004, 0.055, fine) * smooth(-0.2, 0.5, nrm[:, 1]))  # (worn and wet along every ridge)
    col = _mix(col, DEEP, 0.70 * smooth(-0.014, -0.065, fine) + 0.45 * smooth(-0.035, -0.150, broad))
    u = q / source.S - [0.0, 0.0, source.AHEAD]
    grown_over = np.clip(smooth(0.42, 0.72, u[:, 1]) * smooth(0.06, 0.20, np.abs(u[:, 0]) - 0.6 * np.minimum(u[:, 2], 0.0)) + smooth(0.24, 0.29, np.abs(u[:, 0])) * smooth(0.34, 0.42, u[:, 1]), 0.0, 1.0)
    moss = smooth(0.045, 0.130, green + 0.05 * (mottle - 0.5)) * (0.55 + 0.45 * grown_over) + 0.45 * grown_over * smooth(0.52, 0.72, _value_noise(q * 0.9, 9)) * smooth(0.0, 0.6, nrm[:, 1] + 0.4)
    moss = np.maximum(moss, smooth(2.6, 0.5, _from_weed(q) + 1.2 * (mottle - 0.5)))
    col = _mix(col, _mix(_many(SLIME, len(q)), MOSS, 0.25 + 0.6 * np.minimum(grey, 1.5) / 1.5) * (0.60 + 0.40 * np.minimum(grey, 1.6))[:, None], 0.72 * moss)
    pale = smooth(1.55, 2.3, grey) * (green < 0.10)
    col = _mix(col, SHELL * (0.65 + 0.25 * np.minimum(grey / 2.5, 1.4))[:, None], 0.62 * pale * (0.35 + 0.65 * grown_over))
    col = col * (0.72 + 0.28 * smooth(0.0, 0.30, u[:, 1]))[:, None]  # (his feet stand in the ooze)
    return np.clip(col, 0.0, 0.92)


def _from_weed(q):
    """How far each point is from the nearest curtain's root (metres): the hide is overgrown there."""
    from scipy.spatial import cKDTree
    lines = np.concatenate([weed._on_line(k, np.linspace(0.0, 1.0, 24))[0] for k in weed.LINES])
    return cKDTree(np.concatenate([lines, lines * [-1.0, 1.0, 1.0]])).query(q, workers=-1)[0]


# --- the feelers ---

ROWS, APART, WIDE = 0.105, 0.80, 0.36  # two rows of suckers: turns either side of the underside's middle, girths from one to the next, and how wide each is in girths


def _feeler(name, where, p):
    """A feeler's hide at `where` (how far round: 0 and 1 the middle of its underside; metres along)."""
    turn, y = where[:, 0], where[:, 1]
    long = parts.length(name)
    along = np.clip(y / long, 0.0, 1.0)
    line = np.linspace(0.0, long, 400)
    girths = np.interp(y, line, np.concatenate([[0.0], np.cumsum(np.diff(line) / parts.girth(name, (line[1:] / long)))]))  # (how many of its own girths along)
    under = np.minimum(turn, 1.0 - turn)  # 0 the middle of its suckered side, 0.5 the middle of its back
    k = parts.number(name)
    broad, fine = _value_noise(p * 0.55 + 7.0 * k, 12), _value_noise(p * 2.6, 13)
    crease = np.abs(np.modf(girths * 1.15 + 1.1 * _value_noise(p * [2.2, 0.5, 2.2], 14) + 0.25 * np.sin(2 * np.pi * turn + k))[0] - 0.5) * 2.0
    light = (0.62 + 0.55 * broad) * (0.82 + 0.36 * fine) * (0.93 + 0.14 * np.sin(2.7 * k + 0.6))
    back = _mix(_many(HIDE * (1.05 + 0.16 * np.sin(4.3 * k)), len(p)), FLESH, 0.15 + 0.75 * smooth(0.04, 0.50, along)) * light[:, None]
    back = _mix(back, HIGH * light[:, None], 0.62 * smooth(1.9, 0.0, y))  # (its root the face's own hide)
    back = _mix(back, HIGH * 0.95, 0.30 * smooth(0.62, 0.80, fine) * smooth(0.25, 0.45, under))  # (warts, and the wet along its back)
    back = _mix(back, DEEP, 0.55 * smooth(0.20, 0.02, crease) * smooth(0.10, 0.22, under) * (0.45 + 0.55 * broad))
    belly = _mix(_many(FLESH * 0.80, len(p)), PALE, 0.25 + 0.5 * along) * (0.70 + 0.45 * fine)[:, None]
    best = np.full(len(p), 9.0)
    for row, late in ((ROWS, 0.0), (1.0 - ROWS, 0.5)):
        step = np.modf(girths / APART + late)[0] - 0.5
        best = np.minimum(best, np.hypot(step * APART, (turn - row) * 2 * np.pi) / WIDE)
    cup = _mix(_many(CUP, len(p)), RIM, smooth(0.30, 0.62, best))
    belly = _mix(belly, cup, smooth(1.08, 0.86, best) * smooth(0.10, 0.18, along))
    col = _mix(belly, back, smooth(0.17, 0.24, under))
    return _mix(col, PALE * (0.70 + 0.45 * fine)[:, None], 0.40 * smooth(0.62, 1.0, along))


# --- the wings ---

def _picture():
    """The wing's picture with its backdrop painted over from the wing's own edge inward out, 0..1."""
    from PIL import Image
    from scipy import ndimage as ni

    def make():
        im = np.asarray(Image.open(wings.PICTURE).convert('RGB')).astype(float) / 255
        m = ni.binary_erosion(wings._mask(), iterations=3)
        near = ni.distance_transform_edt(~m, return_distances=False, return_indices=True)
        return [im[tuple(near)].astype(np.float32)]
    return one_skin.kept(source.ID, 'wing_picture', ('v1', wings.PICTURE), make)[0]


def _wing(at):
    from scipy import ndimage as ni
    im = _picture()
    c = np.stack([ni.map_coordinates(im[..., k], [at[:, 1], at[:, 0]], order=1, mode='nearest') for k in range(3)], 1)
    lum = tp.luma(c)
    return np.clip(c * np.array([1.0, 0.90, 0.99]) * (0.30 + 1.55 * lum)[:, None], 0.0, 0.9)


# --- the weed ---

def _strands(at, seed):
    """Weed: strands hung side by side, each its own dark or pale, thinner and drier to the end; between them the black of slough."""
    x, y = at[:, 0], at[:, 1]
    x = x + 0.10 * np.sin(1.3 * y + seed) + 0.05 * np.sin(3.7 * y + 2.0 * seed)
    col = _many(SLOUGH, len(at))
    for k, (every, share) in enumerate(((0.42, 0.95), (0.23, 0.75), (0.12, 0.55))):
        i = np.floor(x / every)
        f = np.abs(x / every - i - 0.5) * 2.0
        own = np.modf(np.abs(np.sin(i * 12.9898 + seed * 3.1 + k * 7.7)) * 43758.5453)[0]
        c = _mix(_mix(_many(WEED, len(at)), DRY, 0.75 * own ** 2), SLOUGH, 0.7 * (own < 0.22))
        bead = 0.80 + 0.35 * np.sin(y * (5.0 + 4.0 * own) + 9.0 * own)
        col = _mix(col, c * (bead * (1.0 - 0.45 * f ** 2))[:, None], share * smooth(1.0, 0.55, f) * (own > 0.10))
    return col * 1.15


# --- the pieces ---

def _place(surf, made):
    """Which piece each texel is of (-1: his skin), and its place there: a wing's on the picture, a curtain's on its sheet, a flap's on its own."""
    total = sum(len(e['tris']) for e in made)
    first = len(surf.lod['tris']) - total
    of, where = np.full(surf.mask.shape, -1), np.zeros((*surf.mask.shape, 2))
    pos, tris = surf.lod['pos'], surf.lod['tris']
    at = first
    for i, e in enumerate(made):
        n = len(e['tris'])
        on = surf.mask & (surf.tri >= at) & (surf.tri < at + n)
        if on.any():  # (a mirror's texels are the ones it copies: whichever of the two was laid last says where they are)
            of[on] = i if e['like'] is None else e['like']
            t = surf.tri[on]
            flat = (e['at'][e['tris']] if 'at' in e else e['turns'] if 'turns' in e else e['uv'])[t - at]
            a, b, c = (pos[tris[t, k]] for k in range(3))
            ab, ac, ap = b - a, c - a, surf.pos[on] - a
            d00, d01, d11, d20, d21 = (ab * ab).sum(1), (ab * ac).sum(1), (ac * ac).sum(1), (ap * ab).sum(1), (ap * ac).sum(1)
            den = np.maximum(d00 * d11 - d01 * d01, 1e-12)
            v, w = (d11 * d20 - d01 * d21) / den, (d00 * d21 - d01 * d20) / den
            where[on] = flat[:, 0] * (1 - v - w)[:, None] + flat[:, 1] * v[:, None] + flat[:, 2] * w[:, None]
        at += n
    return of, where


def _ball(p, name):
    """An eye: gold, rust at its rim, a black slit up and down it."""
    c, radius, way = source.eye(name[0], name[1])
    r, u, f = flesh.frame(way, name[0])
    d = (p - c) / radius
    x, y, z = d @ r, d @ u, d @ f
    off, round_ = np.degrees(np.arctan2(np.hypot(x, y), z)), np.arctan2(y, x)
    col = _mix(_many(GOLD, len(p)), RUST, smooth(22.0, 52.0, off)) * (0.82 + 0.25 * np.sin(round_ * 21.0 + 2.0 * np.sin(round_ * 5.0)) ** 2)[:, None]
    slit = np.abs(x) / np.maximum(0.17 * np.sqrt(np.maximum(1.0 - (y / 0.86) ** 2, 0.0)), 1e-6)
    col = _mix(col, SLITS, smooth(1.25, 0.85, slit))
    col = _mix(col, SLITS, smooth(56.0, 72.0, off))
    col = _mix(col, np.array([1.0, 0.98, 0.86]), smooth(0.13, 0.08, np.hypot(x + 0.26, y - 0.34)))
    return col, SHINE * smooth(66.0, 40.0, off) * smooth(0.85, 1.25, slit)


def paint(surf, kit, skin, mod, sk):
    m, p = surf.mask, surf.pos
    made = pieces.pieces()
    of, where = _place(surf, made)
    col, glow = np.zeros(p.shape), np.zeros(m.shape)
    hide = m & (of < 0)
    q, nrm = p[hide], surf.nrm[hide]
    out = _hide(q, nrm)
    for _, c, r, _ in source.eyes():  # the sockets: black about each ball
        out = _mix(out, DEEP, 0.94 * smooth(r + 0.34, r + 0.08, np.linalg.norm(q - c, axis=1)))
    col[hide] = out
    for i, e in enumerate(made):
        on = of == i
        if not on.any():
            continue
        kind, name = e['kind'], (e['bones'][0] or '')[3:]
        if kind == 'eye':
            col[on], glow[on] = _ball(p[on], name)
        elif kind == 'lid':
            c, r, way = source.eye(name[0], name[1])
            fold = np.abs(((where[on][:, 1] / 0.16 + 0.3 * np.sin(6.0 * where[on][:, 0])) % 1.0) - 0.5) * 2.0
            col[on] = _mix(_many(HIDE * 0.95, on.sum()), DEEP, 0.75 * smooth(0.35, 0.02, fold) + 0.5 * smooth(0.10, 0.0, where[on][:, 1])) * (0.75 + 0.5 * _value_noise(p[on] * 5.0, 4))[:, None]
        elif kind in ('web', 'bone', 'horn'):
            col[on] = _wing(where[on])
        elif kind == 'feeler':
            col[on] = _feeler(e['name'], where[on], p[on])
        elif kind == 'weed':
            col[on] = _strands(where[on], float(i % 7) + 0.4)
        elif kind == 'petal':
            col[on] = _hide(p[on], surf.nrm[on])
        elif kind == 'raw':
            w = where[on]
            vein = np.abs(np.sin(w[:, 0] * 3.1 + 1.3 * np.sin(w[:, 1] * 1.7 + i) + 0.8 * np.sin(w[:, 1] * 4.3)))
            c = _mix(_many(RAW, on.sum()), WET, 0.55 * _value_noise(p[on] * 1.4, 6)) * (0.70 + 0.55 * _value_noise(p[on] * 3.3, 7))[:, None]
            col[on] = _mix(c, VEIN, 0.8 * smooth(0.26, 0.04, vein))
    keep = np.isin(of, [i for i, e in enumerate(made) if e['kind'] == 'eye'])
    shade = np.where(keep, 1.0, 0.60 + 0.44 * surf.ao)
    grain = np.where(keep, 1.0, 0.94 + 0.12 * kit.noise(5.0, 5, 1))
    return np.clip(col * (shade * grain)[..., None], 0, 1) * m[..., None], glow * m
