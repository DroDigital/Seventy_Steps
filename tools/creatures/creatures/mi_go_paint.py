"""
The Mi-Go's pictures (docs/creature_models/mi_go.md). The first is the generator's own: the third body's, with the first's wings (mi_go_wear.py). What this
painter makes of it: the nippers set in by hand (mi_go_nippers, the last triangles), a dull horn, their teeth darker ("ill-coordinated surfaces of horn or
hard rubber"); and the other skin, on which the head speaks: "They talked with their heads, which changed colour in different ways" (The Whisperer in
Darkness). There the "pyramided fleshy rings or knots of thick, ropy stuff" of its head are seen in the violets, the blues and the roses that pass over them,
every cord with the light and the shade the generator gave it, and the hollows between are dark; mi_go_wear.py says how far they are lit of themselves.
Never an eye: it has none.
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import mi_go_nippers as nippers
import tripo_paint as tp

HORN = np.array([0x8a, 0x6e, 0x62]) / 255  # the nippers: a dull pinkish horn
TOOTH = np.array([0x3a, 0x2c, 0x2a]) / 255
SAID = np.array([[0.42, 0.42, 0.92], [0.64, 0.42, 0.96], [0.86, 0.44, 0.76], [0.64, 0.42, 0.96]])  # the colours that pass over the head, one after another
NECK = 0.86, 1.00  # the heights over which the head's cords take them up (m)
WIDE = 0.24, 0.20  # and how far to either side of its middle they are gone from them (m)


def _passing(turns):
    """The colour at so many turns of the round of them, one melting into the next."""
    at = (turns % 1.0) * len(SAID)
    k = at.astype(int) % len(SAID)
    t = (at - np.floor(at))[..., None]
    return SAID[k] + (SAID[(k + 1) % len(SAID)] - SAID[k]) * t * t * (3.0 - 2.0 * t)


def _wings(body, points):
    """Which of the points lie on a wing, for the wings hang down beside the head: told by the nearest of many spots strewn over them and over the body."""
    tri = body.P[body.T]
    area = np.linalg.norm(np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]), axis=1)
    rng = np.random.default_rng(1)
    who = rng.choice(len(tri), 300000, p=area / area.sum())
    spots = np.einsum('nk,nkd->nd', rng.dirichlet(np.ones(3), len(who)), tri[who])
    return body.wing[body.T[who, 0]][cKDTree(spots).query(points, workers=-1)[1]] != 0


def paint(surf, kit, skin, mod, sk):
    m, p = surf.mask, surf.pos
    col = np.zeros(p.shape)
    body = mod.made_by.made()
    col[m] = body.colour(p[m])
    if skin == 'eldritch':
        head = m * tp.ramp(*NECK, p[..., 1]) * tp.ramp(*WIDE, np.abs(p[..., 0]))
        head[head > 0] *= ~_wings(body, p[head > 0])
        lum = tp.luma(col)
        said = _passing((p[..., 1] - 0.9) * 1.5 + 0.9 * kit.noise(5.0, seed=4) + 0.12 * np.sin(np.arctan2(p[..., 0], p[..., 2])))
        said = said / tp.luma(said)[..., None] * (0.03 + 1.05 * lum * tp.ramp(0.05, 0.55, lum))[..., None]  # (the hollows between the cords darker yet)
        col = col + (np.clip(said, 0.0, 1.0) - col) * (0.72 * head)[..., None]
    nip = m & (surf.tri >= len(surf.lod['tris']) - nippers.TRIS)
    shut = tp.ramp(0.75, 0.35, surf.ao)  # (the teeth's gaps and the blade's under-edge, where the light is least)
    col = np.where(nip[..., None], HORN + (TOOTH - HORN) * shut[..., None], col)
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
