"""
Ghatanothoa's page (docs/creature_models/ghatanothoa.md: "Slate grey and dark plum, mauve at the tentacles' ends; the scales a colder
grey; stone dust in the wrinkles, as on something that has lain under a mountain; the eyes a wet yellowish white with black bars; the
trunk's mouth dark red"). The heap's light and dark are what Tripo AI painted into its hide, the light that was baked over it (one flank
pale, the other blue) taken out; its cracks are laid on afresh, at a size the page can hold. The tentacles' scales and suckers and the
trunk's rings and band of scales are set out by their own places on the limb, so that each keeps its shape at any girth; its lip and
throat are those Tripo AI made. No glow: only the eyeballs keep a wet sheen in the dark.

Since 2026-12-28 it wears the generator's own pictures (ghatanothoa_wear.py, mends/ghatanothoa.py). Of this page what was made by hand
is seen: the eyeballs with their bars, the lids, and the trunk's lip, throat and teeth; the rest is only what build.py lays on the
undressed model, and wear.py takes off again.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np
from scipy.spatial import cKDTree

import ghatanothoa_flesh as flesh
import ghatanothoa_limbs as parts
import ghatanothoa_pieces as pieces
import ghatanothoa_source as source
import one_skin
import tripo
import tripo_paint as tp
import wear_sheet
import wear_swatch as swatch
from paint import _hash3, _value_noise
from region_skin import smooth


def _rgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255


SLATE, PLUM, DEEP, DUST = _rgb('59616c'), _rgb('4b3549'), _rgb('16131a'), _rgb('837c6c')
SCALE, SCALE_LOW = _rgb('5f6a75'), _rgb('272c36')  # a scale's worn edge, and its root
MAUVE, BELLY, CUP, RIM = _rgb('8b6a86'), _rgb('5c4250'), _rgb('2c1a22'), _rgb('9d8a86')
WHITE, OLD, VEIN, GLINT = _rgb('cfc796'), _rgb('8a7b4c'), _rgb('7a3a26'), _rgb('f2efdc')
BAR = _rgb('07070a')
HIDE = ('ghatanothoa', 90, (-0.34, 0.16, 0.42, 0.74), 0)  # (wear_swatch.py: the hide of the heap's left flank, which its lids are of too)
LIP, THROAT, GULLET = _rgb('6b3340'), _rgb('661518'), _rgb('1c0507')
TOOTH, TOOTH_ROOT = _rgb('b9ac86'), _rgb('55432e')
SIDE = 256  # texels to a side of the picture of the trunk's mouth as Tripo AI made it
SEEN = (1.0, 0.98, 0.95, 0.90, 0.86, 0.57, 0.42, 0.26, 0.10)  # and how far out in it lies each step of our own mouth's outline (ghatanothoa_pieces.py, `LIP`)
LIT = 0.90  # the heap's hide against the measured colours: a flank of ten metres takes the light square
SHINE = 0.26  # how far the whites keep a light in the dark: a wet ball's sheen, no glow (in his hall, at the game's own light, all of him is
# near black from close by, his frames too, and the tale names him by his eyes: 2026-12-22)


def _mix(a, b, k):
    return a + (b - a) * np.clip(np.asarray(k, float), 0.0, 1.0)[..., None]


def _many(c, n):
    return np.tile(c, (n, 1))


# --- what the dense skin says of a point: its light evened, its folds ---

def _hide():
    """For each point of the heap's own skin: the middle light about it, and how far it stands from the skin smoothed (metres: a crease under 0)."""
    P, N, T = flesh._mound()
    return one_skin.kept(source.ID, 'hide', ('v2', len(P), round(float(P.sum()), 2)), lambda: _measured(P, N, T))


