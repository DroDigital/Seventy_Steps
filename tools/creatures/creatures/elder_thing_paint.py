"""
The Elder Thing's 256 px page ("At the Mountains of Madness", ch. II; docs/creature_models/elder_thing.md):
- Dark slate-grey, tough leathery five-ridged barrel torso with darker recessed furrows and faint horizontal banding, enriched with
  organic surface variation sampled from the Tripo HD donor (`elder_thing_body.tripo_donor()`, folded 5-fold around Y).
- Matching dark-grey serrated wing membranes veined by lighter pale-grey tubular struts.
- Light ash-grey crinoid arm-stalks and branching tendrils.
- Pale grey bulbous gilled neck.
- Muted ochre-yellow five-pointed starfish crown edged with subtle, desaturated prismatic cilia (cool teal, dull violet, faded ochre —
  no neon anomaly hue), five yellowish eye-stalks tipped with glossy dark crimson-red globes (wet glint, NO emissive glow), and five
  muted dark-reddish inner mouth-tubes with tiny pale-white tooth rims.
- Dark sea-green muscular lower starfish limbs ending in lighter green-veined triangular paddles.
- Small dark gunmetal-bronze five-sided metallic molecular-disturbance emitter with subtle cold-slate crystalline core tip (no glow).
"""

from __future__ import annotations

from math import pi, tau

import numpy as np

import elder_thing_body as made_by
import elder_thing as mod


