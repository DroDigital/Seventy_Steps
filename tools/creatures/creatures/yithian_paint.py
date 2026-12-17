"""
The Great Race Yithian's 256 px page ("The Shadow out of Time"; docs/creature_models/yithian.md, Phase 14a):
- Olive-ochre / slate-grey horizontally ridged semi-elastic cone trunk modulated subtly by the Tripo HD cone donor
  (`yithian_body.tripo_donor()`), fading at the base into a darker wet rubbery grey-slate viscous pedestal (`base`).
- Two olive-grey ridgy claw-stalks ending in darker bone-ivory/tan serrated chitinous pincers (`clawL`, `clawR`).
- One dorsal-rear flexible stalk branching cleanly into four flared dull-crimson trumpet feeding organs (`trumpets`).
- One front neck stalk crowned by the irregular matte yellowish globe (`head`) with 3 glossy pitch-dark eyes (high specular wet glint,
  zero glow), 4 pale ash-grey flower crown stalks (`flowers`), and 8 muted sea-green drooping tendrils (`tendrils`).
- One archaic dark-iron and tarnished-brass camera-like electrical weapon (`weapon`) held clasped in `clawR`.
"""

from __future__ import annotations

from math import radians, sin, cos

import numpy as np

import yithian_body as made_by


def _smoothstep(edge0, edge1, x):
    t = np.clip((x - edge0) / max(edge1 - edge0, 1e-9), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def _hash_noise(p):
    """Cheap deterministic 3D leathery skin grain in -1..+1."""
    s = (
        np.sin(p[:, 0] * 29.3 + p[:, 1] * 21.7 + p[:, 2] * 17.9)
        * np.cos(p[:, 0] * 15.1 - p[:, 1] * 35.3 + p[:, 2] * 27.1)
        + 0.5 * np.sin(p[:, 0] * 61.7 + p[:, 1] * 49.3 - p[:, 2] * 43.9)
    )
    return np.clip(s, -1.0, 1.0)


def paint(surf, kit, skin_name, mod, sk):
    """Per-texel RGB (0..1) + zero glow `(H, W)`, kept safely below lantern bloom floor (`mean ~0.23`, `max <= 0.44`)."""
    mask = surf.mask
    P = surf.pos[mask]
    occ = surf.ao[mask]
    part_names = list(mod.PARTS)
    pidx = {n: i for i, n in enumerate(part_names)}
    bone_to_part = np.zeros(len(sk.names), np.int32)
    for pn, bns in mod.PARTS.items():
        for bn in bns:
            bone_to_part[sk.index(bn)] = pidx[pn]
    parts = bone_to_part[surf.bone[mask]]
    x, y, z = P[:, 0], P[:, 1], P[:, 2]

    # Sample organic luminance/chroma variation from Tripo HD cone donor
    q = np.stack([x, np.clip(y, 0.02, made_by.CONE_H - 0.02), z], -1)
    donor = made_by.tripo_donor().colour(q)
    d_luma = donor @ np.array([0.2126, 0.7152, 0.0722])
    d_mod = np.clip(0.88 + 0.24 * ((d_luma - float(np.median(d_luma))) / 0.14 + 0.5), 0.78, 1.16)
    grain = _hash_noise(P)

    rgb = np.zeros((len(P), 3), float)

    # 1. Viscous grey basal pedestal & directional skirt (`base`)
    m_base = parts == pidx['base']
    if m_base.any():
        yb = y[m_base]
        gb = grain[m_base]
        rb = np.hypot(x[m_base], z[m_base])
        wet_rim = 0.03 * np.sin(rb * 22.0) * (1.0 - _smoothstep(0.05, 0.24, yb))
        base_col = np.array([0.14, 0.15, 0.16]) + wet_rim[:, None] + 0.012 * gb[:, None]
        # Blend upward into lower cone tones near y ~ 0.22..0.28
        t_up = _smoothstep(0.18, 0.30, yb)
        cone_low = np.array([0.21, 0.23, 0.19]) + 0.016 * gb[:, None]
        rgb[m_base] = (base_col * (1.0 - t_up[:, None]) + cone_low * t_up[:, None]) * d_mod[m_base, None]

    # 2. Horizontally ringed semi-elastic conical trunk (`cone`)
    m_cone = parts == pidx['cone']
    if m_cone.any():
        yc = y[m_cone]
        gc = grain[m_cone]
        ring_wave = np.sin(yc / made_by.CONE_H * np.pi * 24.0)
        mottle = 0.018 * np.sin(x[m_cone] * 11.0 + z[m_cone] * 13.0)
        col = np.stack([
            0.235 + 0.042 * ring_wave + mottle + 0.016 * gc,
            0.250 + 0.038 * ring_wave + mottle + 0.016 * gc,
            0.195 + 0.024 * ring_wave + mottle + 0.012 * gc,
        ], -1)
        # Subtle transition into wet basal grey at very bottom of coneLo
        t_skirt = 1.0 - _smoothstep(0.12, 0.28, yc)
        skirt_col = np.array([0.15, 0.16, 0.17]) + 0.012 * gc[:, None]
        rgb[m_cone] = (col * (1.0 - t_skirt[:, None]) + skirt_col * t_skirt[:, None]) * d_mod[m_cone, None]

    # 3. Left & right 1-ft-thick ridgy stalks ending in serrated chitinous claws (`clawL`, `clawR`)
    for pn in ('clawL', 'clawR'):
        mc = parts == pidx[pn]
        if mc.any():
            yc = y[mc]
            zc = z[mc]
            gc = grain[mc]
            t_nip = _smoothstep(0.42, 0.56, zc)
            stalk_r = 0.024 * np.sin((yc + zc) * 32.0)
            stalk_col = np.stack([0.23 + stalk_r + 0.015 * gc, 0.245 + stalk_r + 0.015 * gc, 0.20 + stalk_r], -1)
            # Dark chitinous bone-ivory serrated pincers with grooved dark jaw edge
            serr = 0.035 * np.sin(zc * 55.0) * _smoothstep(0.55, 0.90, zc)
            pincer_col = np.stack([0.33 + serr + 0.014 * gc, 0.305 + serr + 0.014 * gc, 0.23 + serr], -1)
            rgb[mc] = stalk_col * (1.0 - t_nip[:, None]) + pincer_col * t_nip[:, None]

    # 4. Dorsal-rear stalk and four flared crimson trumpet organs (`trumpets`)
    mt = parts == pidx['trumpets']
    if mt.any():
        yt = y[mt]
        zt = z[mt]
        gt = grain[mt]
        t_red = _smoothstep(2.48, 2.66, yt + (zt + 0.42) * -0.5)
        stalk_col = np.array([0.23, 0.22, 0.19]) + 0.016 * gt[:, None]
        rim = 0.028 * np.sin(yt * 42.0 + zt * 36.0)
        crimson_col = np.stack([0.34 + rim + 0.015 * gt, 0.115 + rim * 0.4, 0.125 + rim * 0.4], -1)
        dist_hub = np.hypot(x[mt], np.hypot(yt - 2.52, zt + 0.42))
        mouth = _smoothstep(0.32, 0.44, dist_hub)
        crimson_col *= (1.0 - 0.28 * mouth[:, None])
        rgb[mt] = stalk_col * (1.0 - t_red[:, None]) + crimson_col * t_red[:, None]

    # 5. Neck stalk & irregular mottled parchment-ochre cranium with three deeply recessed dark eyes (`head`)
    mh = parts == pidx['head']
    if mh.any():
        yh = y[mh]
        xh = x[mh]
        zh = z[mh]
        gh = grain[mh]
        t_globe = _smoothstep(2.44, 2.58, yh)
        neck_col = np.array([0.23, 0.24, 0.19]) + 0.015 * gh[:, None]
        wrinkle = 0.022 * np.sin(yh * 40.0 + xh * 24.0)
        mottle_v = 0.018 * np.cos(xh * 32.0 - zh * 28.0)
        # Desaturated organic parchment-ochre/olive cranium with dark age veins (not toy yellow)
        yellow_col = np.stack([0.315 + wrinkle + mottle_v + 0.016 * gh, 0.285 + wrinkle + mottle_v + 0.014 * gh, 0.175 + 0.012 * gh], -1)
        col = neck_col * (1.0 - t_globe[:, None]) + yellow_col * t_globe[:, None]
        # Three great glossy obsidian eyes in bruised fleshy sockets along cranial circumference
        hc = np.array([0.0, 2.72, 0.26])
        for ang_deg in (0.0, 56.0, -56.0):
            a = radians(ang_deg)
            ec = hc + np.array([0.255 * sin(a), 0.005, 0.255 * cos(a)])
            de = np.linalg.norm(P[mh] - ec[None, :], axis=1)
            m_socket = (de >= 0.068) & (de < 0.095)
            if m_socket.any():
                col[m_socket] *= 0.68
            m_eye = de < 0.072
            if m_eye.any():
                rim_lid = _smoothstep(0.056, 0.072, de[m_eye])
                eye_rgb = np.array([0.032, 0.032, 0.042])[None, :] * (1.0 - rim_lid[:, None]) + np.array([0.16, 0.14, 0.09])[None, :] * rim_lid[:, None]
                glint = np.linalg.norm(P[mh][m_eye] - (ec + np.array([0.014 * sin(a), 0.024, 0.046 * cos(a)]))[None, :], axis=1) < 0.020
                eye_rgb[glint] = np.array([0.27, 0.28, 0.30])
                col[m_eye] = eye_rgb
        rgb[mh] = col

    # 6. Four ash-grey fluted blossom crown stalks (`flowers`)
    mf = parts == pidx['flowers']
    if mf.any():
        yf = y[mf]
        gf = grain[mf]
        t_petals = _smoothstep(3.00, 3.12, yf)
        stem = np.array([0.255, 0.260, 0.270]) + 0.012 * gf[:, None]
        petal = np.array([0.355, 0.345, 0.365]) + 0.014 * gf[:, None]
        rgb[mf] = stem * (1.0 - t_petals[:, None]) + petal * t_petals[:, None]

    # 7. Eight heavier drooping greenish tendrils (`tendrils`)
    mten = parts == pidx['tendrils']
    if mten.any():
        yten = y[mten]
        gten = grain[mten]
        t_tip = 1.0 - _smoothstep(2.12, 2.52, yten)
        rgb[mten] = np.stack([
            0.165 - 0.025 * t_tip + 0.012 * gten,
            0.265 - 0.030 * t_tip + 0.014 * gten,
            0.200 - 0.020 * t_tip + 0.012 * gten,
        ], -1)

    # 8. Enlarged antique brass & gunmetal camera electrical weapon (`weapon`)
    mw = parts == pidx['weapon']
    if mw.any():
        zw = z[mw]
        yw = y[mw]
        rw = np.hypot(x[mw] + 0.76, yw - 2.18)
        gw = grain[mw]
        t_brass = _smoothstep(0.945, 0.968, zw)
        rib = 0.028 * np.sin(zw * 110.0)
        iron = np.array([0.095, 0.100, 0.115]) + 0.010 * gw[:, None]
        brass = np.stack([0.375 + rib, 0.285 + rib * 0.8, 0.125 + rib * 0.4], -1)
        col = iron * (1.0 - t_brass[:, None]) + brass * t_brass[:, None]
        # Top capacitor fins and side dial read as antique brass accents on iron box
        m_trim = (yw > 2.265) | (x[mw] < -0.852)
        if m_trim.any():
            col[m_trim] = np.array([0.36, 0.27, 0.12])
        # Cold slate-teal focusing glass aperture inside flared lens hood front (z > 1.115, r < 0.056)
        m_lens = (zw > 1.115) & (rw < 0.056)
        if m_lens.any():
            col[m_lens] = np.array([0.085, 0.185, 0.225])
        rgb[mw] = col

    # Apply subtle AO shading and enforce conservative luminance ceiling (no bloom)
    rgb = np.clip(rgb * (0.76 + 0.24 * occ[:, None]), 0.018, 0.44)
    glow = np.zeros(surf.mask.shape, float)
    out = np.zeros((*surf.mask.shape, 3), float)
    out[mask] = rgb
    return out, glow
