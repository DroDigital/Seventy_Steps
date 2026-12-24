"""
The Great One's page (docs/creature_models/great_ones.md; its own texture again, 2026-12-24). Tripo's own textures found again on the joined mesh,
each shell from the body it was drawn from, and worn as they were made: the "carved and polished" stone, its gown and its mantle of the same warm
ivory, the gold at its neck and its armlets, the long dark hair, the crown and the halo's ring of old gold. The pieces came each under a light of its
own: they are brought to one ivory (`tripo_match`), and each stuff's lights and darks to one span of brightness, a pale one well under white, or by
lantern it burns. By the sheet's words: the sash is swung to ochre (the sprite's), the gown darkens downward into a dusk violet, and its hem is dull
gold. The long narrow eyes are dark. No light of its own.
"""

from __future__ import annotations

import hashlib
import os

import numpy as np

import great_ones_body as body
import great_ones_cloth as cloth
import great_ones_face as face
import great_ones_mouth as mouth
import great_ones_regalia as regalia
import great_ones_shells as shells
import tripo
import tripo_page as page_
import tripo_paint as tp
from tripo_match import cast, matched

smooth = body.smooth

READ = 7  # bumped when how Tripo's colours are read changes: the kept file is made anew
TAPS = ((0.0, 0.0), (0.62, 0.25), (-0.25, 0.62), (-0.62, -0.25), (0.25, -0.62))  # where in and about a texel they are read, in texels
CELLS, SOFT = (0.008, 0.012), (0.8, 2.2)  # cloth and hair are read on a table, a cell so many metres across and down, evened by so many cells

IVORY = np.array([1.06, 1.0, 0.89])  # the colour its stone and its cloth lean to
STONE = 0.432  # how bright the skin is where it is neither lit nor shaded (by lantern a paler one burns white)
VIOLET, OCHRE, OLD = np.array([0.290, 0.258, 0.310]), np.array([0.450, 0.305, 0.140]), np.array([0.430, 0.335, 0.175])
# each stuff: how bright it is in a fold's bottom and on its ridge, and the hue its own is swung to, by what share
GOWN, MANTLE = (0.145, 0.50, IVORY, 0.0), (0.175, 0.53, IVORY, 0.0)
DUSK = (0.082, 0.33, VIOLET, 0.80)  # the gown at its hem
SASH = (0.110, 0.36, OCHRE, 0.85)
LINEN = (0.135, 0.40, IVORY, 0.0)  # the wrapped shins
GOLD, CROWN = (0.115, 0.41, OLD, 0.90), (0.115, 0.41, OLD, 0.45)  # its trimmings, drawn on Tripo's pale cloth; its crown and ring, gold as made
HAIR = (0.019, 0.135, IVORY, 0.0)
DARK = np.array([0.075, 0.018, 0.020])  # the mouth's inside
LIP = np.array([0.330, 0.262, 0.240])
BALL, IRIS = np.array([0.150, 0.138, 0.130]), np.array([0.030, 0.022, 0.022])


# ---- what Tripo gave

def shell(surf, sk):
    """Which shell each texel is of, by name: great_ones_shells.PARTS, the crown and the halo; '' off the page."""
    lod = surf.lod
    of = np.array(shells.PARTS, object)[shells.of(lod['pos'], lod['tris'])]
    owner = np.array(sk.names, object)[lod['bi'][np.arange(len(lod['pos'])), lod['bw'].argmax(1)]]
    for name in regalia.BONES:
        of = np.where(owner == name, name, of)
    return np.where(surf.mask, of[lod['tris'][:, 0]][np.maximum(surf.tri, 0)], '').astype(str)


def _from(name, p, at):
    """The colour Tripo gave each place of a shell that is a skin: `p`, a tap about the texel at `at`."""
    if name in regalia.BONES:
        b = tripo.Body('great_ones_' + name, 1.0)
        b.P = regalia.placed(name, b.P)
        return b.colour(p)
    if name != 'trunk':
        return body.legs().colour(p)
    above = headed(at)
    out = np.zeros(p.shape)
    out[above] = body.head().colour(np.where(_twin(at[above])[:, None], p[above] * [-1.0, 1.0, 1.0], p[above]))
    out[~above] = body.gowned().colour(p[~above])
    return out


def _foot(p):
    """How far over the neck's foot each place of the trunk is, where the head was set on it."""
    return p[:, 1] - np.where(np.abs(p[:, 0]) < 0.22, 3.60 - 0.5 * np.abs(p[:, 0]), 9.0)


def headed(p):
    """What of the trunk is the head's own."""
    return _foot(p) > 0.0


