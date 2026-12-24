"""
The moon-beast's page (docs/creature_models/moon_beast.md): the textures Tripo AI painted on the body and on the feelers, worn as they were made
(tripo_page.py; the author, 2026-12-24): "great greyish-white slippery things", mottled and wet, and the feelers' fleshy pink with its suckers ("short
pink tentacles"). The light painted into them is evened and their highlights are held: by the moon and the lantern the hide glared like a lamp. Put
right by the sheet's words: the hide goes part of the way to one greyish white, a faint green under the skin where it folds; the feelers a "fleshy
pink" (Tripo's is a hot rose), "darker at the roots"; and what Tripo painted of eyes, their sockets and the belly's pinhole goes with the mounds the
body lost, for it is blind. The pole and the javelin wear the man of Leng's spear's own iron, the pole's shaft turned to dark wood; the flute, made in
code, is a yellowed ivory with carved rings. No glow.
"""

from __future__ import annotations

import numpy as np

import region_skin as rs
import tripo_page as page
import tripo_paint as tp
from tripo_colours import held, luma

HIDE = 0.42  # the hide's middle brightness: greyish-white (at half as much again the moon blew it out to a lamp)
FLESH = 0.36  # the feelers'
PALE = np.array([0.72, 0.69, 0.65])  # its greyish white, the least bit warm: a dead grey takes the moon's blue whole
PINK = np.array([0.86, 0.52, 0.52])  # their "fleshy pink": warm, for a cooler one turns to the anomalies' magenta in the game (shaders/post.ts)
IRON = 0.15  # the javelin's and the pole's head's
FOLD = np.array([0x8e, 0x9e, 0x84]) / 255  # the faint green under the skin, in the folds
EYE_RING = (0.23, 0.16)  # the painted socket about each smoothed eye mound: plain hide within the second, as painted past the first; metres
CREASE = (0.17, 0.12)  # and the creases painted at the belly's pinhole and its fold
ROOT = 0.4  # how much darker the feelers are at their roots
WOOD = np.array([0x3c, 0x2c, 0x22]) / 255
IVORY = np.array([0x8e, 0x82, 0x60]) / 255  # yellowed


def _forgotten(raw, p, made_by):
    """What Tripo painted on the eye mounds, their sockets and the belly's pinhole and fold, gone with them: plain hide there."""
    plain = np.median(raw, axis=0)
    for spots, (outer, inner) in ((made_by.EYES, EYE_RING), (made_by.DIMPLES, CREASE)):
        for spot in spots:
            gone = rs.smooth(outer, inner, np.linalg.norm(p - np.asarray(spot), axis=-1))
            raw = raw + (plain - raw) * gone[:, None]
    return raw


def _iron(q, name, grip, parts):
    """The pole or the javelin at its points: the man of Leng's spear's own iron, the pole's shaft dark wood."""
    spec = parts.POLE if name == 'pole' else parts.JAVELIN
    local = (q - np.asarray(grip)) / spec['length'] - [0.0, 0.0, 0.5 - spec['grip']]
    col = parts.spear_colour(local)
    col = held(col * (IRON / max(float(np.median(luma(col))), 1e-3)), 1.6 * IRON, 2.8 * IRON)
    shaft = (local[:, 2] + 0.5 <= 0.84) & (name == 'pole')  # (along it: the butt 0, the point 1)
    return page.toward(col, WOOD, 0.85 * shaft)


def paint(surf, kit, skin, mod, sk):
    import moon_beast_parts as parts
    body = mod.made_by.made()
    m, p = surf.mask, surf.pos
    bone = surf.bone
    feel = m & np.isin(bone, [sk.index(n) for n in mod.PARTS['feelers']])
    props = {name: m & (bone == sk.index(name)) for name in ('pole', 'javelin', 'flute')}
    hide = m & ~feel & ~props['pole'] & ~props['javelin'] & ~props['flute']
    col = page.worn(surf, lambda q, n: _forgotten(body.colour(q), q, mod.made_by), HIDE, reach=0.35, share=0.5, knee=1.12, top=1.4, where=hide)[0]
    col = page.toward(col, PALE, 0.6 * hide)
    col = page.toward(col, FOLD, 0.45 * np.clip((0.78 - surf.ao) / 0.3, 0.0, 1.0) * hide)
    if feel.any():
        col += page.worn(surf, lambda q, n: parts.source().colour(parts.own(q)), FLESH, reach=0.06, share=0.5, knee=1.35, top=1.9, where=feel)[0]
        up = parts.own(p[feel])[:, 1] / parts.FEEL_H
        col[feel] = page.toward(col[feel], PINK, 0.8) * (1.0 - ROOT * tp.ramp(0.35, 0.05, up)[:, None])
    for name in ('pole', 'javelin'):
        if props[name].any():
            col[props[name]] = _iron(p[props[name]], name, mod.GRIP, parts)
    on = props['flute']
    if on.any():
        along = (np.asarray(mod.FLUTE_AT)[0] - p[on][:, 0]) / parts.FLUTE['length']
        rings = (np.abs(((along * 9.0) % 1.0) - 0.5) < 0.08) & (along > 0.12) & (along < 0.92)
        col[on] = np.where(rings[:, None], IVORY * 0.62, IVORY)
    col *= page.shade(surf)
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
