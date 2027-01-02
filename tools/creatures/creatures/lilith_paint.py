"""
Lilith's page (docs/creature_models/lilith.md): the texture Tripo AI painted on the body it made from the sheet's words (the leprous,
dead-pale skin scabbed and flaking in patches, the feet red to the ankle, the dark wet eyes), found again on the baked mesh. Three hand
changes. What the paint drew of a breast and of a sex is blurred out of it (the sheet: drawn without sex; the chest's swell is pressed
flat in lilith.py). Her phosphorescence ("the leprous limbs of phosphorescent Lilith"; "a naked phosphorescent thing") is lit from within:
a faint cold green-white over all her skin, strongest at the joints and at the scabs, in the Void Green the palette allows an anomaly
(render/palette.ts); not the red of her feet, nor the eyes and the mouth. Her horns and wings (lilith_parts.py) are painted from their own
textures, brought to her skin's colours so that they read as grown from her (`_as_skin`), and glow as her skin does.

Since 2026-12-28 she wears the generator's own pictures (lilith_wear.py, mends/lilith.py), and of this page her light is laid on them:
where it is faint their colours stay, and only at the joints and the scabs are this painter's seen.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

COLD = np.array([0.74, 1.0, 0.87])  # the glow's tint: Void Green's hue (#2BFFA0), pale
JOINTS = ((0.163, 1.453, -0.054), (0.358, 1.203, -0.047), (0.549, 1.082, 0.019), (0.105, 0.965, -0.018), (0.217, 0.531, 0.072),
          (0.0, 1.528, -0.04), (0.0, 1.124, 0.004))  # shoulders, elbows, wrists, hips, knees (each side), the neck, the small of the back
JOINT_R = 0.085
NIPPLES = (np.array([0.09, 1.31, 0.12]), np.array([-0.09, 1.31, 0.12]))
NIPPLE_R = 0.04
GROIN, GROIN_R = np.array([0.0, 0.885, 0.06]), 0.055
KEEP = {'wing': 0.25, 'horn': 0.5}  # how much of each part's own colour stays, the rest brought to her skin's
SHADE = {'wing': 0.82, 'horn': 1.06}  # each part a little darker (the thin membrane) or paler (the horn) than her skin
_READ = {}


def _stats(c):
    return c.mean(0), c.std(0) + 1e-4


def _skin(body):
    """Her skin's colours, above the red of her feet (read once)."""
    if 'skin' not in _READ:
        p = body.P[::37]
        _READ['skin'] = _stats(body.colour(p[p[:, 1] > 0.45]))
    return _READ['skin']


def _as_skin(c, kind, body):
    """A part's own colours brought to her skin's: each channel's mean and spread matched to the skin's, then `KEEP` of its own mixed back."""
    import lilith_parts as parts
    if kind not in _READ:
        p = next(p for k, s, p, _ in parts.pieces() if k == kind and s > 0)
        _READ[kind] = _stats(parts.colour(p[::5], kind, 1.0))
    (m0, s0), (m1, s1) = _READ[kind], _skin(body)
    matched = ((c - m0) / s0 * s1 + m1) * SHADE[kind]
    return np.clip(matched + (c - matched) * KEEP[kind], 0.0, 1.0)


def _parts(col, pos, m, body):
    """Her horns' and wings' texels painted from their own textures (where a part lies nearer than her skin)."""
    import lilith_parts as parts
    from scipy.spatial import cKDTree
    if 'tree' not in _READ:
        _READ['tree'] = cKDTree(body.P)
    flat = pos[m]
    kind, side, d = parts.which(flat, reach=0.08)
    on = (kind != '') & (d < _READ['tree'].query(flat)[0])
    out = col[m]
    for k in ('wing', 'horn'):
        for sx in (1.0, -1.0):
            mine = on & (kind == k) & (side == sx)
            if mine.any():
                out[mine] = _as_skin(parts.colour(flat[mine], k, sx), k, body)
    col[m] = out
    return col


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


def paint(surf, kit, skin_name, mod, sk):
    body = mod.made()
    m = surf.mask
    pos = surf.pos
    col = np.zeros(pos.shape)
    col[m] = body.colour(pos[m])
    col = _unsexed(col, pos, m, body)
    col = _parts(col, pos, m, body)
    lum = tp.luma(col)
    red = np.clip(tp.reds(col) * 3.0, 0, 1)
    feet = tp.ramp(0.3, 0.2, pos[..., 1]) * red  # the red to the ankle: anointed, not lit
    face = (np.abs(pos[..., 0]) < 0.07) & (pos[..., 1] > 1.53) & (pos[..., 1] < 1.7) & (pos[..., 2] > 0.09)
    dark = tp.ramp(0.22, 0.12, lum) * face  # the eyes and the mouth's dark
    near = np.zeros(m.shape)
    for j in JOINTS:
        for c in (np.array(j), np.array(j) * [-1.0, 1.0, 1.0]):
            near = np.maximum(near, tp.ramp(JOINT_R, JOINT_R * 0.3, np.linalg.norm(pos - c, axis=-1)))
    scab = np.clip(red * 1.4, 0, 1) * tp.ramp(0.3, 0.45, pos[..., 1])  # the scabs' raw patches, above the feet
    lit = np.clip(0.16 + 0.34 * near + 0.3 * scab, 0, 0.6) * (1 - feet) * (1 - dark) * tp.ramp(0.18, 0.34, lum + 0.2 * scab)
    col = col + (COLD * np.maximum(lum, 0.55)[..., None] - col) * (0.35 * lit)[..., None]  # the skin drawn toward the glow's tint as it glows
    col *= (0.8 + 0.24 * surf.ao)[..., None]
    return np.clip(col, 0, 1) * m[..., None], lit * m