def _twin(p):
    """Its left ear and the lobe under it, which Tripo hid in strands of hair: they are read off its right one."""
    return (p[:, 0] > 0.105) & (p[:, 2] < 0.075) & (p[:, 1] > 3.64) & (p[:, 1] < 4.045)


def _woven(name, p):
    """The colour Tripo gave each place of a sheet, off an even table of it, so that its pleats run on and do not break into cells."""
    from scipy import ndimage
    s, b = shells.sheet(name), shells.sheet(name).source()
    long = lambda q: float(np.linalg.norm(np.diff(q, axis=0), axis=1).sum())  # noqa: E731
    line = np.linspace(0.0, 1.0, 200)
    n = int(long(s.at(line, np.full(200, 0.5))) / CELLS[0]) + 2
    m = int(long(s.at(np.full(200, 0.5), line)) / CELLS[1]) + 2
    u, v = np.meshgrid((np.arange(n) + 0.5) / n, (np.arange(m) + 0.5) / m)
    table = b.colour(b.P[s.of(u.reshape(-1), v.reshape(-1))]).reshape(m, n, 3)
    edge = ('nearest', 'wrap' if s.closed else 'nearest')
    table = ndimage.gaussian_filter(table, (SOFT[1], SOFT[0], 0.0), mode=(*edge, 'nearest'))
    u, v = shells.laid(name, p)
    if s.closed:
        table, u = np.concatenate([table[:, -2:], table, table[:, :2]], 1), u + 2.0 / n
    where = [np.clip(v * m - 0.5, 0.0, m - 1.0), u * n - 0.5]
    return np.stack([ndimage.map_coordinates(table[..., k], where, order=1, mode='nearest') for k in range(3)], 1)


def raw(surf, of):
    """Tripo's own colours on the page, each the mean of a few places about its texel (kept: they take half a minute to find)."""
    key = hashlib.sha1(np.round(surf.pos[surf.mask], 5).tobytes() + repr((READ, TAPS, CELLS, SOFT)).encode()).hexdigest()[:12]
    path = os.path.join(body.BUILD, 'great_ones', f'raw_{key}.npz')
    if os.path.exists(path):
        return np.load(path)['col'].astype(float)
    texel = 1.0 / surf.stretch()['texels_per_metre']
    side = np.cross(surf.nrm, [0.0, 1.0, 1e-3])
    side /= np.maximum(np.linalg.norm(side, axis=-1, keepdims=True), 1e-9)
    up = np.cross(side, surf.nrm)
    col = np.zeros(surf.pos.shape)
    for name in (*shells.PARTS, *regalia.BONES):
        at = of == name
        if not at.any():
            continue
        p = surf.pos[at]
        if name in ('trunk', 'legL', 'legR', *regalia.BONES):
            wide = 2.2 if name in regalia.BONES else 1.0  # (gold's grain is evened)
            if name == 'trunk':
                wide = np.where(headed(p), 0.45, 1.0)[:, None]  # (the face has twice the texels)
            col[at] = np.mean([_from(name, p + wide * texel * (a * side[at] + b * up[at]), p) for a, b in TAPS], 0)
            continue
        col[at] = _woven(name, p)
    np.savez_compressed(path, col=col.astype(np.float32))
    return col


# ---- what is made of them

def _ranked(lum, lo=4, hi=96):
    """Each texel's light as its share of the way from the darkest to the lightest of its like."""
    a, b = np.percentile(lum, (lo, hi))
    return np.clip((lum - a) / max(b - a, 1e-6), 0.0, 1.0)


def _among(lum, these):
    """The same among `these` alone, 0 elsewhere."""
    k = np.zeros(len(lum))
    if these.any():
        k[these] = _ranked(lum[these])
    return k


def _between(stuff, k, told):
    """A stuff in the colours Tripo gave it, `k` of the way from its darkest to its lightest."""
    low, high, to, share = stuff
    own = told + 0.03 * IVORY  # (black has no hue to go by)
    lum = low + (high - low) * np.clip(k, 0.0, 1.0)
    return page_.toward(own * (lum / tp.luma(own))[:, None], to, share)


def _about(p, lum, wide, of=None, on=None):
    """The light of a skin round about each place, as far as `wide` metres (what Tripo lit or shaded as a whole), by what is `of` it; the
    skin's own places are `on`, or `p` themselves."""
    from scipy.spatial import cKDTree
    on = p if on is None else on
    those = np.arange(len(on)) if of is None else np.flatnonzero(of)
    some = np.random.default_rng(3).choice(those, min(len(those), 4000), replace=False)
    d, i = cKDTree(on[some]).query(p, 160, distance_upper_bound=2.0 * wide)
    w = np.where(np.isfinite(d), np.exp(-((np.where(np.isfinite(d), d, 0.0) / wide) ** 2)), 0.0)
    return (w * lum[some][np.minimum(i, len(some) - 1)]).sum(1) / np.maximum(w.sum(1), 1e-6)