def _smoothstep(edge0, edge1, x):
    t = np.clip((x - edge0) / max(edge1 - edge0, 1e-9), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def _hash_noise(p):
    """Cheap deterministic 3D organic leather grain in -1..+1."""
    s = (
        np.sin(p[:, 0] * 31.7 + p[:, 1] * 23.1 + p[:, 2] * 17.3)
        * np.cos(p[:, 0] * 13.9 - p[:, 1] * 37.5 + p[:, 2] * 29.3)
        + 0.5 * np.sin(p[:, 0] * 67.1 + p[:, 1] * 53.3 - p[:, 2] * 47.9)
    )
    return np.clip(s, -1.0, 1.0)


def paint(surf, kit, skin_name, mod, sk):
    """Per-texel RGB (0..1) + zero glow `(H, W)`, kept below lantern bloom floor (`mean ~0.24`, `max <= 0.44`)."""
    mask = surf.mask
    P = surf.pos[mask]
    N = surf.nrm[mask]
    occ = surf.ao[mask]
    part_names = list(mod.PARTS)
    pidx = {n: i for i, n in enumerate(part_names)}
    bone_to_part = np.zeros(len(sk.names), np.int32)
    for pn, bns in mod.PARTS.items():
        for bn in bns:
            bone_to_part[sk.index(bn)] = pidx[pn]
    parts = bone_to_part[surf.bone[mask]]

    x, y, z = P[:, 0], P[:, 1], P[:, 2]
    r = np.hypot(x, z)
    ang = np.arctan2(x, z)  # 0 at +z, 72 deg steps
    c5 = np.cos(5.0 * ang)  # +1 on ridges, -1 in furrows

    # Fold points into the primary 72-degree sector and sample organic variation from Tripo HD donor
    a_fold = (ang % (tau / 5.0)) - (tau / 10.0)
    q = np.stack([r * np.sin(a_fold), np.clip(y, 0.02, 2.34), r * np.cos(a_fold)], -1)
    # Normalize Tripo donor colour into a subtle organic luminance/chroma modulation (~+/-14%)
    donor = made_by.tripo_donor().colour(q)
    d_luma = donor @ np.array([0.2126, 0.7152, 0.0722])
    d_mod = np.clip(0.88 + 0.24 * ((d_luma - float(np.median(d_luma))) / 0.12 + 0.5), 0.76, 1.16)
    grain = _hash_noise(P)

    rgb = np.zeros((len(P), 3), float)

    # 1. Torso: dark slate-grey five-ridged barrel + pale grey gilled neck + dark sea-green lower starfish hub
    m_torso = parts == pidx['torso']
    if m_torso.any():
        yt = y[m_torso]
        c5t = c5[m_torso]
        rt = r[m_torso]
        gt = grain[m_torso]
        # Base dark slate-grey leather barrel with darker recessed furrows and faint horizontal banding
        band = 0.022 * np.sin(yt * 38.0)
        ridge_lift = 0.032 * c5t
        barrel = np.stack([
            0.22 + ridge_lift + band + 0.015 * gt,
            0.24 + ridge_lift + band + 0.015 * gt,
            0.255 + ridge_lift + band + 0.015 * gt,
        ], -1)
        # Pale-grey bulbous gilled neck (y = 1.82..2.12)
        t_neck = _smoothstep(1.80, 1.92, yt)
        gill = 0.024 * np.sin(yt * 58.0)
        neck_col = np.stack([0.33 + gill, 0.345 + gill, 0.335 + gill], -1)
        col = barrel * (1.0 - t_neck[:, None]) + neck_col * t_neck[:, None]
        # Dark sea-green lower starfish hub (y < 0.74) + reddish lower inner tubes (y < 0.64, c5 < -0.3)
        t_base = 1.0 - _smoothstep(0.62, 0.78, yt)
        hub_col = np.array([0.145, 0.235, 0.175]) + 0.018 * gt[:, None]
        col = col * (1.0 - t_base[:, None]) + hub_col * t_base[:, None]
        m_low_tube = (yt < 0.63) & (c5t < -0.35) & (rt > 0.19)
        if m_low_tube.any():
            col[m_low_tube] = np.array([0.31, 0.145, 0.135]) + 0.015 * gt[m_low_tube, None]
        rgb[m_torso] = col * d_mod[m_torso, None]

    # 2. Starfish head: muted ochre-yellow crown, desaturated prismatic cilia, yellowish eye-stalks, glassy crimson eyes, reddish toothed mouths
    m_head = parts == pidx['head']
    if m_head.any():
        yh, rh, c5h, ah, nh, gh = y[m_head], r[m_head], c5[m_head], ang[m_head], N[m_head], grain[m_head]
        # Muted ochre-yellow five-pointed starfish crown
        col = np.tile(np.array([0.355, 0.305, 0.175]), (len(yh), 1)) + 0.018 * gh[:, None]
        # Central recessed breathing slit atop the crown (dark slate-ochre crease)
        m_slit = (rh < 0.055) & (yh > 2.20)
        col[m_slit] = np.array([0.11, 0.095, 0.075])
        # Subtle desaturated prismatic cilia along lobe shoulders (cool teal, dull violet, faded ochre — strictly non-neon)
        m_cilia = (rh > 0.20) & (rh < 0.34) & (yh >= 2.18) & (yh <= 2.25) & (np.abs(c5h) < 0.55)
        if m_cilia.any():
            ph = (ah[m_cilia] * 5.0 + rh[m_cilia] * 18.0) % tau
            c_teal = np.array([0.21, 0.30, 0.29])
            c_viol = np.array([0.28, 0.22, 0.31])
            c_ochr = np.array([0.36, 0.31, 0.19])
            w1 = 0.5 + 0.5 * np.cos(ph)
            w2 = 0.5 + 0.5 * np.cos(ph - 2.094)
            w3 = 0.5 + 0.5 * np.cos(ph - 4.188)
            ws = w1 + w2 + w3 + 1e-9
            col[m_cilia] = (w1[:, None] * c_teal + w2[:, None] * c_viol + w3[:, None] * c_ochr) / ws[:, None]
        # Five eye-stalks (yellowish tubes on the 5 points, y > 2.23, c5 > 0.55)
        m_stalk = (yh > 2.22) & (rh > 0.26) & (c5h > 0.55)
        col[m_stalk] = np.array([0.37, 0.32, 0.18]) + 0.014 * gh[m_stalk, None]
        # Five glassy dark crimson-red eye globes at the eye-stalk tips (wet specular glint, NO emissive glow)
        m_eye = (yh > 2.30) & (rh > 0.36) & (c5h > 0.65)
        if m_eye.any():
            glint = np.clip(nh[m_eye, 1] * 0.6 + 0.4, 0.0, 1.0) ** 4
            col[m_eye] = np.array([0.28, 0.055, 0.055]) + glint[:, None] * np.array([0.14, 0.06, 0.05])
        # Five reddish bell-mouthed inner tubes (at inner valleys c5 < -0.25, y > 2.22, r > 0.14)
        m_mouth = (yh > 2.21) & (rh > 0.13) & (c5h < -0.20)
        if m_mouth.any():
            col[m_mouth] = np.array([0.33, 0.14, 0.13]) + 0.015 * gh[m_mouth, None]
            # Tiny pale-ivory tooth rim at the flared bell tips
            m_teeth = m_mouth & (rh > 0.265) & (yh > 2.295)
            col[m_teeth] = np.array([0.41, 0.39, 0.33])
        rgb[m_head] = col

    # 3. Five branching light ash-grey crinoid arms
    arm_ids = [pidx[f'arm{k}'] for k in range(5)]
    m_arm = np.isin(parts, arm_ids)
    if m_arm.any():
        ra = r[m_arm]
        ga = grain[m_arm]
        # Light ash-grey stalks warming slightly toward pale cartilaginous tips, ringed like crinoid stems
        ring = 0.022 * np.sin(ra * 64.0)
        tip_t = _smoothstep(0.68, 1.08, ra)
        col = np.stack([
            0.31 + 0.04 * tip_t + ring + 0.014 * ga,
            0.325 + 0.035 * tip_t + ring + 0.014 * ga,
            0.315 + 0.025 * tip_t + ring + 0.014 * ga,
        ], -1)
        rgb[m_arm] = col * (0.94 + 0.10 * (d_mod[m_arm] - 1.0))[:, None]

    # 4. Five folding serrated dark-grey membranous wings with lighter pale-grey tubular struts
    wing_ids = [pidx[f'wing{k}'] for k in range(5)]
    m_wing = np.isin(parts, wing_ids)
    if m_wing.any():
        yw, rw, gw = y[m_wing], r[m_wing], grain[m_wing]
        # Membrane base: dark slate-charcoal leathery web slightly darker than barrel ridges
        mem = np.stack([0.165 + 0.015 * gw, 0.18 + 0.015 * gw, 0.195 + 0.015 * gw], -1)
        # Lighter pale-grey tubular ribs along leading edge (y ~ 1.66 + 0.48*(r-0.27)), mid rib (y ~ 1.52), lower rib (y ~ 1.40 - 0.85*(r-0.28))
        d_top = np.abs(yw - (1.66 + 0.48 * (rw - 0.27)))
        d_mid = np.abs(yw - (1.54 - 0.07 * (rw - 0.29)))
        d_bot = np.abs(yw - (1.40 - 0.85 * (rw - 0.28)))
        strut = np.maximum.reduce([
            1.0 - _smoothstep(0.016, 0.042, d_top),
            1.0 - _smoothstep(0.014, 0.038, d_mid),
            1.0 - _smoothstep(0.014, 0.036, d_bot),
        ])
        strut_col = np.array([0.33, 0.345, 0.35])
        col = mem * (1.0 - strut[:, None]) + strut_col * strut[:, None]
        rgb[m_wing] = col * d_mod[m_wing, None]

    # 5. Five muscular dark sea-green lower starfish limbs + lighter green-veined triangular webbed paddles
    foot_ids = [pidx[f'foot{k}'] for k in range(5)]
    m_foot = np.isin(parts, foot_ids)
    if m_foot.any():
        yf, rf, af, gf = y[m_foot], r[m_foot], ang[m_foot], grain[m_foot]
        # Tough dark sea-green muscular arms
        arm_col = np.stack([0.135 + 0.015 * gf, 0.225 + 0.018 * gf, 0.165 + 0.015 * gf], -1)
        # Lighter green-veined triangular webbed paddles (y < 0.075, r > 0.48)
        t_pad = (1.0 - _smoothstep(0.045, 0.085, yf)) * _smoothstep(0.47, 0.54, rf)
        # 5 radial veins fanning across each paddle
        a_local = ((af + pi / 5.0) % (tau / 5.0)) - pi / 5.0
        vein = np.exp(-((np.sin(a_local * 26.0)) ** 2) * 8.0)
        pad_col = np.stack([
            0.16 + 0.09 * vein,
            0.275 + 0.095 * vein,
            0.21 + 0.075 * vein,
        ], -1)
        col = arm_col * (1.0 - t_pad[:, None]) + pad_col * t_pad[:, None]
        rgb[m_foot] = col * (0.94 + 0.12 * (d_mod[m_foot] - 1.0))[:, None]

    # 6. Five-sided dark metallic molecular-disturbance emitter (cold gunmetal/patinated bronze + pale crystalline focus tip)
    m_emit = parts == pidx['emitter']
    if m_emit.any():
        ze, ne = z[m_emit], N[m_emit]
        spec = np.clip(ne[:, 1] * 0.5 + ne[:, 2] * 0.4 + 0.35, 0.0, 1.0) ** 3
        metal = np.array([0.17, 0.195, 0.215]) + spec[:, None] * np.array([0.15, 0.16, 0.17])
        # Subtle pale frost-teal crystalline focus tip at the very front (z > 0.63) — matte/glint, no emissive bloom
        t_tip = _smoothstep(0.63, 0.66, ze)
        tip_col = np.array([0.27, 0.38, 0.39])
        rgb[m_emit] = metal * (1.0 - t_tip[:, None]) + tip_col * t_tip[:, None]

    # Ambient occlusion shading (gentle, preserving form without crushing dark sea-green/slate)
    ao = 0.62 + 0.38 * np.clip(np.asarray(occ, float), 0.0, 1.0)
    rgb = np.clip(rgb * ao[:, None], 0.03, 0.44)
    out = np.zeros(surf.pos.shape, float)
    out[mask] = rgb
    return out, np.zeros(mask.shape, float)
