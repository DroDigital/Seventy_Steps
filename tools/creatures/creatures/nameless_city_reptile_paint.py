"""
The Nameless City Reptile's page (docs/creature_models/nameless_city_reptile.md): the texture Tripo AI painted on the body it made from the sheet's
words, worn as it was made (tripo_page.py; the author, 2026-12-24): the pale ochre-sand scales, the darker folds, the straps and tarnished buckles it
wears. The light painted into it is evened and its highlights are held (it lay in full sun). Put right by the sheet's words: the ridge of its back goes
a little toward a "darker charcoal-olive". What was made in code (nameless_city_reptile_parts.py) and has no texture of Tripo's is painted here, in the
same dust: the brow's horns a weathered ivory, dark at the root; the tattered royal strips, cream linen with plum bands and a tarnished gold edge ("the
costliest of fabrics"); the clasps' gold and lapis; the sandstone shard. No glow: its eyes only catch the lantern.
"""

from __future__ import annotations

import numpy as np

import nameless_city_reptile_body as made_by
import tripo_page as page

MIDDLE = 0.225  # a pale sand hide, by night
RIDGE = np.array([0.30, 0.31, 0.25])  # "darker charcoal-olive dorsal ridge scutes"
CREAM_LINEN = np.array([0.36, 0.32, 0.24])
PLUM_TRIM = np.array([0.21, 0.105, 0.175])
TARNISH_GOLD = np.array([0.33, 0.27, 0.125])
LAPIS = np.array([0.11, 0.18, 0.32])
HORN = (np.array([0.13, 0.115, 0.09]), np.array([0.32, 0.285, 0.205]))  # its root, its tip
STONE = np.array([0.31, 0.25, 0.165])


def _cloth(col, on, bone, p, kit):
    """The royal strips: cream linen with plum bands, the saddle's borders tarnished gold thread."""
    edge = np.abs(np.sin(p[..., 2] * 38.0 + p[..., 0] * 42.0)) > 0.55
    worn = 0.86 + 0.24 * kit.noise(34.0, seed=7, octaves=3)
    cloth = np.where(edge[..., None], PLUM_TRIM, CREAM_LINEN) * worn[..., None]
    border = np.isin(bone, ['hemB0', 'hemB1']) & (np.abs(p[..., 0]) > 0.042) & (p[..., 2] > -0.25)
    return np.where(on[..., None], np.where(border[..., None], TARNISH_GOLD, cloth), col)


def _clasps(col, m, bone, p):
    """The clasps over the nape and the shoulders: tarnished gold, a lapis set in each."""
    x = np.abs(p[..., 0])
    on = m & (bone == 'chest') & (p[..., 1] > 0.60) & (p[..., 2] > 0.12) & (p[..., 2] < 0.25) & ((x < 0.048) | ((x > 0.11) & (x < 0.18)))
    gem = (np.hypot(p[..., 0], p[..., 2] - 0.18) < 0.020) | (np.hypot(x - 0.17, p[..., 2] - 0.22) < 0.013)
    return np.where(on[..., None], np.where(gem[..., None], LAPIS, TARNISH_GOLD), col)


def paint(surf, kit, skin_name, mod, sk):
    body = made_by.made()
    m, p = surf.mask, surf.pos
    bone = np.array(sk.names)[surf.bone]
    robe = m & np.isin(bone, ['robeL', 'robeR', 'hemB0', 'hemB1', 'sashL', 'sashR'])
    shard = m & (bone == 'shard')
    hide = m & ~robe & ~shard
    col = page.worn(surf, lambda q, n: body.colour(q), MIDDLE, share=0.5, knee=1.35, top=1.85, where=hide)[0]
    ridge = hide & (p[..., 1] > 0.36) & (np.abs(p[..., 0]) < 0.10) & (p[..., 2] < 0.36)
    col = np.where(ridge[..., None], page.toward(col, RIDGE, 0.5) * 0.8, col)
    horns = hide & (bone == 'head') & (p[..., 1] > 0.74) & (np.abs(p[..., 0]) > 0.075) & (p[..., 2] > 0.34) & (p[..., 2] < 0.60)
    tip = np.clip((0.55 - p[..., 2]) / 0.18, 0.0, 1.0)[..., None]
    col = np.where(horns[..., None], HORN[0] + (HORN[1] - HORN[0]) * tip, col)
    col = _cloth(col, robe, bone, p, kit)
    col = _clasps(col, m, bone, p)
    strata = (0.86 + 0.16 * np.sin(p[..., 1] * 140.0 + p[..., 0] * 40.0)) * (0.88 + 0.24 * kit.noise(48.0, seed=13, octaves=3))
    col = np.where(shard[..., None], STONE * strata[..., None], col)
    col *= page.shade(surf)
    return np.clip(col, 0.0, 1.0) * m[..., None], np.zeros(m.shape)