def _stone(told, lum, ao, grain, middle, even=0.0):
    """Its skin as Tripo made it; `middle`, the light that is to be the stone's own; `even`, how far each place is the plain stone (toward the
    neck's foot, where two heads' worth of light meet)."""
    shade = np.clip(0.30 + 0.70 * lum / middle, 0.22, 1.22)
    shade = (shade + (1.0 - shade) * even) * (0.72 + 0.30 * ao) * (0.93 + 0.14 * grain)
    own = (told + 0.05 * IVORY) / (lum + 0.05 * tp.luma(IVORY))[:, None]
    own = own + (IVORY / tp.luma(IVORY) - own) * np.reshape(even, (-1, 1))
    return own * (STONE * shade)[:, None]


def _joined(p):
    """How near each place is to the neck's foot, 1 on it."""
    return smooth(0.045, 0.004, np.abs(_foot(p)))


HAIRLINE = ((3.90, 3.94, 3.98, 4.00, 4.02, 4.04, 4.06, 4.08, 4.10, 4.12, 4.14, 4.17),
            (0.045, 0.068, 0.085, 0.093, 0.112, 0.129, 0.152, 0.172, 0.188, 0.200, 0.209, 0.222))  # how far ahead the hair begins, by height


def _hair_on(p, fray):
    """How much each place of the head is hair: behind the hairline, frayed a little (`fray`, 0..1), but for the ears."""
    y, z = p[:, 1], p[:, 2]
    hair = smooth(0.0025, -0.0025, z - np.interp(y, *HAIRLINE) + 0.010 * (fray - 0.5))
    ear = np.hypot((z - 0.005) / 0.049, (y - 3.940) / 0.088) < 1.0
    return np.where(ear & (np.abs(p[:, 0]) > 0.112), 0.0, np.where(y < 3.90, z < 0.0, hair) * (y > 3.783))


def _face(p, col):
    """The eyes, the lips and the mouth's inside, and the brows a shade darker, or their sternness is lost at a few paces."""
    a, y, front = np.abs(p[:, 0]), p[:, 1], p[:, 2] > 0.17
    for s, eye in face.EYES.items():
        mine = front & ((p[:, 0] > 0.0) == (s == 'L')) & (a > 0.034) & (a < 0.116)
        lo, hi = np.interp(a, eye.across, eye.lower), np.interp(a, eye.across, eye.upper)
        ball = mine & (y > lo - 0.0004) & (y < hi + 0.0004)
        iris = np.hypot(a - 0.0745, y - (lo + hi) / 2 - 0.002) < 0.0118
        under = smooth(0.0, 0.007, hi - y)  # (the upper lid's shadow on it)
        col = np.where(ball[:, None], np.where(iris[:, None], IRIS, BALL * (0.40 + 0.60 * under)[:, None]), col)
        rim = mine & ~ball & (y > lo - 0.0020) & (y < hi + 0.0036)
        col = np.where(rim[:, None], col * (0.62 + 0.30 * smooth(0.088, 0.112, a))[:, None], col)
    line = np.interp(a, (0.018, 0.040, 0.066, 0.092, 0.116, 0.130), (4.012, 4.0235, 4.031, 4.0335, 4.027, 4.017))
    half = np.interp(a, (0.018, 0.030, 0.080, 0.128), (0.0022, 0.0046, 0.0044, 0.0016))
    brow = front * smooth(half + 0.0026, half - 0.0010, np.abs(y - line)) * smooth(0.016, 0.022, a) * smooth(0.122, 0.108, a)
    col = col + (np.array([0.070, 0.068, 0.072]) - col) * (0.50 * brow)[:, None]
    up = y - mouth.LINE
    across = np.sqrt(np.clip(1.0 - (a / 0.049) ** 2, 0.0, 1.0))
    lips = front * (a < 0.049) * smooth(1.2, 0.8, np.where(up > 0.0, up / (0.0095 * across + 1e-4), -up / (0.0125 * across + 1e-4)))
    col = col + (LIP * (0.70 + 0.55 * tp.luma(col) / STONE)[:, None] - col) * (0.62 * lips)[:, None]
    seam = front * np.exp(-((up / 0.0021) ** 2)) * smooth(0.052, 0.044, a)
    col = col * (1.0 - 0.55 * seam)[:, None]
    return col + (DARK - col) * (mouth.inside(p) * smooth(0.0430, 0.0385, a))[:, None]