def _measured(P, N, T):
    from scipy.sparse import coo_matrix
    a, b = T.ravel(), np.roll(T, -1, 1).ravel()
    A = coo_matrix((np.ones(2 * len(a)), (np.r_[a, b], np.r_[b, a])), shape=(len(P), len(P))).tocsr()
    A.data[:] = 1.0
    deg = np.asarray(A.sum(1)).ravel()
    light = tp.luma(source.made().colour(P))
    for _ in range(90):
        light = 0.5 * light + 0.5 * (A @ light) / deg
    Q = P.copy()
    for _ in range(26):
        Q = 0.5 * Q + 0.5 * (A @ Q) / deg[:, None]
    return [light, ((P - Q) * N).sum(1)]


def _at_skin(q):
    from scipy.spatial import cKDTree
    P, _, _ = flesh._mound()
    d, i = cKDTree(P).query(q, k=3, workers=-1)
    w = 1.0 / np.maximum(d, 1e-3)
    w /= w.sum(1, keepdims=True)
    return [(v[i] * w).sum(1) for v in _hide()]


def _cracks(p, per_metre, seed):
    """How far each point is from the nearest crack of a dried hide (0 in it), in cells: the borders between scattered points."""
    p = p * per_metre
    base = np.floor(p).astype(np.int64)
    near, next_ = np.full(len(p), 9.0), np.full(len(p), 9.0)
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            for dz in (-1, 0, 1):
                c = base + [dx, dy, dz]
                pt = c + np.stack([_hash3(c, seed + k) for k in range(3)], -1)
                d = np.linalg.norm(p - pt, axis=1)
                closer = d < near
                next_ = np.where(closer, near, np.minimum(next_, d))
                near = np.where(closer, d, near)
    return next_ - near


def _heap(q, nrm):
    """The heap's hide at points of its skin: (colour, its light)."""
    raw = source.made().colour(q)
    middle, fold = _at_skin(q)
    lum = np.clip(tp.luma(raw) / np.maximum(middle, 0.03), 0.35, 1.8)
    broad, mottle = _value_noise(q * 0.34, 3), 0.6 * _value_noise(q * 1.1, 5) + 0.4 * _value_noise(q * 2.7, 6)
    warp = q + 1.5 * np.stack([_value_noise(q * 0.55, k) - 0.5 for k in (21, 22, 23)], 1) + 0.40 * np.stack([_value_noise(q * 2.1, k) - 0.5 for k in (24, 25, 26)], 1)
    great, small = _cracks(warp * [0.62, 1.55, 0.62], 1.15, 31), _cracks(warp * [0.75, 1.45, 0.75], 2.5, 41)  # (wrinkles, not flags: longer across than they are high)
    runs = smooth(0.34, 0.60, _value_noise(q * 0.75, 27))  # (and each runs out: nowhere a net)
    col = _mix(_many(SLATE, len(q)), PLUM, smooth(0.30, 0.72, 0.62 * broad + 0.38 * mottle) * 0.85 + 0.25 * smooth(3.4, 0.6, q[:, 1]))
    col = col * (0.42 + 0.58 * lum)[:, None] * (0.86 + 0.28 * mottle)[:, None]
    col = _mix(col, DEEP, 0.58 * runs * smooth(0.13, 0.0, great) + 0.42 * (0.35 + 0.65 * (1.0 - runs)) * smooth(0.16, 0.02, small))
    col = _mix(col, DEEP, 0.72 * smooth(-0.03, -0.20, fold))
    col = col * (1.0 + 0.30 * smooth(0.03, 0.16, fold))[:, None]
    lies = smooth(0.15, 0.80, nrm[:, 1]) * smooth(0.42, 0.68, 0.5 * broad + 0.5 * _value_noise(q * 1.9, 8))  # stone dust: where it could settle, and in the creases under
    col = _mix(col, DUST * (0.55 + 0.45 * lum)[:, None], 0.46 * lies + 0.26 * runs * smooth(0.04, 0.12, great) * smooth(0.30, 0.14, great) * smooth(0.0, 0.5, nrm[:, 1]))
    return col * LIT, lum


# --- the limbs ---

