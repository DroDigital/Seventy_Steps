"""
The Whisperer in Akeley's Chair: its first body's page (the sheet: docs/creature_models/whisperer.md, Page and paint). The texture Tripo
AI painted on the body it made from the sheet's words, found again on the baked mesh (whisperer_body.py) and brought to the sheet's
colours: the face and hands paler and greyer, waxen ("pale and corpselike"), their creases and the beard kept; the scarf's vivid
yellow dulled a little toward ochre by dust, the one colour; the gown (Tripo's grey-green) turned a dull old brown, its folds' lights
kept so the crests read worn pale; the bandages a soiled off-white; the chair's leather dark and worn, its wood near black. The table
and what stands on it (whisperer_table.py) painted by place: the table's wood near black, the cylinder a dull unknown metal (a cold grey
with a faint violet cast) and its sockets dark, the instruments dark lacquer, the lenses glassy, the tubes dark glass, the
sounding-board dark cloth, the disc a dull metal, the cords black. No light of its own anywhere (decided 9).
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

import whisperer_table as tb

WAX = np.array([0.66, 0.64, 0.6])  # the face's and hands' pale waxen grey
BROWN = np.array([0.36, 0.28, 0.2])  # the gown's dull old brown
OCHRE = np.array([0.78, 0.62, 0.16])  # the scarf's yellow, dulled by dust
BANDAGE = np.array([0.7, 0.66, 0.56])  # soiled off-white
WOOD = np.array([0.08, 0.06, 0.05])  # near black
METAL = np.array([0.4, 0.39, 0.45])  # "a metal": a cold grey, a faint violet cast
LACQUER = np.array([0.14, 0.12, 0.11])
GLASS = np.array([0.5, 0.56, 0.58])
TUBE = np.array([0.1, 0.1, 0.09])
CLOTH = np.array([0.2, 0.16, 0.12])
DISC = np.array([0.42, 0.4, 0.37])
CORD = np.array([0.05, 0.05, 0.05])
PINK = np.array([0.56, 0.4, 0.42])  # the second body's thing: a dull pink
MAUVE = np.array([0.44, 0.34, 0.46])  # mottled with mauve
MEMBRANE = np.array([0.36, 0.27, 0.32])  # its wings' skin, darker
CLAMP = np.array([0.17, 0.17, 0.19])  # the clamps (invented, fitting 2): a thin dark metal rim at the face's edge, bands at the wrists
RIM, BAND = 0.008, 0.012  # their breadths (m)
CHAIR = ('root', 'chairBack', 'chairWingL', 'chairWingR', 'chairArmL', 'chairArmR')
PALE = ('face', 'handL', 'handR', 'indexL', 'indexR', 'fingersL', 'fingersR', 'thumbL', 'thumbR')
FEET = ('footL', 'footR')
TABLE = ('table', 'lens', 'discTop')


def _hue_sat(rgb):
    mx, mn = rgb.max(-1), rgb.min(-1)
    d = np.maximum(mx - mn, 1e-6)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    hue = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    return hue, (mx - mn) / np.maximum(mx, 1e-6)


def _to(col, target, keep):
    """`col` brought to `target`'s colour at its own lightness (its darks and lights kept), `keep` of its own colour left."""
    lum = tp.luma(col)[..., None]
    return target * lum / tp.luma(target) * (1 - keep) + col * keep


def _segment_d(p, a, b):
    ab = b - a
    t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
    return np.linalg.norm(p - (a + t[..., None] * ab), axis=-1)


def _table(pos, fine):
    """The table's and its pieces' colours by place."""
    x, y, z = pos[..., 0], pos[..., 1], pos[..., 2]
    col = np.broadcast_to(LACQUER, pos.shape).copy()
    top = (y <= tb.ON + 1e-3) & (np.abs(x - tb.AT[0]) <= tb.HALF + 1e-3) & (np.abs(z - tb.AT[2]) <= tb.HALF + 1e-3)
    col[top] = WOOD
    foot, r, h = tb.CYL
    cyl = (np.hypot(x - foot[0], z - foot[2]) < r * 1.1 + 2e-3) & (y > foot[1] - 1e-3) & (y < foot[1] + h + 0.021)
    col[cyl] = METAL
    for s in tb.sockets():
        col[np.linalg.norm(pos - s, axis=-1) < 0.016] = WOOD
    front = tb.LENS_AT[2] + tb.LENS_BOX[2] + 1e-3
    for lx, ly in tb.LENSES:
        lens = (z > front) & (np.hypot(x - tb.LENS_AT[0] - lx, y - tb.LENS_AT[1] - ly) < 0.032)
        col[lens] = GLASS
    tubes = (y > tb.SPEECH_AT[1] + 2 * tb.SPEECH_BOX[1] + 1e-3) & (np.abs(x - tb.SPEECH_AT[0]) < tb.SPEECH_BOX[0])
    tubes &= np.abs(z - tb.SPEECH_AT[2] + 0.02) < 0.02
    col[tubes] = TUBE
    board = (z > tb.SPEECH_AT[2] + tb.SPEECH_BOX[2] + 1e-3) & (np.abs(x - tb.SPEECH_AT[0]) <= tb.BOARD[0] + 1e-3)
    board &= np.abs(y - tb.SPEECH_AT[1] - tb.SPEECH_BOX[1]) < tb.BOARD[1] + 0.01
    col[board] = CLOTH
    disc = (y > tb.DISC_AT[1] + 2 * tb.DISC_BOX[1] + 1e-3) & (np.hypot(x - tb.DISC_AT[0], z - tb.DISC_AT[2]) < tb.DISC_R + 2e-3)
    col[disc] = DISC
    cords = np.zeros(pos.shape[:-1], bool)
    for line in tb.cords():
        for a, b in zip(line[:-1], line[1:]):
            cords |= _segment_d(pos, a, b) < tb.CORD_R + 3e-3
    col[cords] = CORD
    return col * (0.88 + 0.24 * fine)[..., None]


