"""
The shantak's page (docs/creature_models/shantak.md, "Page and paint"): the texture Tripo AI painted on the body it made, worn as it was made
(tripo_page.py; the author, 2026-12-24): the slate-black scales with their grey-green sheen, darker in their gaps, the long horse's face, the yellow
teeth in the leer, the leathery webs and their torn white flecks. The light painted into it is evened and its highlights are held. Laid over it, for
the tale's sake: along each wing's leading edge, over its wrist and down its fingers' ridges "the rime and nitre of the nether pits", a white crust
broken into plates (the wing was grown in code to seven metres, so Tripo's own rime is stretched thin); and the eyes dark under a heavy lid, a cold
light caught in each, lit of itself a little, so that the leer is seen out of the dark (Tripo gave them amber; the sheet: "no glow").
"""

from __future__ import annotations

import numpy as np

import region_skin as rs
import shantak_body as made_by
import tripo_page as page
import tripo_paint as tp
from shantak_rig import J, SIDES, side_of, wing

MIDDLE = 0.135  # a slate-black hide: dark, its scales still told by night
RIME = np.array([0.425, 0.46, 0.47])  # the crust, no whiter than the lantern bears
ICE = np.array([0.23, 0.27, 0.285])  # where it lies thin on the hide
# a texel is 5 cm here: the mean of a few places in it, or its scales turn to specks
TAPS = 0.02 * np.array([(0, 0, 0), (1, 1, 1), (1, -1, -1), (-1, 1, -1), (-1, -1, 1)])
EYE = np.array([0.030, 0.028, 0.030])
LID = np.array([0.060, 0.062, 0.064])
GLINT = np.array([0.74, 0.80, 0.70])


def _noise(p, size, seed=0.0):
    """A soft grain over the body, 0..1, its lumps `size` metres."""
    q = p / size + seed
    i = np.floor(q).astype(np.int64)
    f = q - i
    f = f * f * (3 - 2 * f)
    total = np.zeros(p.shape[:-1])
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                h = ((i[..., 0] + dx) * 73856093) ^ ((i[..., 1] + dy) * 19349663) ^ ((i[..., 2] + dz) * 83492791)
                v = ((h * 2654435761) & 0xffff) / 65535.0
                w = (f[..., 0] if dx else 1 - f[..., 0]) * (f[..., 1] if dy else 1 - f[..., 1]) * (f[..., 2] if dz else 1 - f[..., 2])
                total += v * w
    return total


def _line(p, points):
    return np.min([rs.segment(p, a, b) for a, b in zip(points, points[1:])], axis=0)


def _rimed(col, q, s):
    """A wing's skin with its crust on it: along the leading edge, thickest over the wrist, broken into plates and gone thin between them, and down the
    ridges of its fingers."""
    shoulder, elbow, wrist = (side_of(J[k], s) for k in ('shoulder', 'elbow', 'wrist'))
    lead = _line(q, [shoulder, elbow, wrist, side_of(J['fingers'][0][0], s), side_of(J['fingers'][0][1], s)])
    outward = tp.ramp(0.45, 1.3, np.abs(q[:, 0]))
    lumps = 0.5 * _noise(q, 0.17, 7.7) + 0.32 * _noise(q, 0.075, 1.3) + 0.18 * _noise(q, 0.035, 4.9)
    crust = 0.62 * (lumps + tp.ramp(0.26, 0.03, lead) * (0.25 + 0.75 * outward) + 0.3 * tp.ramp(0.34, 0.05, np.linalg.norm(q - wrist, axis=1)))
    ribs = np.min([_line(q, [wrist, side_of(a, s), side_of(b, s)]) for a, b in J['fingers']], axis=0)
    ridge = tp.ramp(0.05, 0.015, ribs) * tp.ramp(0.55, 0.8, lumps) * 0.7
    grain = np.clip(tp.luma(col) / MIDDLE, 0.4, 1.4)[:, None] * 0.5 + 0.5  # (the scales' own light and dark show through it)
    col = page.mixed(col, ICE * grain, 0.8 * tp.ramp(0.46, 0.66, crust))
    return page.mixed(col, RIME * grain, 0.95 * np.maximum(tp.ramp(0.62, 0.80, crust), ridge))


def paint(surf, kit, skin_name, mod, sk):
    body = made_by.made()
    m = surf.mask
    names = np.array(sk.names)
    bone = names[np.clip(surf.bone, 0, len(names) - 1)]
    page_, _ = page.worn(surf, lambda p, n: np.mean([body.colour(p + t) for t in TAPS], 0), MIDDLE, reach=0.5, share=0.5, knee=1.7, top=3.0)
    pos, bone, col = surf.pos[m], bone[m], page_[m]
    for s in SIDES:
        web = np.isin(bone, wing(s)[1:])
        if web.any():
            col[web] = _rimed(col[web], pos[web], s)
    glow = np.zeros(len(pos))
    head = np.isin(bone, ['head', 'jaw', 'lipL', 'lipR', 'earL', 'earR'])
    for s in SIDES:  # the eyes: dark under a heavy lid, a cold light caught in each
        c = np.array(mod.ANCHORS['eye' + s][1])
        d = np.linalg.norm((pos - c) * [0.7, 1.0, 1.0], axis=1)
        on = head & (pos[:, 0] * (1.0 if s == 'L' else -1.0) > 0.05)
        col = page.mixed(col, LID, np.where(on, 0.75 * tp.ramp(0.085, 0.05, d), 0.0))
        col = page.mixed(col, EYE, np.where(on, tp.ramp(0.05, 0.036, d), 0.0))
        spark = np.where(on, tp.ramp(0.022, 0.012, np.linalg.norm(pos - c - [0.0, 0.008, 0.012], axis=1)), 0.0)
        col = page.mixed(col, GLINT, spark)
        glow = np.maximum(glow, 0.35 * spark)
    page_[m] = col
    shine = np.zeros(m.shape)
    shine[m] = glow
    return np.clip(page_ * page.shade(surf), 0.0, 1.0), shine
