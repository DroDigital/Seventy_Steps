"""
The moon-beast's page (docs/creature_models/moon_beast.md): the textures Tripo AI painted on the body and on the feelers it made, found
again on the baked mesh and carried where the tale and the sheet have them: "great greyish-white slippery things", wet grey-white, a
faint green under the skin in its folds; the feelers ("short pink tentacles") a fleshy pink, darker at their roots. The props are
painted here: the pole's shaft dark wood and its head iron (the man of Leng's spear read for its grain), the javelin iron, the flute
the ivory Tripo carved for the High Priest's. No glow.

Since 2026-12-28 it wears the generator's own pictures (moon_beast_wear.py, mends/moon_beast.py), and so do the pole and the javelin.
Of this page only the flute is seen; the rest is only what build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np

import region_skin as rs
import tripo
import tripo_paint as tp

HIDE = np.array([0xc4, 0xc2, 0xb6]) / 255  # the wet grey-white the hide is swung to
FOLD = np.array([0x8e, 0x9e, 0x84]) / 255  # the faint green under the skin, in the folds
EYE_RING = (0.23, 0.16)  # the painted socket about each smoothed eye mound: plain hide within the second, as painted past the first; metres
CREASE = (0.17, 0.12)  # and the creases painted at the belly's pinhole and its fold
PULL = 0.7  # how far each hue of the hide goes to the grey-white
LEVEL = 0.70  # how bright the hide is laid: at paper white the moon blew it out to a lamp (its middle 0.72, where the snow-white Beast in the Cave's is 0.47)
PINK = np.array([0xd0, 0x7c, 0x86]) / 255  # the feelers' fleshy pink
ROOT = np.array([0x7a, 0x3a, 0x46]) / 255  # darker at their roots
WOOD = np.array([0x3c, 0x2c, 0x22]) / 255
IRON = np.array([0x5a, 0x5c, 0x60]) / 255
IVORY = np.array([0xd8, 0xca, 0xa6]) / 255


def _forgotten(raw, p, hide, made_by):
    """What Tripo painted on the eye mounds, their sockets and the belly's pinhole and fold, gone with them: plain hide there."""
    plain = np.median(raw[hide], axis=0)
    for spots, (outer, inner) in ((made_by.EYES, EYE_RING), (made_by.DIMPLES, CREASE)):
        for spot in spots:
            far = np.linalg.norm(p - np.asarray(spot), axis=-1)
            gone = rs.smooth(outer, inner, far) * hide
            raw = raw + (plain - raw) * gone[..., None]
    return raw


def _carven(q, length):
    """The flute's ivory: Tripo's own of the flute it carved for the High Priest Not to Be Described, laid along this pipe and round it. The same tale has both:
    “a disgustingly carven flute of ivory”, and of these beasts “Certain of the toad-things produced disgustingly carven flutes of ivory”."""
    made = tripo.Body('high_priest_flute', 1.0)
    axis = (made.P.max(0) + made.P.min(0)) / 2
    half = float(np.ptp(made.P[:, 0])) / 2
    along = np.clip(-q[:, 0] / length, 0.0, 1.0)  # (from its mouth to its bell)
    about = q[:, 1:] / np.maximum(np.linalg.norm(q[:, 1:], axis=1, keepdims=True), 1e-9)
    wide = np.interp(along, (0.0, 0.88, 1.0), (0.30, 0.30, 0.50))[:, None]  # (its own half thickness, the body one high)
    at = np.concatenate([axis[0] + half * (1.0 - 2.0 * along)[:, None], axis[1:] + about * wide], 1)
    round_ = np.stack([np.zeros(len(q)), -about[:, 1], about[:, 0]], 1)
    near = [at + np.array([a, 0.0, 0.0]) + round_ * b for a in (-0.03, 0.03) for b in (-0.05, 0.05)]  # (a texel here is as wide as many of its own)
    ivory = np.mean([made.colour(k) for k in near], 0)
    return ivory + (IVORY * (tp.luma(ivory) / tp.luma(IVORY))[:, None] - ivory) * 0.8  # (his came as yellow as brass)


def paint(surf, kit, skin, mod, sk):
    import moon_beast_parts as parts
    body = mod.made_by.made()
    m, p = surf.mask, surf.pos
    bone = surf.bone
    feel = m & np.isin(bone, [sk.index(n) for n in mod.PARTS['feelers']])
    props = {name: m & (bone == sk.index(name)) for name in ('pole', 'javelin', 'flute')}
    hide = m & ~feel & ~props['pole'] & ~props['javelin'] & ~props['flute']
    col = np.zeros(p.shape)
    raw = np.zeros(p.shape)
    raw[hide] = body.colour(p[hide])
    raw = _forgotten(raw, p, hide, mod.made_by)
    lum = tp.luma(raw)
    tone = HIDE * (0.55 + 0.75 * np.clip(lum / max(float(np.median(lum[hide])), 1e-3), 0.0, 1.6) * 0.62)[..., None]
    col = raw + (tone - raw) * PULL
    fold = np.clip((0.78 - surf.ao) / 0.3, 0.0, 1.0)
    col = col + (FOLD * tp.luma(col)[..., None] / tp.luma(FOLD) - col) * (0.45 * fold)[..., None]
    col[hide] *= LEVEL
    if feel.any():
        q = p[feel]
        fc = parts.source().colour(parts.own(q))
        h = parts.own(q)[:, 1] / parts.FEEL_H
        flesh = PINK * (tp.luma(fc) / tp.luma(PINK))[:, None]
        flesh = fc + (flesh - fc) * 0.5
        flesh = flesh + (ROOT - flesh) * np.clip((0.35 - h) / 0.3, 0.0, 1.0)[:, None] * 0.7
        col[feel] = flesh
    for name in ('pole', 'javelin'):
        on = props[name]
        if not on.any():
            continue
        q = p[on] - np.asarray(mod.GRIP)
        spec = parts.POLE if name == 'pole' else parts.JAVELIN
        local = q / spec['length'] - [0.0, 0.0, 0.5 - spec['grip']]
        grain = tp.luma(parts.spear_colour(local))
        t = local[:, 2] + 0.5  # along it: the butt 0, the point 1
        head = (t > 0.84) | (name == 'javelin')
        shade = (0.75 + 0.6 * grain)[:, None]
        col[on] = np.where(head[:, None], IRON * shade, WOOD * shade)
    on = props['flute']
    if on.any():
        col[on] = _carven(p[on] - np.asarray(mod.FLUTE_AT), parts.FLUTE['length'])
    col *= (0.8 + 0.25 * surf.ao)[..., None]
    glow = np.zeros(m.shape)
    return np.clip(col, 0, 1) * m[..., None], glow * m
