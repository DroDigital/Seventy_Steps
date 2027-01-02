"""
The shantak's page (docs/creature_models/shantak.md, "Page and paint"): the texture Tripo AI painted on the body it made, found again on
the baked mesh, its scales' lights and darks kept and their colour made the sheet's: a dull slate-black with a grey-green sheen where a
scale turns to the light; the horse's face a darker, plainer grey; the teeth yellow, the mouth behind them dark; the eyes dark, a cold
light caught in each under a heavy lid; the webs a shade darker than the hide, worn thin between the fingers; and along each wing's
leading edge, over its wrist and down its fingers' ridges "the rime and nitre of the nether pits", a white crust, with Tripo's own white
flecks kept where the webs are torn. No glow but the eyes' caught light.

Since 2026-12-28 it wears the generator's own picture, and the rime and the light in the eyes are laid on that (mends/shantak.py,
shantak_wear.py). Of this page nothing is seen: it is only what build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np

import region_skin as rs
import shantak_body as made_by
import tripo_paint as tp
from shantak_rig import J, SIDES, side_of, wing

SLATE = np.array([0.150, 0.172, 0.168])  # the scales
SHEEN = np.array([0.30, 0.37, 0.32])  # their grey-green, where they turn to the light
FACE = np.array([0.128, 0.130, 0.134])  # the horse's face
WEB = np.array([0.122, 0.136, 0.138])
THIN = np.array([0.205, 0.210, 0.196])
TOOTH = np.array([0.80, 0.67, 0.33])
MAW = np.array([0.115, 0.050, 0.048])
RIME = np.array([0.78, 0.84, 0.86])
ICE = np.array([0.42, 0.50, 0.53])  # where the crust lies thin on the hide
HORN = np.array([0.20, 0.20, 0.185])
EYE = np.array([0.030, 0.028, 0.030])
LID = np.array([0.075, 0.078, 0.080])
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


def _mix(col, tone, share):
    return col + (tone - col) * np.clip(share, 0.0, 1.0)[..., None]


def paint(surf, kit, skin_name, mod, sk):
    body = made_by.made()
    m = surf.mask
    pos, nrm = surf.pos[m], surf.nrm[m]
    names = np.array(sk.names)
    bone = names[np.clip(surf.bone[m], 0, len(names) - 1)]
    raw = body.colour(pos)
    lum = tp.luma(raw)
    of = {s: np.isin(bone, wing(s)[1:]) for s in SIDES}
    winged = of['L'] | of['R']
    head = np.isin(bone, ['head', 'jaw', 'lipL', 'lipR', 'earL', 'earR'])
    mid = float(np.median(lum[~winged & ~head]))
    rel = np.clip(lum / max(mid, 1e-3), 0.0, 2.4)
    grain = _noise(pos, 0.09, 3.1)
    col = SLATE * (0.42 + 0.60 * rel)[:, None] * (0.92 + 0.16 * grain)[:, None]
    lit = np.clip(nrm[:, 1] * 0.75 + 0.35, 0.0, 1.0)
    col = _mix(col, SHEEN, 0.42 * tp.ramp(1.05, 1.9, rel) * lit + 0.10 * lit)
    face = tp.ramp(1.0, 1.32, pos[:, 2]) * (pos[:, 1] > 2.2)
    face = np.where(head, np.maximum(face, 0.75), np.where(bone == 'neck4', 0.6 * face, 0.0))
    fmid = float(np.median(lum[head])) if head.any() else mid
    fr = np.clip(lum / max(fmid, 1e-3), 0.0, 2.2)
    col = _mix(col, FACE * (0.40 + 0.66 * fr)[:, None], face)
    # the mouth: Tripo's teeth are the only yellow it painted; behind them all is dark
    yellow = raw[:, 0] - raw[:, 2]
    inmouth = head & (pos[:, 1] < 2.80) & (np.abs(pos[:, 0]) < 0.085) & (pos[:, 2] > 1.33)
    hollow = inmouth & (((bone != 'jaw') & (nrm[:, 1] < -0.25)) | ((bone == 'jaw') & (nrm[:, 1] * 0.6 + nrm[:, 2] * 0.8 > 0.3)))
    col = _mix(col, MAW * (0.6 + 0.5 * fr)[:, None], np.where(hollow, 0.85, 0.0))
    tooth = np.where(head & (pos[:, 2] > 1.3), tp.ramp(0.10, 0.22, yellow), 0.0)
    col = _mix(col, TOOTH * (0.55 + 0.42 * np.clip(lum / 0.45, 0.0, 1.3))[:, None], tooth)
    # the webs: darker, worn thin between the fingers
    for s in SIDES:
        web = of[s]
        if not web.any():
            continue
        q = pos[web]
        wrist, elbow = side_of(J['wrist'], s), side_of(J['elbow'], s)
        ribs = [[wrist, side_of(a, s), side_of(b, s)] for a, b in J['fingers']]
        rib = np.min([_line(q, r) for r in ribs] + [_line(q, [side_of(J['shoulder'], s), elbow, wrist])], axis=0)
        r = np.clip(lum[web] / max(float(np.median(lum[web])), 1e-3), 0.0, 2.0)
        tone = WEB * (0.45 + 0.6 * r)[:, None]
        tone = _mix(tone, THIN * (0.5 + 0.55 * r)[:, None], 0.55 * tp.ramp(0.12, 0.42, rib))
        edge = tp.ramp(0.30, 0.12, _line(q, [side_of(J['shoulder'], s), elbow, wrist]))  # (the arm keeps its scales)
        col[web] = _mix(tone, col[web], 0.8 * edge)
        # the crust: along the leading edge, thickest over the wrist, broken into plates and gone thin between them
        lead = _line(q, [side_of(J['shoulder'], s), elbow, wrist, side_of(J['fingers'][0][0], s), side_of(J['fingers'][0][1], s)])
        outward = tp.ramp(0.45, 1.3, np.abs(q[:, 0]))
        lumps = 0.5 * _noise(q, 0.17, 7.7) + 0.32 * _noise(q, 0.075, 1.3) + 0.18 * _noise(q, 0.035, 4.9)
        crust = tp.ramp(0.26, 0.03, lead) * (0.25 + 0.75 * outward) + 0.3 * tp.ramp(0.34, 0.05, np.linalg.norm(q - wrist, axis=1))
        share = tp.ramp(0.62, 0.80, crust * 0.62 + lumps * 0.62)
        thin = tp.ramp(0.46, 0.66, crust * 0.62 + lumps * 0.62)
        ridge = tp.ramp(0.05, 0.015, np.min([_line(q, r_) for r_ in ribs], axis=0)) * tp.ramp(0.55, 0.8, lumps) * 0.7
        fleck = tp.ramp(0.42, 0.7, lum[web])  # (Tripo's white, where the web is torn)
        white = np.maximum(np.maximum(share, ridge), fleck)
        shade = (0.66 + 0.34 * np.clip(r, 0.3, 1.3))[:, None]
        col[web] = _mix(col[web], ICE * shade, 0.8 * thin)
        col[web] = _mix(col[web], RIME * shade, 0.95 * white)
    # the feet's horn, at the toes' ends
    for s in SIDES:
        for (_, tip) in J['toes']:
            near = np.linalg.norm(pos - np.array(side_of(tip, s)), axis=1)
            col = _mix(col, HORN * (0.6 + 0.5 * rel)[:, None], np.where(np.char.startswith(bone.astype(str), 'toe'), tp.ramp(0.13, 0.07, near), 0.0))
    # the eyes: dark under a heavy lid, a cold light caught in each
    glow = np.zeros(len(pos))
    for s in SIDES:
        c = np.array(mod.ANCHORS['eye' + s][1])
        d = np.linalg.norm((pos - c) * [0.7, 1.0, 1.0], axis=1)
        on = head & (pos[:, 0] * (1.0 if s == 'L' else -1.0) > 0.05)
        col = _mix(col, LID, np.where(on, 0.75 * tp.ramp(0.085, 0.05, d), 0.0))
        col = _mix(col, EYE, np.where(on, tp.ramp(0.05, 0.036, d), 0.0))
        g = np.linalg.norm(pos - c - [0.0, 0.008, 0.012], axis=1)
        spark = np.where(on, tp.ramp(0.022, 0.012, g), 0.0)
        col = _mix(col, GLINT, spark)
        glow = np.maximum(glow, 0.35 * spark)
    col *= (0.76 + 0.29 * surf.ao[m])[:, None]
    rgb = np.zeros(surf.pos.shape)
    rgb[m] = np.clip(col, 0.0, 1.0)
    shine = np.zeros(m.shape)
    shine[m] = glow
    return rgb, shine
