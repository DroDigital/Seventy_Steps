"""
Lilith's page (docs/creature_models/lilith.md): the texture Tripo AI painted on the body it made from the sheet's words, worn as it was made
(tripo_page.py; the author, 2026-12-24): the leprous, dead-pale skin, scabbed and flaking in patches, the dark wet eyes, the feet red to the ankle
("anointed its feet with red"). The light painted into it is evened and its highlights are held. Her horns and wings (lilith_parts.py), made apart, wear
their own textures, ringed horn and veined membrane, brought to her skin's own colour and near its brightness so that they read as grown from her, and
they glow as her skin does. Put right: what the paint drew of a breast and of a sex is blurred out of it (the sheet: drawn without sex; the chest's
swell is pressed flat in lilith.py). Laid over it, for the tale's sake: her phosphorescence ("the leprous limbs of phosphorescent Lilith"; "a naked
phosphorescent thing") is lit from within, a faint cold green-white over all her skin, strongest at the joints and at the scabs, in the Void Green the
palette allows an anomaly (render/palette.ts); not the red of her feet, nor the eyes and the mouth.
"""

from __future__ import annotations

import numpy as np

import tripo_page as page
import tripo_paint as tp
from tripo_match import cast, matched

SKIN = 0.36  # her skin's middle brightness: dead-pale, with its own light to add
PARTS = {'wing': 0.23, 'horn': 0.29}  # the thin membrane's and the horn's
AS_SKIN = {'wing': 0.7, 'horn': 0.6}  # how far each goes to her skin's own colour
COLD = np.array([0.74, 1.0, 0.87])  # the glow's tint: Void Green's hue (#2BFFA0), pale
JOINTS = ((0.163, 1.453, -0.054), (0.358, 1.203, -0.047), (0.549, 1.082, 0.019), (0.105, 0.965, -0.018), (0.217, 0.531, 0.072),
          (0.0, 1.528, -0.04), (0.0, 1.124, 0.004))  # shoulders, elbows, wrists, hips, knees (each side), the neck, the small of the back
JOINT_R = 0.085
NIPPLES = (np.array([0.09, 1.31, 0.12]), np.array([-0.09, 1.31, 0.12]))
NIPPLE_R = 0.04
GROIN, GROIN_R = np.array([0.0, 0.885, 0.06]), 0.055


def _blurred(body, pos, offsets):
    return np.mean([body.colour(pos + o) for o in offsets], axis=0)


def _unsexed(col, pos, m, body):
    """Each breast's paint and the groin's line taken from the skin about them, eased over their rounds."""
    ring = [np.array([np.cos(a), np.sin(a), 0.0]) * 0.045 for a in np.linspace(0, 2 * np.pi, 8, endpoint=False)]
    for c in NIPPLES:
        d = np.linalg.norm(pos - c, axis=-1)
        near = m & (d < NIPPLE_R)
        if near.any():
            k = tp.ramp(NIPPLE_R, NIPPLE_R * 0.5, d[near])[..., None]
            col[near] = col[near] * (1 - k) + _blurred(body, pos[near], ring) * k
    d = np.linalg.norm((pos - GROIN) * [1.0, 0.7, 1.0], axis=-1)
    near = m & (d < GROIN_R) & (pos[..., 2] > 0.0)
    if near.any():
        side = [np.array([s * w, dy, 0.0]) for s in (-1.0, 1.0) for w, dy in ((0.04, 0.0), (0.05, 0.015), (0.035, -0.012))]
        k = tp.ramp(GROIN_R, GROIN_R * 0.45, d[near])[..., None]
        col[near] = col[near] * (1 - k) + _blurred(body, pos[near], side) * k
    return col


def _which(surf, body):
    """The part each texel lies on: her horns' and wings' where one lies nearer than her skin ('wing', 'horn' or ''), and on which side of her."""
    import lilith_parts as parts
    from scipy.spatial import cKDTree
    kind, side = np.zeros(surf.mask.shape, '<U4'), np.zeros(surf.mask.shape)
    flat = surf.pos[surf.mask]
    k, s, d = parts.which(flat, reach=0.08)
    kind[surf.mask] = np.where(d < cKDTree(body.P).query(flat)[0], k, '')
    side[surf.mask] = s
    return kind, side


def paint(surf, kit, skin_name, mod, sk):
    import lilith_parts as parts
    body = mod.made()
    m, pos = surf.mask, surf.pos
    kind, side = _which(surf, body)
    own = m & (kind == '')

    def skin(p, n):
        return _unsexed(body.colour(p), p, np.ones(len(p), bool), body)
    col, raw = page.worn(surf, skin, SKIN, reach=0.2, share=0.45, knee=1.2, top=1.5, where=own)
    hers = cast(col[own & (pos[..., 1] > 0.45)])
    for k, middle in PARTS.items():
        whole = m & (kind == k)
        if not whole.any():
            continue
        for sx in (1.0, -1.0):
            find = lambda p, n, k=k, sx=sx: parts.colour(p, k, sx)  # noqa: E731
            col += page.worn(surf, find, middle, reach=0.2, share=0.4, knee=1.35, top=1.8, where=whole & (side == sx))[0]
        col[whole] = matched(col[whole], cast(col[whole]), hers, AS_SKIN[k])
    red = np.clip(tp.reds(raw) * 3.0, 0, 1)
    feet = tp.ramp(0.3, 0.2, pos[..., 1]) * red  # the red to the ankle: anointed, not lit
    face = (np.abs(pos[..., 0]) < 0.07) & (pos[..., 1] > 1.53) & (pos[..., 1] < 1.7) & (pos[..., 2] > 0.09)
    dark = tp.ramp(0.22, 0.12, tp.luma(raw)) * face  # the eyes and the mouth's dark
    near = np.zeros(m.shape)
    for j in JOINTS:
        for c in (np.array(j), np.array(j) * [-1.0, 1.0, 1.0]):
            near = np.maximum(near, tp.ramp(JOINT_R, JOINT_R * 0.3, np.linalg.norm(pos - c, axis=-1)))
    scab = np.clip(red * 1.4, 0, 1) * tp.ramp(0.3, 0.45, pos[..., 1])  # the scabs' raw patches, above the feet
    lum = tp.luma(col)
    lit = np.clip(0.22 + 0.34 * near + 0.3 * scab, 0, 0.6) * (1 - feet) * (1 - dark) * tp.ramp(0.10, 0.22, lum + 0.2 * scab)
    col = page.mixed(col, COLD * np.maximum(lum, 0.42)[..., None], 0.35 * lit)  # the skin drawn toward the glow's tint as it glows
    col *= page.shade(surf) * (1.0 - 0.3 * feet)[..., None]  # (a dried red, not a bright one)
    return np.clip(col, 0, 1) * m[..., None], lit * m