def _head(p, told, ao, grain, fray):
    lum = tp.luma(told)
    hair, twin = _hair_on(p, fray), _twin(p)
    eyes = (p[:, 2] > 0.17) & (np.abs(p[:, 1] - 3.988) < 0.022)
    bare = (hair < 0.5) & ~eyes & ~twin & (lum > np.where(p[:, 0] > 0.0, 0.18, 0.40))  # (what Tripo painted of skin: its own left side it laid in shadow)
    round_about = np.maximum(_about(p, lum, 0.075, bare), 0.15)
    if twin.any():  # (the ear's own light and shade, under the light its left side has)
        lum[twin] *= round_about[twin] / _about(p[twin] * [-1.0, 1.0, 1.0], lum, 0.075, bare, p)
    strand = (p[:, 2] < 0.15) & ~eyes | (p[:, 1] < 3.72)  # (where strands hung before the neck, the lobes and the temples, and where hair ran on)
    lum = np.where(strand, np.maximum(lum, 0.74 * round_about), lum)
    middle = 0.62 * round_about + 0.38 * 0.72
    middle += (round_about - middle) * smooth(3.74, 3.68, p[:, 1])  # (the neck comes to the breast's own tone, which joins it)
    skin = _face(p, _stone(told * (lum / np.maximum(tp.luma(told), 1e-3))[:, None], lum, ao, grain, middle, _joined(p)))
    strands = np.minimum(tp.luma(told), 0.5)
    strands = _between(HAIR, 0.10 + 0.80 * _among(strands, hair > 0.5) * smooth(4.21, 4.05, p[:, 1]), told) * (0.6 + 0.4 * ao)[:, None]  # (darkest under the crown)
    return skin + (strands - skin) * hair[:, None]


GIRDLE = 2.885  # how high the girdle is wound
ARM = np.array([(0.315, 3.345, -0.085), (0.465, 2.714, -0.135)])  # its left one, from the shoulder to the elbow
ARMLET = {'L': (0.309, 0.009), 'R': (0.284, 0.007)}  # how far down it the gold ring sits, and how much higher before than behind


def _collar(p):
    """The height of the gown's neck, by how far across."""
    return 3.314 + 2.7 * p[:, 0] ** 2


def _from_armlet(p):
    """How far down its arm each place is from the middle of the gold ring on it."""
    way = (ARM[1] - ARM[0]) / np.linalg.norm(ARM[1] - ARM[0])
    off = p * np.stack([np.sign(p[:, 0]), *np.ones((2, len(p)))], 1) - ARM[0]
    t = off @ way
    off -= t[:, None] * way
    ahead = off[:, 2] / np.maximum(np.linalg.norm(off, axis=1), 1e-6)
    sits, leans = np.where(p[:, :1] > 0.0, ARMLET['L'], ARMLET['R']).T
    return t - (sits - leans * ahead)


def _bust(p, told, ao, grain, limb):
    """The gowned dancer above the belt: the arms and the breast bare, the bodice, its gold edges, the girdle. `limb`, what its arms carry."""
    lum = tp.luma(told)
    a, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
    sat = (told.max(1) - told.min(1)) / np.maximum(told.max(1), 1e-3)
    out = np.interp(y, (2.90, 3.00, 3.15, 3.30, 3.45), (0.262, 0.275, 0.290, 0.315, 0.335))
    out += np.where(p[:, 0] < 0.0, np.interp(y, (3.10, 3.22, 3.30, 3.40), (0.0, 0.022, 0.030, 0.036)), 0.0)  # (on its right the gown's shoulder comes further out)
    arm = (a > out) & (limb | (y > 3.22))
    breast = ~arm & (y > np.where(z > -0.02, _collar(p) + 0.018, 3.45)) & (a < 0.235)
    skin = np.zeros(p.shape)
    for part in (arm & (p[:, 0] > 0.0), arm & (p[:, 0] < 0.0), breast):
        if part.any():
            skin[part] = _stone(told[part], lum[part], ao[part], grain[part], np.maximum(_about(p[part], lum[part], 0.11), 0.2), _joined(p[part]))
    skin *= 1.0 - 0.13 * smooth(0.12, 0.28, a)[:, None]  # (the shoulders and the arms take the moon and the lantern square on, and burnt white where the face did not)
    rest = ~arm & ~breast
    belt = rest & (y < GIRDLE)
    cloth = _between(GOWN, 0.08 + 0.92 * _among(lum, rest & ~belt), told) * (0.80 + 0.22 * ao)[:, None]
    ring = arm & (np.abs(_from_armlet(p)) < 0.0145)
    edge = ~arm & (np.abs(y - _collar(p)) < 0.040) & (z > 0.0) & (a < 0.24) & (sat > 0.27)
    hem = rest & ~belt & (sat > 0.42) & (lum > 0.30) & (np.abs(y - (3.10 - 1.78 * p[:, 0])) < 0.09)  # (the edge of the fold across the breast)
    gold = _between(GOLD, 0.25 + 0.75 * _ranked(lum), told) * (0.75 + 0.25 * ao)[:, None]
    ochre = _between(SASH, 0.10 + 0.90 * _among(lum, belt), told) * (0.75 + 0.25 * ao)[:, None]
    col = np.where((arm | breast)[:, None], skin, cloth)
    col = np.where((ring | edge | hem)[:, None], gold, col)
    return np.where(belt[:, None], ochre, col)


