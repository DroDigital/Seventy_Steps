"""
The robed High Priest's page (docs/creature_models/high_priest.md; Phase 16c, 2026-12-22): Tripo AI's silk found again on the baked
mesh, each garment's colour taken from that garment alone (high_priest_robed_silk.shell), at the one brightness both his bodies share
(high_priest_cloth.laid): "robed in yellow silk figured with red", "a yellow silken mask". The robe under the robe, the sleeves' inner
sides, the cape's lining and the cape where the mask hides it are the same silk, their figures borrowed from where the robe shows them,
darker where they lie within. The folds the collapse took off the skin are painted back as the light from above would leave them. The
flute, Tripo's yellowed ivory, and the bare paw, the slipped body's own hide, "greyish-white", are laid by the second body's numbers
(high_priest_eldritch_paint.py): both are its own from the change on. No glow.

Since 2026-12-28 he wears the generator's own pictures (high_priest_wear.py), the silk no generator made from where its figures were
borrowed here, and of this page nothing is seen: it is only what build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np

import high_priest_cloth as cloth
import high_priest_eldritch_paint as second
import high_priest_props as props
import high_priest_robed_paw as paw
import high_priest_robed_silk as silk
import tripo_paint as tp
from region_skin import smooth

WITHIN = 0.74  # how bright the silk's inner sides are laid, of its outer
RELIEF = 0.34  # how strongly the lost folds are painted back
SUN = np.array([0.25, 0.85, 0.46])  # and from where the light on them falls
AS_THERE = 0.79  # the second body's paw comes out this much darker than its plain numbers, by its folds and its shade: they change over on one frame


def _garments(surf, mod):
    """The garment each texel is of (an index of silk.SHEETS), told by the connected part its triangle lies on."""
    lod = surf.lod
    key = np.round(np.asarray(lod['pos'], float) / 1e-5).astype(np.int64)
    first, back = np.unique(key, axis=0, return_index=True, return_inverse=True)[1:]
    back = back.reshape(-1)
    of = mod.built.sheets_of(np.asarray(lod['pos'], float)[first], back[lod['tris']])[back]
    out = np.full(surf.mask.shape, -1)
    out[surf.mask] = of[lod['tris'][surf.tri[surf.mask], 0]]
    return out


def _relief(p, n):
    """How much brighter or darker the fine silk is than the skin here: its folds' own light."""
    from scipy.spatial import cKDTree
    d = silk.made()
    fine = silk._normals(d['P'], d['T'])
    q = fine[cKDTree(d['P']).query(p)[1]]
    q = np.where(((q * n).sum(1) < 0.0)[:, None], n, q)
    return 1.0 + RELIEF * ((q - n) @ (SUN / np.linalg.norm(SUN)))


def _within(p):
    """Where on the robe the under-robe's figures are borrowed from: the same way round him, folded back and forth below his arms."""
    from high_priest_body import COLUMNS, HEIGHTS, RADII
    a = silk._angle(p)
    y = 0.36 + np.abs((p[:, 1] - 0.74 + 0.5) % 1.0 - 0.5)
    c = (a / (2 * np.pi) * COLUMNS) % COLUMNS
    k, f = np.floor(c).astype(int) % COLUMNS, c - np.floor(c)
    r = np.array(RADII)
    rows = r[:, k] * (1 - f) + r[:, (k + 1) % COLUMNS] * f
    up = np.array(HEIGHTS)[::-1]
    far = np.array([np.interp(v, up, rows[::-1, i]) for i, v in enumerate(y)])
    return np.stack([silk.AXIS[0] + far * np.sin(a), y, silk.AXIS[1] + far * np.cos(a)], 1)


def paint(surf, kit, skin, mod, sk):
    m, p, n = surf.mask, surf.pos, surf.nrm
    own = {name: m & (surf.bone == sk.index(name)) for name in ('flute', 'bare', 'bareTip')}
    of = np.where(own['flute'] | own['bare'] | own['bareTip'], -1, _garments(surf, mod))
    col = np.zeros(p.shape)
    for i, name in enumerate(silk.SHEETS):
        here = of == i
        if not here.any():
            continue
        q = p[here]
        if name == 'under':
            c = silk.shell('robe').colour(_within(q)) * WITHIN
        elif name in ('wallL', 'wallR'):
            c = silk.shell('sleeve' + name[-1]).colour(q + [0.12 if name[-1] == 'L' else -0.12, 0.0, 0.0]) * WITHIN
        elif name == 'lining':
            c = silk.shell('cape').colour(q + n[here] * -0.012) * WITHIN
        elif name == 'yoke':
            c = silk.shell('robe').colour(_within(q))
        else:
            c = silk.shell(name).colour(q)
            if name == 'cape':  # what Tripo's mask left of its paler silk on the cape beneath it is laid over with the cape's own yellow
                pale = smooth(0.28, 0.42, c[:, 2] / np.maximum(c[:, 0], 1e-3)) * smooth(0.10, 0.25, tp.luma(c))
                c = c + pale[:, None] * (silk.shell('robe').colour(_within(q)) - c)
            c = c * _relief(q, n[here])[:, None]
        col[here] = cloth.laid(c)
    if own['flute'].any():
        at, way = mod.change.FLUTE
        col[own['flute']] = props.colour(props.FLUTE, (p[own['flute']] - np.asarray(at)) @ props.basis(way)) * second.IVORY
    bare = own['bare'] | own['bareTip']
    if bare.any():
        c = paw.colour(paw.unplaced(p[bare]))
        lum = tp.luma(c)
        share = np.clip(1.0 + 0.34 * (lum / max(float(np.median(lum)), 1e-3) - 1.0), *second.SPAN)[:, None]  # (its creases half painted out, as there)
        col[bare] = (c + (second.GREY * share - c) * second.PULL) * second.LEVEL * AS_THERE * (0.90 + 0.14 * n[bare][:, 1:2])
    return np.clip(col, 0.0, 1.0), np.zeros(m.shape)
