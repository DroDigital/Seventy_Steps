"""
The Whisperer in Akeley's Chair: its first body's page (the sheet: docs/creature_models/whisperer.md, Page and paint): the texture Tripo AI painted on
the body it made from the sheet's words (whisperer_body.py), worn as it was made (tripo_page.py; the author, 2026-12-24): the lined face with its
cropped, grizzled beard, the "vivid yellow scarf or hood", the worn gown, the foot-bandages, the buttoned leather of the great chair. The light
painted into it is evened, the highlights are held, and each stuff is brought to its own brightness, so that by moon and lantern the face, the hands
and the scarf stand out of a dark chair ("the white blur of a man's face and hands"). Put right by the tale's words: the face and the hands go most of
the way to a waxen grey ("pale and corpselike": Tripo's are a living man's); the gown goes part of the way to a dull old brown, for Tripo's is a
grey-green. The clamps are painted, a dark metal rim at the face's edge and a band at each cuff. The table and what stands on it (whisperer_table.py)
are made in code and painted by place: the table's wood near black, the cylinder a dull unknown metal (a cold grey with a faint violet cast) and its
sockets dark, the instruments dark lacquer, the lenses glassy, the tubes dark glass, the sounding-board dark cloth, the disc a dull metal, the cords
black. No light of its own anywhere (decided 9).
"""

from __future__ import annotations

from copy import copy

import numpy as np

import tripo_page as page
import whisperer_table as tb

FACE = 0.34  # the face's and the hands' middle brightness: a "white blur", and not a lamp
SCARF = 0.33  # its one colour
GOWN = 0.115
FEET = 0.26  # the bandages
CHAIR = 0.105  # its leather and its wood: dark, in a dark corner
WAX = np.array([0.66, 0.64, 0.60])  # the face's and hands' pale waxen grey
BROWN = np.array([0.36, 0.28, 0.20])  # the gown's dull old brown
WOOD = np.array([0.08, 0.06, 0.05])  # the table's, near black
METAL = np.array([0.32, 0.31, 0.36])  # "a metal": a cold grey, a faint violet cast
LACQUER = np.array([0.13, 0.11, 0.10])
GLASS = np.array([0.40, 0.45, 0.46])
TUBE = np.array([0.1, 0.1, 0.09])
CLOTH = np.array([0.18, 0.145, 0.11])
DISC = np.array([0.33, 0.315, 0.29])
CORD = np.array([0.05, 0.05, 0.05])
CLAMP = np.array([0.17, 0.17, 0.19])  # the clamps (invented, fitting 2): a thin dark metal rim at the face's edge, bands at the wrists
RIM, BAND = 0.008, 0.012  # their breadths (m)
OF_CHAIR = ('root', 'chairBack', 'chairWingL', 'chairWingR', 'chairArmL', 'chairArmR')
OF_HANDS = ('handL', 'handR', 'indexL', 'indexR', 'fingersL', 'fingersR', 'thumbL', 'thumbR')
OF_FEET = ('footL', 'footR')
OF_TABLE = ('table', 'lens', 'discTop')


def _hue_sat(rgb):
    mx, mn = rgb.max(-1), rgb.min(-1)
    d = np.maximum(mx - mn, 1e-6)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    hue = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    return hue, (mx - mn) / np.maximum(mx, 1e-6)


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
    bone = np.array(sk.names)[surf.bone]
    at = copy(surf)  # the page's texels where their colours are found: the loose copies of the face and the hands wear what they copy, where it is
    pos = at.pos = surf.pos.copy()
    for name, (src, *_) in mod.shed.SHED.items():
        own = m & (bone == name)
        pos[own] = mod.shed.home(name, pos[own])
        bone = np.where(own, src[0], bone)
    table = m & np.isin(bone, OF_TABLE)
    chair = m & np.isin(bone, OF_CHAIR)
    made = m & ~table
    body = mod.made_by.made(sk)
    raw = np.zeros(pos.shape)
    raw[made] = body.colour(pos[made])
    hue, sat = _hue_sat(raw)
    scarf = made & ~chair & (sat > 0.55) & (hue > 36) & (hue < 62)
    face = made & (bone == 'face')
    hands = made & np.isin(bone, OF_HANDS)
    feet = made & np.isin(bone, OF_FEET) & ~scarf
    gown = made & ~chair & ~scarf & ~face & ~hands & ~feet
    fine = kit.noise(60.0, seed=3, octaves=2)
    col = np.zeros(pos.shape)
    find = lambda p, n: body.colour(p)  # noqa: E731
    for part, middle, knee, top in ((chair, CHAIR, 1.6, 2.4), (gown, GOWN, 1.6, 2.4), (feet, FEET, 1.25, 1.6), (scarf, SCARF, 1.2, 1.5),
                                    (face & ~scarf, FACE, 1.1, 1.3), (hands & ~scarf, FACE, 1.1, 1.3)):
        if part.any():
            col += page.worn(at, find, middle, reach=0.15, share=0.4, knee=knee, top=top, where=part)[0]
    col = page.toward(col, WAX, 0.75 * ((face | hands) & ~scarf))
    col = page.toward(col, BROWN, 0.6 * gown)
    rim = _edge(pos, face, made & ~face & ~chair, RIM)  # (under the scarf)
    band = _edge(pos, hands, made & np.isin(bone, ('foreArmL', 'foreArmR')), BAND)  # (at the cuffs)
    col = np.where((rim | band)[..., None], CLAMP * (0.8 + 0.4 * fine)[..., None], col)
    col[table] = _table(pos[table], fine[table])
    return np.clip(col * page.shade(surf), 0.0, 1.0), np.zeros(m.shape)