def _scales(around, along, number):
    """Overlapping scales, `number` to a whole turn, their tips toward the limb's end: (how far down its own scale each point is, 0 its root
    to 1 its tip; how near that scale's edge, 0 at it)."""
    row = along * number / (2 * np.pi) / 0.62
    j = np.floor(row)
    f = row - j
    place = lambda r: (around * number + 0.5 * (r % 2)) % 1.0 - 0.5  # noqa: E731
    over = np.sqrt(np.clip(1.0 - f ** 2, 0.0, 1.0)) - np.abs(2 * place(j - 1))  # (the row before lies over this one as far as its round tips)
    top = over > 0
    return np.where(top, 0.5 + 0.5 * f, 0.5 * f), np.where(top, over, np.minimum(-over, 1.0) + 0.0), top


def _tentacle(a, q):
    """A tentacle's hide: scales over its back, bare plum flesh below with two rows of suckers, mauve toward its end."""
    n = parts.BONES
    along, turn, girths, girth = a[:, 1] / n, a[:, 4], a[:, 5], a[:, 3]
    under = np.abs(turn - 0.5)  # 0 the middle of its underside, 0.5 the middle of its back
    lum = np.clip(tp.luma(flesh.ROOT.at(flesh.ROOT.colour, girths, turn)) / np.where(under > 0.25, 0.27, 0.36), 0.5, 1.5)
    mottle = _value_noise(q * 1.6, 12)
    down, edge, top = _scales(turn, girths, 20)
    fine = smooth(0.10, 0.26, girth)  # (where a scale is under three texels it is only a tint)
    scale = _mix(_many(SCALE_LOW, len(q)), SCALE, 0.20 + 0.75 * down)
    scale = _mix(scale, DEEP, 0.75 * np.where(top, 0.0, smooth(0.35, 0.0, edge)))
    scale = _mix(scale, SCALE * 1.18, np.where(top, smooth(0.30, 0.05, edge), 0.0) * 0.5)
    back = _mix(_many(_mix(SCALE_LOW, SCALE, np.array(0.62)), len(q)), scale, fine) * (0.72 + 0.28 * lum)[:, None] * (0.82 + 0.36 * mottle)[:, None]
    back = _mix(back, PLUM * (0.7 + 0.3 * lum)[:, None], 0.45 * smooth(0.40, 0.29, under) + 0.25 * smooth(0.45, 0.7, mottle))
    belly = _mix(_many(BELLY, len(q)), PLUM, 0.6 * smooth(0.10, 0.24, under)) * (0.55 + 0.45 * lum)[:, None]
    far = _sucker(girths, turn)
    cup = _mix(_many(CUP, len(q)), RIM, smooth(0.32, 0.55, far))
    belly = _mix(belly, cup, smooth(1.10, 0.92, far))
    col = _mix(belly, back, smooth(0.20, 0.26, under))
    end = smooth(0.55, 0.97, along)
    return _mix(col, MAUVE * (0.50 + 0.50 * lum)[:, None] * (0.8 + 0.4 * mottle)[:, None], 0.80 * end), lum


ROWS, APART, WIDE = 0.130, 0.66, 0.27  # two rows of suckers: turns either side of the underside's middle, girths from one to the next, radians across


def _sucker(girths, turn):
    """How far each point is from the nearest sucker's middle, in that sucker's radii."""
    best = np.full(len(girths), 9.0)
    for row, late in ((0.5 - ROWS, 0.0), (0.5 + ROWS, 0.5)):
        step = (girths / APART + late) % 1.0 - 0.5
        best = np.minimum(best, np.hypot(step * APART, (turn - row) * 2 * np.pi) / WIDE)
    return best


