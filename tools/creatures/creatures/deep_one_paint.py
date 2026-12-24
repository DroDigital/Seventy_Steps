"""
The Deep One's page (docs/creature_models/deep_one.md): the texture Tripo AI painted on the body it made from the sheet's words, worn as it was made
(tripo_page.py; the author, 2026-12-24): its own cold grey-green, its pale scaled belly, the dark red frills of the gills, the scales down its back. The
light painted into it is evened, its highlights are held (by the moon its brow and arms burned white), and three things are put right, for the tale's
sake: the hide is brought a little toward its kin's green ("their predominant colour was a greyish-green, though they had white bellies"); the right
gill's frill takes the left's colours (Tripo painted only the left red); and the eyes Tripo left as white balls are filmed over a dead grey-white with
no pupil, as Mother Hydra's and Father Dagon's ("prodigious bulging eyes that never closed"), with a wet light.
"""

from __future__ import annotations

import numpy as np

import tripo_page as page
import tripo_paint as tp

GLASS = np.array([0.42, 0.45, 0.40])  # filmed, as the kin's: no pupil
EYE_R = 0.06  # each ball's size (m): prodigious
MIDDLE = 0.225  # the page's middle brightness
KIN = 0.5  # how far its hide goes to the kin's greyish green


def _frills(p):
    """How much a point is on a gill's frill at the side of the neck (either side), 0..1."""
    return tp.ramp(0.13, 0.16, np.abs(p[..., 0])) * tp.ramp(1.48, 1.53, p[..., 1]) * tp.ramp(1.82, 1.76, p[..., 1]) * tp.ramp(-0.16, -0.1, p[..., 2]) * tp.ramp(0.2, 0.14, p[..., 2])


def paint(surf, kit, skin_name, mod, sk):
    body = mod.made()
    m = surf.mask

    def find(p, n):
        right = (p[:, 0] < 0) & (_frills(p) > 0)
        return body.colour(np.where(right[:, None], p * [-1.0, 1.0, 1.0], p))
    col, raw = page.worn(surf, find, MIDDLE, share=0.35, knee=1.5, top=2.1, rich=1.25)  # (little evened: its pale belly is its own)
    col = page.toward(col, tp.HIDE, KIN * (1.0 - tp.reds(raw)))
    col *= page.shade(surf)
    centres = [np.array(mod.ANCHORS[k][1]) - [0.0, 0.0, EYE_R] for k in ('eyeL', 'eyeR')]
    col, glow = tp.eyes(col, np.zeros(m.shape), surf, centres, EYE_R, GLASS, None, shine=0.4)
    return np.clip(col, 0, 1) * m[..., None], glow * m
