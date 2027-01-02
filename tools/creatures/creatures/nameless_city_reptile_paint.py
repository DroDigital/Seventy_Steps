"""
The Nameless City Reptile's 256 px page (docs/creature_models/nameless_city_reptile.md, Phase 14a).
Pale ochre-sand and weathered olive-tan crocodile-seal scales (`MEAN_LUMA <= 0.34`, `MAX_LUMA <= 0.44`), darker charcoal-olive dorsal
scutes, pale buff underbelly, dull ivory alligator teeth and short horns, small slit-pupil amber reptile eyes (glint only, strictly ZERO
emissive glow), and decayed cream-and-plum ancient royal fabrics accented with tarnished green-oxidised gold & lapis medallions.

What is worn of all this beside the generator's own picture (tools/creatures/wear.py) is what the generator did not make: the strips of its robes, the three
clasps that hold them, the two horns and the stone it throws. "Most of them were gorgeously enrobed in the costliest of fabrics, and lavishly laden with
ornaments of gold, jewels, and unknown shining metals" (The Nameless City), and they have lain there since before Babylon: a wine-dark brocade figured and
bordered in gold thread, its folds gone pale with dust, worn through to the weft where it rubs, frayed at its edges.
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import nameless_city_reptile_body as made_by
import nameless_city_reptile_parts as parts
import region_skin as rs
import tripo_paint as tp

MEAN_LUMA = 0.30
KNEE = 0.36
SOFT = 0.34
MAX_LUMA = 0.43

WINE, FOLD = np.array([0.44, 0.19, 0.24]), np.array([0.14, 0.065, 0.095])  # the brocade in the light, and down in its folds
WEFT, DUST = np.array([0.56, 0.48, 0.36]), np.array([0.63, 0.55, 0.42])  # the linen it is woven on, and what has settled on it
GOLD, TARNISH = np.array([0.86, 0.68, 0.33]), np.array([0.46, 0.41, 0.24])
LAPIS = np.array([0.13, 0.22, 0.45])
HORN, HORN_ROOT = np.array([0.72, 0.64, 0.48]), np.array([0.40, 0.33, 0.23])
SANDSTONE = np.array([0.56, 0.45, 0.30])
CLOTH = ('robeL', 'robeR', 'hemB0', 'hemB1', 'sashL', 'sashR')
REPEAT = 0.078  # metres from one figure of the brocade to the next


def _edges(lod, tris):
    """Points every three millimetres along the edges the strips `tris` are folded at: where their upper side ends."""
    at = np.unique(np.round(lod['pos'] * 4000).astype(int), axis=0, return_inverse=True)[1].reshape(-1)
    p = lod['pos'][tris]
    n = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])
    n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    of = {}
    for t, tri in enumerate(tris):
        for k in range(3):
            ends = tri[k], tri[(k + 1) % 3]
            of.setdefault(tuple(sorted((at[ends[0]], at[ends[1]]))), []).append((t, ends))
    out = []
    for some in of.values():
        ways = n[[t for t, _ in some]]
        if (ways @ ways.T).min() < 0.6:
            a, b = (lod['pos'][v] for v in some[0][1])
            out.append(a + np.linspace(0.0, 1.0, max(int(np.linalg.norm(b - a) / 0.003), 2))[:, None] * (b - a))
    return np.concatenate(out)


def _strips(surf, body, bone, names):
    """Which texels lie on the strips of its robes, and how far each is from the strip's edge: the strips' own bones move most of each, but its first hand's
    breadth goes with the breast or the spine."""
    lod = surf.lod
    lines = np.concatenate([np.asarray(a) + np.linspace(0.0, 1.0, 12)[:, None] * (np.asarray(b) - a)
                            for line in parts.cloth_anchors(body.P).values() for a, b in zip(line, line[1:])])
    near, skin = cKDTree(lines), cKDTree(body.P)

    def told(points, own):
        first = np.isin(own, ['chest', 'spine']) & (near.query(points)[0] < 0.065)
        first[first] = skin.query(points[first])[0] > 0.009
        return np.isin(own, CLOTH) | first
    tris = lod['tris']
    first_of = names[lod['bi'][np.arange(len(lod['bi'])), lod['bw'].argmax(1)]][tris[:, 0]]
    on = surf.mask.copy()
    on[on] = told(surf.pos[on], bone[on])
    far = np.zeros(on.shape)
    if on.any():
        far[on] = cKDTree(_edges(lod, tris[told(lod['pos'][tris].mean(1), first_of)])).query(surf.pos[on])[0]
    return on, far


def _brocade(kit, on, far, p, facing):
    """The cloth of its robes, `far` metres in from the edge of the strip."""
    broad, long, fine, worn, bare = (kit.noise(per, seed=k, octaves=n)[on] for per, k, n in ((9.0, 7, 2), (26.0, 41, 1), (85.0, 11, 1), (10.0, 29, 2), (22.0, 53, 2)))
    d, along = far[on], p[on][:, 2] + 0.35 * p[on][:, 1]
    folds = np.clip(0.10 + 1.15 * rs.smooth(0.25, 0.75, 0.5 * broad + 0.5 * long), 0.0, 1.25)
    out = FOLD + (WINE - FOLD) * folds[:, None]
    step = np.abs(np.mod(along / REPEAT, 1.0) - 0.5) * 2.0  # (0 at the middle of a figure, 1 between two)
    lozenge = step + 1.0 - np.clip((d - 0.012) / 0.024, 0.0, 1.0)
    border = rs.smooth(0.0010, 0.0040, d) * rs.smooth(0.0145, 0.0110, d)
    thread = np.maximum(border, 0.75 * rs.smooth(0.50, 0.32, lozenge)) * rs.smooth(0.72, 0.56, worn)
    gold = TARNISH + (GOLD - TARNISH) * rs.smooth(0.25, 0.60, bare)[:, None]
    out = out + (gold * (0.40 + 0.55 * folds)[:, None] - out) * (0.88 * thread)[:, None]
    through = 0.75 * rs.smooth(0.58, 0.70, worn)  # (worn through to the weft)
    out = out + (WEFT * (0.40 + 0.50 * folds)[:, None] - out) * through[:, None]
    dusty = 0.42 * rs.smooth(0.3, 0.9, facing[on]) * rs.smooth(0.35, 0.65, bare)
    out = out + (DUST * (0.45 + 0.45 * folds)[:, None] - out) * dusty[:, None]
    return out * (0.90 + 0.20 * fine)[:, None]


def _clasp(kit, on, p, facing, middle, wide):
    """A disc of tarnished gold with a jewel sunk in it, beaded round its rim."""
    d = p[on] - middle
    r, round_ = np.hypot(d[:, 0], d[:, 2]) / wide, np.arctan2(d[:, 2], d[:, 0])
    old = kit.noise(60.0, seed=17, octaves=3)[on]
    beads = np.cos(round_ * 5.0) ** 2 * rs.smooth(0.55, 0.68, r)
    lit = 0.62 + 0.55 * beads + 0.30 * np.cos(round_ - 2.2) * rs.smooth(0.3, 0.9, r) - 0.45 * rs.smooth(0.10, 0.02, np.abs(r - 0.50))
    out = (TARNISH + (GOLD - TARNISH) * rs.smooth(0.34, 0.62, old + 0.25 * beads)[:, None]) * lit[:, None]
    gem = rs.smooth(0.46, 0.38, r) * rs.smooth(0.0, 0.3, facing[on])
    glint = rs.smooth(0.20, 0.06, np.hypot(d[:, 0] / wide + 0.14, d[:, 2] / wide - 0.14))
    jewel = LAPIS * (0.7 + 0.9 * (old - 0.3))[:, None] + 0.55 * glint[:, None]
    return out + (jewel - out) * gem[:, None]


def _made(surf, kit, body, names, col):
    """What of it the generator did not make: the robes and their clasps, the horns set on its brow, the stone it throws."""
    p, ao, bone = surf.pos, (0.70 + 0.40 * surf.ao)[..., None], names[surf.bone]
    on, far = _strips(surf, body, bone, names)
    if on.any():
        col[on] = _brocade(kit, on, far, p, surf.nrm[..., 1]) * ao[on]
    hem = parts.cloth_anchors(body.P)['hem'][0]
    for middle, wide in (((hem[0], hem[1] + 0.006, hem[2] + 0.01), 0.038), *(((x, None, 0.18), 0.024) for x in (0.14, -0.14))):
        disc = surf.mask & (bone == 'chest') & (np.hypot(p[..., 0] - middle[0], p[..., 2] - middle[2]) < wide * 1.02) & (p[..., 1] > 0.63) & ~(on & (far > 0.0145))
        disc[disc] = cKDTree(body.P).query(p[disc])[0] > 0.009
        if disc.any():
            col[disc] = _clasp(kit, disc, p, surf.nrm[..., 1], np.array([middle[0], 0.0, middle[2]]), wide) * ao[disc]
    horns = surf.mask & (bone == 'head') & (p[..., 1] > 0.70) & (np.abs(p[..., 0]) > 0.075) & (p[..., 2] > 0.32) & (p[..., 2] < 0.60)
    if horns.any():
        up = np.clip((0.55 - p[horns][:, 2]) / 0.18, 0.0, 1.0)
        rough = kit.noise(38.0, seed=23, octaves=3)[horns]
        rings = 0.90 + 0.12 * np.sin(up * 46.0 + 5.0 * rough) * (1.0 - up)
        col[horns] = (HORN_ROOT + (HORN - HORN_ROOT) * rs.smooth(0.0, 0.45, up + 0.25 * (rough - 0.5))[:, None]) * (rings * (0.72 + 0.5 * rough))[:, None] * ao[horns]
    stone = surf.mask & (bone == 'shard')
    if stone.any():
        grit, bed = kit.noise(90.0, seed=13, octaves=3)[stone], kit.noise(9.0, seed=5, octaves=2)[stone]
        beds = 0.85 + 0.20 * np.sin(p[stone][:, 1] * 170.0 + 9.0 * bed)
        col[stone] = SANDSTONE * (beds * (0.62 + 0.76 * grit))[:, None] * ao[stone]
    return col


def paint(surf, kit, skin_name, mod, sk):
    body = made_by.made()
    m, p = surf.mask, surf.pos
    col = np.zeros(p.shape)
    col[m] = body.colour(p[m])
    # Compress bright highlights cleanly under the bloom ceiling
    lum = tp.luma(col)
    comp = np.where(lum > KNEE, KNEE + (lum - KNEE) * SOFT, lum)
    col = col * (comp / np.maximum(lum, 1e-6))[..., None]
    col *= (0.72 + 0.36 * surf.ao)[..., None]

    bone = np.array(sk.names)[surf.bone]
    base_m = m & ~np.isin(bone, [*CLOTH, 'shard'])
    if base_m.any():
        col[base_m] *= MEAN_LUMA / max(float(tp.luma(col[base_m]).mean()), 1e-6)

    # Darken dorsal ridge scutes slightly
    dorsal = base_m & (p[..., 1] > 0.36) & (np.abs(p[..., 0]) < 0.10) & (p[..., 2] < 0.36)
    col = np.where(dorsal[..., None], col * 0.86, col)
    lum2 = tp.luma(col)
    over = lum2 > MAX_LUMA
    col = np.where(over[..., None], col * (MAX_LUMA / np.maximum(lum2, 1e-6))[..., None], col)
    col = _made(surf, kit, body, np.array(sk.names), col)
    glow = np.zeros(m.shape)  # strictly zero eye glow (`EYE_LIGHTS.nameless_city_reptile = null`, src/data/eyeLights.ts)
    return np.clip(col, 0.0, 1.0) * m[..., None], glow