def _trunk(a, q):
    """The trunk: ringed and wrinkled all the way down, a band of scales along its back, its underside bare."""
    turn, girths = a[:, 4], a[:, 5]
    along = a[:, 1] / parts.TRUNK_BONES
    over = 0.5 - np.abs(turn - 0.5)  # 0 the middle of its back, 0.5 the middle of its underside
    raw = tp.luma(flesh.TRUNK.at(flesh.TRUNK.colour, girths, turn))
    lum = np.clip(raw / np.where(over < 0.25, 0.62, 0.20), 0.5, 1.5)
    mottle = _value_noise(q * 1.5, 14)
    c, s = np.cos(2 * np.pi * turn), np.sin(2 * np.pi * turn)
    ring = girths * 1.45 + 0.13 * np.sin(2.3 * girths + 1.7 * s) + 0.16 * c * np.sin(0.9 * girths) + 0.10 * np.sin(3 * 2 * np.pi * turn + 1.1 * girths)
    f = ring % 1.0
    crease = np.minimum(f, 1.0 - f)
    minor = np.abs(((girths * 5.1 + 0.25 * np.sin(4 * np.pi * turn + 0.8 * girths) + 0.2 * mottle) % 1.0) - 0.5)
    col = _mix(_many(SLATE, len(q)), PLUM, 0.25 + 0.55 * smooth(0.18, 0.42, over) + 0.35 * smooth(0.45, 0.7, mottle))
    col = col * (0.60 + 0.40 * lum)[:, None] * (0.80 + 0.40 * mottle)[:, None] * (0.80 + 0.45 * np.sin(np.pi * f) ** 0.7)[:, None]
    col = _mix(col, DEEP, 0.80 * smooth(0.10, 0.0, crease) + 0.30 * smooth(0.12, 0.0, minor))
    down, edge, top = _scales(turn, girths, 30)
    scale = _mix(_many(SCALE_LOW, len(q)), SCALE, 0.25 + 0.75 * down)
    scale = _mix(scale, DEEP, 0.75 * np.where(top, 0.0, smooth(0.35, 0.0, edge)))
    band = smooth(0.150, 0.120, over + 0.02 * np.sin(5.0 * girths)) * smooth(0.02, 0.10, along)
    col = _mix(col, scale * (0.75 + 0.35 * lum)[:, None], 0.88 * band * (1.0 - 0.6 * smooth(0.06, 0.0, crease)))
    col = _mix(col, MAUVE * (0.55 + 0.45 * lum)[:, None], 0.40 * smooth(0.80, 1.0, along) * (1.0 - 0.7 * band))
    return col, lum


# --- the pieces ---

def _balls(p, bone, sk, col, wet):
    """The balls: a wet yellowish white, streaked round the bar, browner and veined toward the lids, in shadow under the upper one, two glints
    on it; and how far each texel keeps a light in the dark, laid in `wet`."""
    for s in pieces.EYES:
        on = bone == sk.index('eye' + s)
        if not on.any():
            continue
        r, u, f = pieces.frame(s)
        d = (p[on] - source.eye(s)) / source.BALL[s]
        x, y, z = d @ r, d @ u, d @ f
        off, round_ = np.degrees(np.arctan2(np.hypot(x, y), z)), np.arctan2(y, x)
        c = _mix(_many(WHITE, len(d)), OLD, 0.75 * smooth(30.0, 58.0, off))
        c = c * (0.88 + 0.16 * np.sin(round_ * 23.0 + 2.0 * np.sin(round_ * 5.0)) ** 2 * smooth(8.0, 24.0, off))[:, None]
        c = _mix(c, OLD * 0.62, 0.70 * smooth(3.0, 0.5, np.abs(off - 39.0)))  # (the edge of the iris)
        fork = np.abs(np.sin(round_ * 4.5 + 0.9 * np.sin(off * 0.16 + round_ * 3.0) + 0.05 * off))
        c = _mix(c, VEIN, 0.75 * smooth(0.10, 0.02, fork) * smooth(36.0, 50.0, off))
        c = c * (1.0 - 0.42 * smooth(0.10, 0.62, y))[:, None]
        c = _mix(c, DEEP, smooth(60.0, 74.0, off))
        for gx, gy, size in ((-0.30, 0.36, 0.085), (0.24, -0.34, 0.045)):
            c = _mix(c, GLINT, smooth(size, size * 0.6, np.hypot(x - gx, y - gy)))
        col[on] = c
        wet[on] = SHINE * smooth(66.0, 30.0, off) * (1.0 - 0.42 * smooth(0.10, 0.62, y))
    return col