def _edge(pos, inner, outer, width):
    """The texels of `inner` within `width` of `outer`'s: a rim along where the two meet."""
    from scipy.spatial import cKDTree
    out = np.zeros(inner.shape, bool)
    if inner.any() and outer.any():
        out[inner] = cKDTree(pos[outer]).query(pos[inner])[0] < width
    return out


def paint(surf, kit, skin_name, mod, sk):
    m = surf.mask
    pos = surf.pos
    bone = np.array(sk.names)[surf.bone]
    copies = getattr(mod, 'shed', None)
    if copies:  # the loose copies of the face and the hands are painted as what they copy, where it is (whisperer_shed.py)
        pos = pos.copy()
        for name, (src, _, _, _) in copies.SHED.items():
            own = m & (bone == name)
            pos[own] = copies.home(name, pos[own])
            bone = np.where(own, src[0], bone)
    table = m & np.isin(bone, TABLE)
    chair = m & np.isin(bone, CHAIR)
    thing = m & np.isin(bone, getattr(mod, 'THING', ()))  # (the second body's: whisperer_eldritch.py)
    wings = m & np.isin(bone, ('wingL', 'wingR'))
    made = m & ~table
    body = mod.made_by.made(sk)
    col = np.zeros(pos.shape)
    col[made] = body.colour(pos[made])
    fine = kit.noise(60.0, seed=3, octaves=2)
    hue, sat = _hue_sat(col)
    scarf = made & ~chair & (sat > 0.55) & (hue > 36) & (hue < 62)
    pale = made & np.isin(bone, PALE) & ~scarf
    feet = made & np.isin(bone, FEET) & ~scarf
    gown = made & ~chair & ~scarf & ~pale & ~feet & ~thing & ~wings & ~np.isin(bone, ('head', 'neck'))
    gown |= made & np.isin(bone, ('head', 'neck')) & ~scarf & (sat < 0.3) & (pos[..., 2] < 0.02)  # (the gown's collar under the hood)
    lum = tp.luma(col)[..., None]
    grey = lum + (col - lum) * 0.45
    for part in (pale & (bone == 'face'), pale & (bone != 'face')):  # the face, then the hands: each brought to the wax's pale, every
        if part.any():  # texel kept as light against its part's middle as Tripo made it (the creases, the beard, the moustache darker)
            rel = tp.luma(col[part]) / max(float(np.median(tp.luma(col[part]))), 1e-3)
            col[part] = WAX * np.clip(rel, 0.35, 1.3)[:, None] * 0.74 + grey[part] * 0.18
    col[scarf] = col[scarf] * 0.75 + OCHRE * tp.luma(col[scarf])[:, None] / tp.luma(OCHRE) * 0.25
    col[gown] = _to(col[gown], BROWN, 0.2) * 0.95
    col[feet] = _to(col[feet], BANDAGE, 0.35)
    leather = chair & (tp.luma(col) > 0.12)
    col[leather] = (lum[leather] + (col[leather] - lum[leather]) * 0.7) * 0.62  # dark and worn
    wood = chair & ~leather
    col[wood] = col[wood] * 0.4 + WOOD * 0.6
    face = made & (bone == 'face')
    rim = _edge(pos, face, made & ~face & ~chair, RIM)  # (under the scarf in the first body, against the thing in the second)
    hands = made & np.isin(bone, [n for n in PALE if n != 'face'])
    band = _edge(pos, hands, made & np.isin(bone, ('foreArmL', 'foreArmR')), BAND)  # (at the cuffs)
    lit = (0.8 + 0.4 * fine)[..., None]
    col = np.where((rim | band)[..., None], CLAMP * lit, col)
    col[table] = _table(pos[table], fine[table])
    if (thing | wings).any():  # dull pink and mauve plates mottled with fungoid ridges (the Mi-Go's tale-words); Tripo's darks kept
        mottle = kit.noise(14.0, seed=11, octaves=3)
        own = thing | wings
        pink = _to(col[own], PINK, 0.25) * 0.85
        col[own] = pink + (_to(col[own], MAUVE, 0.0) * 0.85 - pink) * tp.ramp(0.4, 0.7, mottle[own])[:, None]
        col[wings] = _to(col[wings], MEMBRANE, 0.2)
    return np.clip(col, 0.0, 1.0), np.zeros(m.shape)
