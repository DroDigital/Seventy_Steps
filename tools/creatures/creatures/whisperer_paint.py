"""
The Whisperer in Akeley's Chair: its first body's page (the sheet: docs/creature_models/whisperer.md, Page and paint). The texture Tripo
AI painted on the body it made from the sheet's words, found again on the baked mesh (whisperer_body.py) and brought to the sheet's
colours: the face and hands paler and greyer, waxen ("pale and corpselike"), their creases and the beard kept; the scarf's vivid
yellow dulled a little toward ochre by dust, the one colour; the gown (Tripo's grey-green) turned a dull old brown, its folds' lights
kept so the crests read worn pale; the bandages a soiled off-white; the chair's leather dark and worn, its wood near black. The table
and what stands on it (whisperer_table.py), made by hand, are dressed by place in the matter of other creatures' originals
(wear_swatch.py, 2026-12-28): "that tall one with the two glass lenses in front" in the riveted iron and the lens of the Yithians' weapon,
"the box with the vacuum tubes and sounding-board" with the glass bulbs of Nyarlathotep's instrument and the belly of Erich Zann's viol,
"the one with the metal disc on top" with the face of Zkauba's clock, the cylinder in the metal of Hastur's clasp, gone a cold grey with a
faint violet cast, its sockets dark, the table in the boards of Zann's shutters, stained; the cords black. No light of its own anywhere (decided 9).

Since 2026-12-28 the man and his chair wear the generator's own picture (mends/whisperer.py), and of what is said of them here nothing is seen. Of
this page the table and what stands on it are worn (whisperer_wear.py); the rest is only what build.py lays on the undressed model, and wear.py
takes off again.
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import map_coordinates

import tripo_paint as tp
import wear_swatch as swatch
from wear_retouch import shown

import whisperer_table as tb

WAX = np.array([0.66, 0.64, 0.6])  # the face's and hands' pale waxen grey
BROWN = np.array([0.36, 0.28, 0.2])  # the gown's dull old brown
OCHRE = np.array([0.78, 0.62, 0.16])  # the scarf's yellow, dulled by dust
BANDAGE = np.array([0.7, 0.66, 0.56])  # soiled off-white
WOOD = np.array([0.08, 0.06, 0.05])  # near black
METAL = np.array([0.50, 0.49, 0.55])  # "a metal": a cold grey, a faint violet cast
IRON = np.array([0.23, 0.235, 0.245])
DARK_WOOD = np.array([0.22, 0.165, 0.125])
VARNISH = np.array([0.33, 0.215, 0.135])
STAINED = np.array([0.205, 0.140, 0.100])  # the table's boards, near the chair's wood
CORD = np.array([0.05, 0.05, 0.05])
# what the table and its pieces are dressed in (wear_swatch.py): a body, from which side, what of it
PLATE = ('yithian_weapon', 90, (0.20, 0.46, 0.18, 0.84), 90)
PLATE_RIM = (0.449, 0.203, 0.827)  # in it: where the plate ends, at its right, its foot and its top
LENS = ('yithian_weapon', 0, (-0.22, 0.22, 0.22, 0.66), 90)
BULB = ('nyarlathotep_instr', 0, (-0.09, 0.09, 0.66, 0.96), 90)
BELLY = ('zann_viol', 0, (-0.17, 0.17, 0.02, 0.60), 90)
DIAL = ('zkauba_clock', 0, (-0.09, 0.09, 0.75, 0.93), 90)
BRIGHT = ('hastur_clasp', 90, (-0.10, 0.09, 0.12, 0.88), 90)
BOARDS = ('zann_boards', 0, (-0.25, 0.25, 0.10, 0.90), 90)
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


def _fine(surf):
    """How many texels of the page there are to a metre where it is painted: a dressed creature's painter has only its patches' texels, finer than those of its
    body."""
    here = surf.mask[:, :-1] & surf.mask[:, 1:] & (surf.tri[:, :-1] == surf.tri[:, 1:])
    step = np.linalg.norm(surf.pos[:, 1:][here] - surf.pos[:, :-1][here], axis=-1)
    return 1.0 / max(float(np.median(step)), 1e-5)


def _seen(surf, kind, size, x, y):
    """A piece of an original as it is seen straight on (wear_swatch.py), `size` metres to the height of its body: display colours at the places `x`, `y`
    of it, in shares of that height."""
    tall = int(np.ceil(min(swatch.TALL, 1.2 * _fine(surf) * size) / 50.0)) * 50
    what, box = swatch.matter(*kind, tall=tall), kind[2]
    at = np.stack([(box[3] - y) * tall - 0.5, (x - box[0]) * tall - 0.5])
    return shown(np.stack([map_coordinates(what.ok[..., c], at, order=1, mode='nearest') for c in range(3)], -1)) / 255.0


def _faced(surf):
    """Which way the triangle faces that each texel lies on: a case's corners are sharp, whatever its corners' own normals say."""
    a, b, c = np.moveaxis(surf.lod['pos'][surf.lod['tris']], 1, 0)
    n = np.cross(b - a, c - a)
    return (n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12))[surf.tri]


def _box(surf, nrm, on, middle, half, kind, edges, size):
    """The sides of a box dressed in one plate: every side has the plate's own rim along its rims, right and left, top and bottom, whatever the side's shape."""
    p, n = surf.pos[on] - middle, np.abs(nrm[on])
    left, foot, top = edges
    way = n.argmax(1)
    across = np.where(way == 0, half[2] - np.abs(p[:, 2]), half[0] - np.abs(p[:, 0]))
    up, tall = np.where(way == 1, p[:, 2], p[:, 1]), np.where(way == 1, half[2], half[1])
    x = left - across / size
    y = np.where(up < 0, foot + (up + tall) / size, top - (tall - up) / size)
    return _seen(surf, kind, size, x, y)


def _pole(surf, on, middle, kind, x, y, size, turns):
    """What is round, dressed in a piece that is laid round it `turns` times, there and back again: `x` and `y` are what of it goes round and what goes up."""
    p = surf.pos[on] - middle
    back = np.abs((np.arctan2(p[:, 0], p[:, 2]) / (2.0 * np.pi) * turns) % 1.0 * 2.0 - 1.0)
    return _seen(surf, kind, size, x[0] + (x[1] - x[0]) * back, np.clip(y[0] + p[:, 1] / size, *y))


def _toned(col, colour, contrast=1.0, hues=1.0):
    return swatch.toned(col, np.ones(len(col), bool), colour, contrast, hues)


def _table(surf, table):
    """The table and what stands on it, each piece by its place in the matter of what is most like it among the originals (wear_swatch.py): the table of old
    boards stained as dark as the chair's wood; the instruments' cases of the Yithians' riveted iron and of black carved wood; the lenses a real lens in its
    ring; the vacuum tubes glass bulbs with their wires; the sounding-board a viol's belly; the disc a clock's face, the cylinder a bright metal drawn
    round."""
    pos, nrm = surf.pos, _faced(surf)
    x, y, z = pos[..., 0], pos[..., 1], pos[..., 2]
    col = np.zeros(pos.shape)
    left = table.copy()  # what is not dressed yet

    def on(where):
        now = left & where
        left[now] = False
        return now

    def within(at, half, more=1.5e-3):
        return (np.abs(pos - np.asarray(at)) <= np.asarray(half) + more).all(-1)

    cords = np.zeros(x.shape, bool)
    for line in tb.cords():
        for a, b in zip(line[:-1], line[1:]):
            cords[table] |= _segment_d(pos[table], a, b) < tb.CORD_R + 1.5e-3
    # the lens machine: iron, and two lenses in their rings
    front = tb.LENS_AT[2] + tb.LENS_BOX[2]
    for lx, ly in tb.LENSES:
        cx, cy = x - tb.LENS_AT[0] - lx, y - tb.LENS_AT[1] - ly
        lens = on((z > front + 1e-3) & (np.hypot(cx, cy) < 0.034))
        if lens.any():
            ring = 0.0302 / 0.136
            glass = _seen(surf, LENS, ring, 0.0126 + cx[lens] / ring, 0.4347 + cy[lens] / ring)
            r = np.hypot(cx, cy)[lens]
            inner = np.clip((0.023 - r) / 0.003, 0.0, 1.0)[:, None]  # (the glass itself, lighter: two eyes that catch what light there is)
            glass = glass * (1.0 + 1.1 * inner) + np.array([0.05, 0.08, 0.09]) * inner
            side = np.abs(nrm[lens][:, 2]) < 0.5
            glass[side] = np.array([0.30, 0.23, 0.13]) * (0.55 + 0.9 * np.clip((z[lens][side] - front) / 0.035, 0.0, 1.0))[:, None]
            col[lens] = glass
    box = on(within(tb.LENS_AT + [0.0, tb.LENS_BOX[1], 0.0], tb.LENS_BOX))
    if box.any():
        col[box] = _toned(_box(surf, nrm, box, tb.LENS_AT + [0.0, tb.LENS_BOX[1], 0.0], tb.LENS_BOX, PLATE, PLATE_RIM, 0.48), IRON, 1.25)
    # the speech machine: its sounding-board, its three tubes, its case
    board_at = tb.SPEECH_AT + [0.0, tb.SPEECH_BOX[1] + 0.005, tb.SPEECH_BOX[2] + tb.BOARD[2]]
    board = on(within(board_at, tb.BOARD) & (z > tb.SPEECH_AT[2] + tb.SPEECH_BOX[2] + 1e-3))
    if board.any():
        off = pos[board] - board_at
        side, up = 0.024 + np.abs(off[:, 0]) / 0.60, 0.328 + off[:, 1] / 0.60
        up = np.where((side < 0.044) & (np.abs(up - 0.317) < 0.020), up + 0.045, up)  # (the wood above the viol's bridge, for the bridge)
        col[board] = _toned(_seen(surf, BELLY, 0.60, side, up), VARNISH, 1.15, 0.6)
        rim = np.maximum(np.abs(off[:, 0]) / tb.BOARD[0], np.abs(off[:, 1]) / tb.BOARD[1])
        col[board] = col[board] * (1.0 - 0.55 * np.clip((rim - 0.90) / 0.05, 0.0, 1.0))[:, None]
    foot = tb.SPEECH_AT[1] + 2 * tb.SPEECH_BOX[1]
    for k in range(3):
        at = tb.SPEECH_AT + [-0.045 + 0.045 * k, 2 * tb.SPEECH_BOX[1], -0.02]
        tube = on((np.hypot(x - at[0], z - at[2]) < 0.0145) & (y > foot + 1e-3) & (y < foot + 0.0515))
        if tube.any():
            p, n = pos[tube] - at, nrm[tube]
            off = np.where(np.abs(n[:, 2]) >= np.abs(n[:, 0]), p[:, 0] * np.sign(n[:, 2]), -p[:, 2] * np.sign(n[:, 0]))
            glass = _seen(surf, BULB, 0.42, off / 0.42, 0.797 + p[:, 1] / 0.42)
            base = np.clip((0.013 - p[:, 1]) / 0.002, 0.0, 1.0)[:, None]
            col[tube] = _toned(glass, (0.42, 0.47, 0.44), 1.2) * (1.0 - base) + np.array([0.13, 0.10, 0.07]) * base
    case = on(within(tb.SPEECH_AT + [0.0, tb.SPEECH_BOX[1], 0.0], tb.SPEECH_BOX) & ~cords)
    if case.any():
        col[case] = _toned(_box(surf, nrm, case, tb.SPEECH_AT + [0.0, tb.SPEECH_BOX[1], 0.0], tb.SPEECH_BOX, PLATE, PLATE_RIM, 0.34), DARK_WOOD, 1.2)
    # the disc machine
    high = tb.DISC_AT[1] + 2 * tb.DISC_BOX[1]
    disc = on((y > high + 1e-3) & (y < high + 0.03) & (np.hypot(x - tb.DISC_AT[0], z - tb.DISC_AT[2]) < tb.DISC_R + 2e-3))
    if disc.any():
        size = tb.DISC_R / 0.0686
        col[disc] = _seen(surf, DIAL, size, -0.0005 + (x[disc] - tb.DISC_AT[0]) / size, 0.8366 - (z[disc] - tb.DISC_AT[2]) / size)
        side = np.abs(nrm[disc][:, 1]) < 0.5
        col[disc] = np.where(side[:, None], np.array([0.40, 0.38, 0.33]), col[disc] * 1.1)
    stand = on(within(tb.DISC_AT + [0.0, tb.DISC_BOX[1], 0.0], tb.DISC_BOX) & ~cords)
    if stand.any():
        col[stand] = _toned(_box(surf, nrm, stand, tb.DISC_AT + [0.0, tb.DISC_BOX[1], 0.0], tb.DISC_BOX, PLATE, PLATE_RIM, 0.27), IRON, 1.25)
    # the cylinder: its sockets dark in a worn rim, its lid darker, the rest bright all round
    foot, r, h = tb.CYL
    from_socket = np.min([np.linalg.norm(pos - s, axis=-1) for s in tb.sockets()], axis=0)
    can = on((np.hypot(x - foot[0], z - foot[2]) < r * 1.1 + 2e-3) & (y > foot[1] - 1e-3) & (y < foot[1] + h + 0.021) & ~cords)
    if can.any():
        metal = _pole(surf, can, foot, BRIGHT, (-0.085, 0.085), (0.13, 0.87), 0.42, 2.0)
        flat = nrm[can][:, 1] > 0.5
        metal[flat] = _seen(surf, BRIGHT, 0.42, (x[can][flat] - foot[0]) / 0.75, 0.5 + (z[can][flat] - foot[2]) / 0.42)
        metal = _toned(metal, METAL, 1.35, 0.25)
        lid = np.clip(1.0 - np.abs(y[can] - foot[1] - h) / 0.0025, 0.0, 1.0)
        metal = metal * (1.0 - 0.6 * lid)[:, None]
        near = from_socket[can]
        metal = metal * (1.0 - 0.55 * np.clip((0.017 - near) / 0.003, 0.0, 1.0))[:, None]
        col[can] = np.where((near < 0.010)[:, None], WOOD * 0.6, metal)
    col[on(cords)] = CORD
    if left.any():  # the table itself: boards across its top, along its rims and down its legs
        q, n = pos[left] - tb.AT, nrm[left]
        flat, rim = np.abs(n[:, 1]) > 0.5, q[:, 1] > tb.TOP - 1e-3
        along = np.where(np.abs(n[:, 0]) > 0.5, q[:, 2], q[:, 0])
        across = np.where(flat, q[:, 0] / 0.95, np.where(rim, 0.105 + (q[:, 1] - tb.TOP) / 0.95, 0.4 * ((1.9 * q[:, 0] + 1.3 * q[:, 2] + along) % 1.0) - 0.2))
        up = np.where(flat, 0.45 + q[:, 2] / 0.95, np.where(rim, 0.45 + along / 0.95, 0.20 + 0.75 * q[:, 1]))
        col[left] = _toned(_seen(surf, BOARDS, 0.95, across, up), STAINED, 1.1, 0.6)
    return col * (0.35 + 0.65 * surf.ao)[..., None]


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
    if table.any():
        col[table] = _table(surf, table)[table]
    if (thing | wings).any():  # dull pink and mauve plates mottled with fungoid ridges (the Mi-Go's tale-words); Tripo's darks kept
        mottle = kit.noise(14.0, seed=11, octaves=3)
        own = thing | wings
        pink = _to(col[own], PINK, 0.25) * 0.85
        col[own] = pink + (_to(col[own], MAUVE, 0.0) * 0.85 - pink) * tp.ramp(0.4, 0.7, mottle[own])[:, None]
        col[wings] = _to(col[wings], MEMBRANE, 0.2)
    return np.clip(col, 0.0, 1.0), np.zeros(m.shape)
