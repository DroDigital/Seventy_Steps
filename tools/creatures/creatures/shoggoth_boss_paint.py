"""
Elder Shoggoth texture page (`page_base.png`, 1024 px): unbroken obsidian-petrol iridescent tar mass,
concealed dark crimson inner `mawThroat`, and 24 3D sickly greenish-yellow eye-pustules (shoggoth_kit.paint_shoggoth). Since
2026-12-19 three things laid over it here: the pods painted from the Tripo tentacle's own texture, its colours brought to the mass's
so the two read as one matter (shoggoth_boss_pods.py; KEEP of the tentacle's own kept, its green pustules among it); a violet sheen
turning through the petrol of the mass where it faces away (the tale's "iridescent", the references' oil-on-tar); and the five
mouths, shut, each a puckered scar with a ring of pale teeth in its folds, that opens when its morph does.
"""

from __future__ import annotations

import numpy as np

import shoggoth_boss_body as bd
import shoggoth_boss_pods as pods
import shoggoth_kit as sk_kit

KEEP = 0.4  # of the tentacle's own colour kept on the pods, past its match to the mass's
VIOLET = np.array([0.075, 0.030, 0.115])  # the sheen's violet, laid on at most this much
SCAR = np.array([0.090, 0.030, 0.045])  # a shut mouth's deep pucker
TOOTH = np.array([0.62, 0.60, 0.48])  # its teeth, yellowed
TEETH = 14  # teeth about a mouth


def paint(surf, kit, skin, mod, sk):
    sx, sy = bd.scales()
    pod_idx = {sk.index(b) for b in bd.POD_BONES}
    eye_map = {sk.index(sp['name']): i for i, sp in enumerate(bd.EYE_SPECS)}
    throat_idx = sk.index('mawThroat')
    col, glow = sk_kit.paint_shoggoth(
        surf, kit, bd.raw(), sx, sy, pod_idx, bd.EYE_SPECS, eye_map, throat_idx
    )
    m = surf.mask
    bone = surf.bone[m]
    out = col[m]
    mass = ~np.isin(bone, list(pod_idx) + list(eye_map) + [throat_idx])
    _sheen(out, surf.pos[m], surf.nrm[m], kit.noise(2.6, seed=41)[m], mass)
    _pods(out, surf.pos[m], bone, sk, mass)
    _mouths(out, surf.pos[m], mass)
    col[m] = np.clip(out, 0.0, 1.0)
    return col, glow


def _sheen(out, p, n, swirl, mass):
    """Violet turning through the petrol where the mass faces away from the eye, in bands that swirl over it."""
    rim = np.clip(1.0 - np.abs(n[:, 2]), 0.0, 1.0) ** 1.4
    band = 0.5 + 0.5 * np.sin(p[:, 1] * 3.1 - p[:, 0] * 1.7 + swirl * 4.0)
    out[mass] += (VIOLET * (rim * band ** 2)[:, None])[mass]


def _pods(out, p, bone, sk, mass):
    """Each pod's texels from the tentacle's own texture, each channel's mean and spread brought to the mass's, KEEP of its own kept."""
    m1, s1 = out[mass].mean(0), out[mass].std(0) + 1e-4
    for sp in bd.POD_SPECS:
        mine = np.isin(bone, [sk.index(b) for b in sp['bones']])
        if not mine.any():
            continue
        own = pods.colour(sp, p[mine])
        m0, s0 = own.mean(0), own.std(0) + 1e-4
        matched = (own - m0) / s0 * s1 + m1
        out[mine] = matched + (own - matched) * KEEP


def _mouths(out, p, mass):
    """The five mouths, shut: a dark pucker, folds drawn into it, a ring of teeth in the folds, and a wet lip round them. The three
    that tear open at its change of phase (`bd.tear_specs`) are only a faint pucker in the flesh until then, their teeth deeper in."""
    for mo, faint in [(m, False) for m in bd.mouth_specs()] + [(t, True) for t in bd.tear_specs()]:
        c, nm, r = mo['surface'], mo['normal'], mo['rad']
        v = p - c
        depth = v @ nm
        flat_v = v - depth[:, None] * nm
        flat = np.linalg.norm(flat_v, axis=1)
        near = mass & (np.abs(depth) < 0.6 * r) & (flat < 1.25 * r)
        if not near.any():
            continue
        side = np.cross([0.0, 1.0, 0.0], nm)
        side /= max(float(np.linalg.norm(side)), 1e-6)
        up = np.cross(nm, side)
        ang = np.arctan2(flat_v @ up, flat_v @ side)
        u = flat / r
        fold = 0.5 + 0.5 * np.cos(9.0 * ang + 3.0 * u)
        dark = np.clip(1.0 - u / 0.9, 0.0, 1.0) ** 0.8 * (0.55 + 0.45 * fold) * (0.45 if faint else 1.0)
        tooth = (np.abs(u - (0.32 if faint else 0.5)) < 0.08) & (np.cos(TEETH * ang) > 0.55)
        lip = np.exp(-(((u - 1.0) / 0.12) ** 2)) * (0.4 if faint else 1.0)
        c_near = out[near]
        c_near = c_near + (SCAR - c_near) * dark[near, None]
        c_near = c_near + 0.10 * lip[near, None]
        t = tooth[near]
        teeth = TOOTH * (0.75 + 0.25 * fold[near][t, None])
        c_near[t] = c_near[t] + (teeth - c_near[t]) * (0.5 if faint else 1.0)
        out[near] = c_near