def _lids(surf, p, bone, sk, col, light):
    """The lids: the generator's own hide, taken from the heap's flank, in thick wrinkles that run along their edge, a wet red margin."""
    ours = np.isin(bone, [sk.index(name + s) for s in pieces.EYES for name in ('lid', 'low')])
    hide = swatch.laid(surf, HIDE, float(source.made().P[:, 1].max()), np.array([0.0, -1.0, 0.0]), seed=2, on=ours, wide=0.5, even=0.6) if ours.any() else col
    for s in pieces.EYES:
        r, u, f = pieces.frame(s)
        for which, name in (('U', 'lid'), ('D', 'low')):
            on = bone == sk.index(name + s)
            if not on.any():
                continue
            d = p[on] - source.eye(s)
            back = np.degrees(np.arctan2(d @ u, d @ f)) * (1.0 if which == 'U' else -1.0) - abs(pieces.LID[which][0])  # degrees behind its edge
            side = np.arcsin(np.clip(d @ r / np.linalg.norm(d, axis=1), -1, 1))
            fold = np.abs(((back / 15.0 + 0.16 * np.sin(5.0 * side) + 0.5 * light[on]) % 1.0) - 0.5) * 2.0
            c = hide[on] * (0.72 + 0.40 * smooth(0.10, 0.80, fold))[:, None]
            c = _mix(c, DEEP, 0.50 * smooth(0.20, 0.02, fold) * smooth(60.0, 25.0, back))
            c = _mix(c, VEIN * 0.62, 0.85 * smooth(5.0, 1.0, back))
            col[on] = c
    return col


@lru_cache(maxsize=1)
def _sucker_mouth():
    """The mouth Tripo AI gave the trunk, as it is seen from before it, its rim's outer edge at the picture's: (SIDE, SIDE, 3) of 0..1, up first."""
    body = tripo.Body(source.ID + '_trunk', 1.0)
    body.tex = wear_sheet.original(source.ID + '_trunk')
    r = np.random.default_rng(3)
    tri = body.P[body.T]
    area = np.linalg.norm(np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]), axis=1)
    who = r.choice(len(tri), 3_000_000, p=area / area.sum())
    w = r.dirichlet(np.ones(3), len(who))
    q, uv = np.einsum('nk,nkd->nd', w, tri[who]), np.einsum('nk,nkd->nd', w, body.UV[who])
    q, uv = (v[q[:, 2] > np.quantile(q[:, 2], 0.80)] for v in (q, uv))  # (its mouth end: it looks ahead)
    mid, wide = 0.5 * (q[:, :2].min(0) + q[:, :2].max(0)), 0.5 * np.ptp(q[:, :2], axis=0)
    at = np.clip(((q[:, :2] - mid) / wide * [1.0, -1.0] + 1.0) * SIDE / 2, 0, SIDE - 1).astype(int)
    order = np.argsort(q[:, 2])  # (the nearest is written last)
    h, across = body.tex.shape[:2]
    c = body.tex[np.clip(((1 - uv[:, 1]) * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * across).astype(int), 0, across - 1)] / 255.0
    out = np.zeros((SIDE, SIDE, 3))
    out[at[order, 1], at[order, 0]] = c[order]
    return out


