"""
The Elder Shoggoth's page (docs/creature_models/shoggoth.md, Rework): the texture Tripo AI painted on the mass it made, and on the tentacle made alone for
the pods (shoggoth_boss_pods.py), worn as they were made (tripo_page.py; the author, 2026-12-24): the pits and hanging folds of wet black tar, the dull
greenish eyes staring out all over it ("myriads of temporary eyes forming and unforming"), the tentacle's small green pustules. The light painted in is
evened and the eyes' whites held, so that only the eyes that move are lit; the pods are brought to the mass's brightness and most of the way to its hue
(tripo_match.py), one matter. Black as it came, it goes a little to a petrol black, and a violet sheen turns through it where the mass faces away (the
tale's "iridescent", the references' oil on tar: `tar`). What its code made is in matter of the generator's (shoggoth_paint.py), and is all of this page that is worn
since 2026-12-27: the eye-pustules that swell and sink, each one of the great eyes it made on the mass; its throat; and the five toothed mouths
its flesh opens, and the three that tear open at its change of phase, fainter.
"""

from __future__ import annotations

import numpy as np

import shoggoth_boss_body as bd
import shoggoth_boss_pods as pods
import shoggoth_kit as sk_kit
import shoggoth_paint as matter
import tripo_match as match
import tripo_paint as tp
import tripo_page as page

MIDDLE = 0.10
PODS = 0.7  # how far the pods are balanced to the mass
TORN = 0.40  # how far a mouth that has not torn open yet is seen
# The finest eyes the generator made on the mass, one high: the middle of each ball, how wide it is, and which way it looks
EYES = (((0.077, 0.748, 0.211), 0.0452, (0.15, 0.05, 0.98)), ((-0.031, 0.677, 0.252), 0.0386, (-0.21, 0.26, 0.94)), ((0.161, 0.558, 0.233), 0.0500, (0.27, 0.16, 0.95)),
        ((-0.125, 0.515, 0.284), 0.0451, (-0.38, -0.03, 0.92)), ((0.078, 0.486, 0.283), 0.0456, (0.04, -0.10, 0.99)))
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
    made[on] = np.clip(out, 0.0, 1.0)
    scales = np.array([sx, sy, sx])
    matter.mouths(surf, made, glow, bd.ID, scales, bd.mouth_specs(), 1.0)
    matter.mouths(surf, made, glow, bd.ID, scales, bd.tear_specs(), TORN)
    matter.pustules(surf, made, glow, bd.ID, scales, bd.EYE_SPECS, EYES)
    matter.throat(surf, made, glow, throat, bd.maw_center(), 0.80 * bd.MAW_R)
    return made, glow
