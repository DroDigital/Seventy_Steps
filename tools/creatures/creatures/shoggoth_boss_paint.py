"""
The Elder Shoggoth's page (docs/creature_models/shoggoth.md, Rework): the texture Tripo AI painted on the mass it made, and on the tentacle made alone for
the pods (shoggoth_boss_pods.py), worn as they were made (tripo_page.py; the author, 2026-12-24): the pits and hanging folds of wet black tar, the dull
greenish eyes staring out all over it ("myriads of temporary eyes forming and unforming"), the tentacle's small green pustules. The light painted in is
evened and the eyes' whites held, so that only the eyes that move are lit; the pods are brought to the mass's brightness and most of the way to its hue
(tripo_match.py), one matter. Black as it came, it goes a little to a petrol black, and a violet sheen turns through it where the mass faces away (the
tale's "iridescent", the references' oil on tar: `tar`). Painted still: the 24 eye-pustules that swell and sink and are lit, the crimson
throat (shoggoth_kit.paint_shoggoth), and the five mouths, shut, each a puckered scar with a ring of pale teeth in its folds, that opens when its morph
does.
"""

from __future__ import annotations

import numpy as np

import shoggoth_boss_body as bd
import shoggoth_boss_pods as pods
import shoggoth_kit as sk_kit
import tripo_match as match
import tripo_paint as tp
import tripo_page as page

MIDDLE = 0.10
PODS = 0.7  # how far the pods are balanced to the mass
SCAR = np.array([0.090, 0.030, 0.045])  # a shut mouth's deep pucker
TOOTH = np.array([0.62, 0.60, 0.48])  # its teeth, yellowed
TEETH = 14  # teeth about a mouth
PETROL = np.array([0.34, 0.45, 0.46])  # the black it goes toward
VIOLET = np.array([0.45, 0.34, 0.58])  # and the sheen that turns through it


def tar(surf, kit, find, on, middle, petrol=0.55):
    """The mass's own colours where `on`, as black as the tale's, the sheen turning through them."""
    col, _ = page.worn(surf, find, middle, reach=0.5, share=0.4, knee=1.7, top=3.2, where=on)
    col = page.toward(col, PETROL, petrol)
    p, n = surf.pos, surf.nrm
    away = np.clip(1.0 - np.abs(n[..., 2]), 0.0, 1.0) ** 1.4
    band = 0.5 + 0.5 * np.sin(p[..., 1] * 3.1 - p[..., 0] * 1.7 + 4.0 * kit.noise(2.6, seed=41))
    return page.toward(col, VIOLET, 0.6 * away * band ** 2) * page.shade(surf)


def _whole(p, bone, sk):
    """The generated colour of each place: the mass's own, and on a pod the tentacle's, balanced to it."""
    sx, sy = bd.scales()
    out = bd.raw().colour(p / [sx, sy, sx])
    light, want = float(np.median(tp.luma(out))), match.cast(out)
    for sp in bd.POD_SPECS:
        mine = np.isin(bone, [sk.index(b) for b in sp['bones']])
        if mine.any():
            own = pods.colour(sp, p[mine])
            own = own * light / max(float(np.median(tp.luma(own))), 1e-3)
            out[mine] = match.matched(own, match.cast(own), want, PODS)
    return out


def paint(surf, kit, skin, mod, sk):
    sx, sy = bd.scales()
    pod_idx = {sk.index(b) for b in bd.POD_BONES}
    eye_map = {sk.index(sp['name']): i for i, sp in enumerate(bd.EYE_SPECS)}
    throat = sk.index('mawThroat')
    made, glow = sk_kit.paint_shoggoth(surf, kit, bd.raw(), sx, sy, pod_idx, bd.EYE_SPECS, eye_map, throat)
    on = surf.mask & ~np.isin(surf.bone, [*eye_map, throat])
    bone = surf.bone[on]
    col = tar(surf, kit, lambda p, n: _whole(p, bone, sk), on, MIDDLE, petrol=0.35)
    out = col[on]
    _mouths(out, surf.pos[on], ~np.isin(bone, list(pod_idx)))
    made[on] = np.clip(out, 0.0, 1.0)
    return made, glow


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