def _leg(p, told, ao, grain):
    lum = tp.luma(told)
    wound = smooth(0.545, 0.575, p[:, 1]) * smooth(1.22, 1.18, p[:, 1])
    skin = _stone(told, lum, ao, grain, np.maximum(_about(p, lum, 0.10), 0.2))
    linen = _between(LINEN, _ranked(lum), told) * (0.75 + 0.25 * ao)[:, None]
    return skin + (linen - skin) * wound[:, None]


def _cloth(name, p, told, ao):
    """A sheet of cloth: Tripo's pleats and the light on its own folds; the gown's hem dull gold, the mantle's torn ends gone to dusk."""
    u, v = shells.laid(name, p)
    lum = tp.luma(told)
    if name == 'skirt':
        row = np.clip((v * 12).astype(int), 0, 11)
        k = np.zeros(len(p))
        for i in range(12):  # (by height: the gown as made darkens to its hem)
            if (row == i).any():
                k[row == i] = _ranked(lum[row == i])
        k = 0.14 + 0.46 * np.maximum(k, 0.12) + 0.40 * (0.5 + 0.5 * cloth._folds(360.0 * u))
        col = _between(GOWN, k, told)
        col += (_between(DUSK, k, told) - col) * smooth(0.05, 1.0, v)[:, None]
        band = np.maximum(smooth(0.958, 0.966, v), smooth(0.0085, 0.0045, np.abs(v - 0.925)))
        col += (_between(GOLD, 0.05 + 0.70 * k, told) - col) * (0.85 * band)[:, None]
    elif name == 'mantle':
        col = _between(MANTLE, (0.05 + 0.95 * _ranked(lum)) * (1.0 - 0.75 * smooth(0.35, 1.0, v)), told)
    else:
        col = _between(SASH, (0.12 + 0.88 * _ranked(lum)) * (1.0 - 0.30 * smooth(0.70, 1.0, v)), told)
    return col * (0.80 + 0.22 * ao)[:, None]


def paint(surf, kit, skin, mod, sk):
    of = shell(surf, sk)
    told = raw(surf, of)
    grain, fray = kit.noise(6.0, seed=5, octaves=4), kit.noise(90.0, seed=11, octaves=2)
    limb = np.array([n[-1:] in ('L', 'R') and not n.startswith(('clav', 'lobe')) for n in sk.names])[np.maximum(surf.bone, 0)]
    col = np.zeros(surf.pos.shape)
    for name in (*shells.PARTS, *regalia.BONES):
        at = of == name
        if not at.any():
            continue
        p, own, ao, g = surf.pos[at], told[at], surf.ao[at], grain[at]
        if name not in regalia.BONES:
            own = matched(own, cast(own), IVORY, 0.8)
        if name == 'trunk':
            up = headed(p)
            out = np.zeros(p.shape)
            out[up] = _head(p[up], own[up], ao[up], g[up], fray[at][up])
            out[~up] = _bust(p[~up], own[~up], ao[~up], g[~up], limb[at][~up])
        elif name in ('legL', 'legR'):
            out = _leg(p, own, ao, g)
        elif name in regalia.BONES:
            out = _between(CROWN, 0.12 + 0.80 * _ranked(tp.luma(own)), own) * (0.70 + 0.32 * ao)[:, None]
        elif name in shells.hair.LOCKS:
            out = _between(HAIR, 0.10 + 0.80 * _ranked(tp.luma(own)), own) * (0.72 + 0.30 * ao)[:, None]
        else:
            out = _cloth(name, p, own, ao)
        col[at] = out
    return np.clip(col, 0.0, 1.0) * surf.mask[..., None], np.zeros(surf.mask.shape)