def _mouth(p, bone, sk, col, tooth, light):
    """The lip and the throat as Tripo AI made them, laid along the outline of this one, the teeth old bone."""
    end, d, x, y = pieces._end()
    q = p - end
    past, a = q @ d, np.arctan2(q @ y, q @ x)
    out = np.linalg.norm(q - past[:, None] * d, axis=1) / float(parts.girth(parts.TRUNK, 1.0))
    line = np.concatenate([np.linspace(u, v, 24, endpoint=False) for u, v in zip(pieces.LIP[:-1], pieces.LIP[1:])])
    near = cKDTree(line).query(np.stack([past, out], 1))[1] / 24.0
    seen = np.interp(near, np.arange(len(SEEN)), SEEN)
    c = _sucker_mouth()[tuple(np.clip((1.0 + k * seen) * SIDE / 2, 0, SIDE - 1).astype(int) for k in (-np.sin(a), np.cos(a)))]
    bone_white = smooth(0.45, 0.62, c[:, 1] / np.maximum(c[:, 0], 0.02)) * smooth(0.95, 0.90, seen) * smooth(0.10, 0.2, c[:, 0])
    c = _mix(c, THROAT * (0.35 + 0.65 * light)[:, None], bone_white * (near > 3.0))  # (its own teeth, which stand elsewhere: ours are there)
    c = _mix(c, GULLET, 0.85 * smooth(-0.60, -1.70, past))
    along = smooth(0.70, 0.52, out)
    c = np.where(tooth[:, None], _mix(_many(TOOTH_ROOT, len(p)), TOOTH, along) * (0.80 + 0.30 * light)[:, None], c)
    return c


def paint(surf, kit, skin, mod, sk):
    m, p, bone = surf.mask, surf.pos, np.where(surf.mask, surf.bone, -1)
    col = np.zeros(p.shape)
    hand = np.isin(bone, [sk.index(k + s) for s in pieces.EYES for k in ('eye', 'bar', 'lid', 'low')])
    mouth, tooth = _of_mouth(surf, sk)
    hide = m & ~hand & ~mouth
    q, nrm = p[hide], surf.nrm[hide]
    a, off = one_skin.kept(source.ID, 'texels', ('v1', len(q), round(float(q.sum()), 3)), lambda: [flesh.limbs().on(q), flesh.off_body(q)])
    heap, _ = _heap(q, nrm)
    limb = np.zeros((len(q), 3))
    nose = a[:, 0].astype(int) == flesh.limbs().names.index(parts.TRUNK)
    limb[~nose] = _tentacle(a[~nose], q[~nose])[0]
    limb[nose] = _trunk(a[nose], q[nose])[0]
    out = _mix(heap, limb, smooth(-0.35, 0.30, off - a[:, 2]))  # (where the two meet, one runs into the other)
    for s, r in source.BALL.items():  # the sockets: dark about each ball, and wet
        out = _mix(out, DEEP, 0.92 * smooth(r + 0.24, r + 0.07, np.linalg.norm(q - source.eye(s), axis=1)))
    col[hide] = out
    light = kit.noise(2.2, 5, 2)
    wet = np.zeros(m.shape)
    col = _balls(p, bone, sk, col, wet)
    col[np.isin(bone, [sk.index('bar' + s) for s in pieces.EYES])] = BAR
    col = _lids(surf, p, bone, sk, col, light)
    col[mouth] = _mouth(p[mouth], bone, sk, col, tooth[mouth], light[mouth])
    keep = np.isin(bone, [sk.index(k + s) for s in pieces.EYES for k in ('eye', 'bar')])
    shade = np.where(keep, 1.0, 0.62 + 0.42 * surf.ao)
    grain = np.where(keep, 1.0, 0.93 + 0.14 * kit.noise(9.0, 5, 1))
    return np.clip(col * (shade * grain)[..., None], 0, 1) * m[..., None], wet * m


def _of_mouth(surf, sk):
    """The texels of the trunk's lip and throat, and of its teeth: told by the triangle they lie on, for the throat is held by the trunk's own links."""
    made = pieces.pieces()
    total = sum(len(e['tris']) for e in made)
    kind = np.zeros(total, int)
    at = 0
    for e in made:
        n = len(e['tris'])
        if 'lip' in e['bones']:
            kind[at:at + n] = 2 if len(e['points']) < 20 else 1
        at += n
    from_first = surf.last + total  # (they are the last of its triangles)
    on = np.where(surf.mask & (from_first >= 0), kind[np.clip(from_first, 0, total - 1)], 0)
    return on > 0, on == 2
