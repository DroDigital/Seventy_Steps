"""
The gnorri's page (docs/creature_models/gnorri.md): the textures Tripo AI painted on the three pieces it made, the body, the beard and the fin, worn as they
were made (tripo_page.py; the author, 2026-12-24) and brought to one look (tripo_match.py): the deep sea teal of the hide going olive over the back, the
barnacled shoulders, the veined sail, the pale skull-like plate over the face; the fans' dark rays and their paler web, balanced to the hide they stand on;
the wet kelp of the beard with its yellow-green ends. The light painted in is evened, front to back and side to side, and the plate, the hide and the beard
are each held at a brightness of their own. Put right for the game's light: the teal goes part of the way to a green, for the moon lays its own blue over it
and it went electric (seen 2026-12-22). Painted still: the slit cut for its mouth, dark flesh within; the plate's holes gone dark toward their depth and the
small wet eyes deep in the two great ones; and the block of stone it throws, code's own, in the shot's colours (data/foeBlows.ts), the spiral cut on its face
pale. No glow but the wet of the eye.

A texel here is near two centimetres, wider than the paint's own specks, so each reads the mean of the few places about it.
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import gnorri_block as block
import gnorri_body as made_by
import gnorri_parts as parts
import region_skin as rs
import tripo_match as match
import tripo_page as page
import tripo_paint as tp

hexed = lambda v: np.array([v >> 16 & 255, v >> 8 & 255, v & 255]) / 255  # noqa: E731
HIDE, FAN, LOCKS, PLATE = 0.20, 0.21, 0.09, 0.34  # each stuff's middle brightness
SEA = hexed(0x4C7A5E)  # a sea green
GREENED = 0.45  # how far the teal goes to it
MAW, GULLET = hexed(0x5E2A2C), hexed(0x130A0C)
EYE, WET = hexed(0x0A0C0F), hexed(0xA9C4BA)
SLAB, CUT, WEED = hexed(0x718A62) * 0.8, hexed(0xD3D8B0) * 0.8, hexed(0x2C5146) * 0.8  # the block: its stone, the spiral, the weed at its foot
EYES = (((0.103, 1.062, 0.272), 0.027), ((-0.136, 1.064, 0.266), 0.027))  # on the body as made: each eye's middle, deep in its socket, and its size
# the plate's lesser holes
PITS = (((0.046, 0.902, 0.450), 0.034), ((-0.050, 0.902, 0.455), 0.034), ((0.094, 0.935, 0.385), 0.030), ((-0.096, 0.932, 0.380), 0.030))
SPECK = 0.0075  # how far about each place its colour is read, metres


def _unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def _read(body, P, N):
    """The body's own colour at each place: the mean of nine about it on the skin."""
    across = _unit(np.cross(N, np.where(np.abs(N[:, 1:2]) < 0.8, [[0.0, 1.0, 0.0]], [[1.0, 0.0, 0.0]])))
    up = np.cross(N, across)
    out = body.colour(P)
    for k in range(8):
        a = np.pi * k / 4
        out = out + body.colour(P + SPECK * (1.0 if k % 2 else 0.6) * (np.cos(a) * across + np.sin(a) * up))
    return out / 9.0


def _from(cloud, p):
    """Each place's colour from the nearest few of a coloured cloud, and how far the nearest is."""
    at, colours = cloud
    d, i = cKDTree(at).query(p, k=6)
    w = 1.0 / np.maximum(d, 2e-3)
    return (colours[i] * w[..., None]).sum(1) / w.sum(1, keepdims=True), d[:, 0]


def _fans(P):
    """The fans' own colours, each arm's from the fin where it stands on it."""
    own = np.zeros(P.shape)
    for s, on in (('L', P[:, 0] > 0), ('R', P[:, 0] <= 0)):
        if on.any():
            own[on] = _from(parts.cloud('gnorri_fin', lambda v, s=s: parts.fin_at(v, s)), P[on])[0]
    return own


def _bony(raw, q, names):
    """How much of each place is the pale plate over its face, 0..1."""
    lum = tp.luma(raw)
    warm = (raw[:, 0] - raw[:, 2]) / (lum + 0.05)
    head = np.isin(names, ['head', 'jaw', 'neck', 'crest1']) * rs.smooth(0.10, 0.19, q[:, 2])
    return np.clip(head * rs.smooth(-0.10, 0.10, warm) * rs.smooth(0.14, 0.28, lum), 0.0, 1.0)


def _holes(col, glow, q, m):
    """The plate's holes gone dark toward their depth, and the eyes in the two great ones."""
    for at, size in PITS:
        far = np.linalg.norm(q - at, axis=-1)
        on = m & (far < size)
        col[on] = col[on] * (0.30 + 0.55 * (far[on] / size) ** 2)[:, None]
    for at, size in EYES:
        d = q - at
        far = np.linalg.norm(d, axis=-1)
        rim = m & (far < size * 2.3)
        col[rim] = col[rim] * (0.28 + 0.72 * np.clip((far[rim] - size) / (1.3 * size), 0, 1))[:, None]
        on = m & (far < size)
        col[on] = EYE
        wet = m & (np.linalg.norm(d - np.array([0.0, 0.40, 0.30]) * size, axis=-1) < 0.50 * size)
        col[wet] = WET
        glow[wet] = 0.30
    return col, glow


def _maw(q, N, ao):
    """Which places are the inside of the slit cut for its mouth, and how deep in it each lies, 0..1."""
    across, ahead = np.abs(q[:, 0]), q[:, 2]
    into = np.abs(q[:, 1] - made_by.lip(ahead)) - np.interp(ahead, made_by.GAPE[:, 0], made_by.GAPE[:, 1])
    facing = N[:, 1] * np.sign(made_by.lip(ahead) - q[:, 1])  # (its roof looks down and its floor up)
    within = (across < made_by.MOUTH_SIDE + 0.006) & (ahead > made_by.MOUTH_BACK - 0.012)
    under = (N[:, 1] > 0.1) & (across < made_by.FLOOR_SIDE) & (np.abs(q[:, 1] - made_by.floor(ahead)) < 0.022) & (ahead > 0.27) & (ahead < 0.44)
    return ((into < 0.012) & within & ((facing > 0.35) | (ao < 0.45))) | under, rs.smooth(0.44, 0.33, ahead)  # (`under`: the skin between the jaw's two sides)


def _slab(local):
    """The block: rough stone, weed at its foot, the spiral pale."""
    x, y, z = local.T
    rough = 0.86 + 0.14 * np.sin(23.0 * x + 3.0 * np.sin(17.0 * z)) * np.sin(19.0 * y + 2.0 * np.sin(13.0 * x))
    rock = SLAB * rough[:, None]
    weed = rs.smooth(-0.02, -0.20, y + 0.05 * np.sin(14.0 * x + 9.0 * z))
    rock = rock + (WEED - rock) * (0.75 * weed)[:, None]
    rock[block.carved(local)] = CUT
    return rock


def paint(surf, kit, skin, mod, sk):
    m, p = surf.mask, surf.pos
    names = np.array(sk.names)[surf.bone]
    glow = np.zeros(m.shape)
    stone = m & (names == 'stone')
    own = m & ~stone
    fan = own & np.char.startswith(names, 'fin')
    body = made_by.made()
    P, N = p[own], _unit(surf.nrm[own])
    q = made_by.raw(P)
    beard, far = _from(parts.cloud('gnorri_beard', parts.beard_at), P)
    on_jaw = np.isin(names[own], ['jaw', 'head']) & (far < 0.007) & (far < cKDTree(made_by.shaped()[0]).query(P)[0])
    kelp = np.zeros(m.shape, bool)
    kelp[own] = ~fan[own] & (np.char.startswith(names[own], 'beard') | on_jaw)
    hide = own & ~fan & ~kelp

    skin_of = _read(body, P, N)
    raw = np.zeros(p.shape)
    raw[own] = skin_of
    bone = np.zeros(m.shape)
    bone[own] = _bony(skin_of, q, names[own]) * hide[own]
    want = match.cast(raw[hide & (bone < 0.1)])
    fins = _fans(p[fan])
    raw[fan] = match.matched(fins, match.cast(fins), want, 0.8)
    raw[kelp] = beard[kelp[own]]

    def worn(where, middle, **how):
        return page.worn(surf, lambda at, n: raw[where], middle, where=where, **how)[0]
    col = worn(hide, HIDE, share=0.55, knee=1.45, top=2.0) + worn(fan, FAN, share=0.3, knee=1.45, top=1.9)
    col = page.toward(col, SEA, GREENED * (1.0 - tp.ramp(0.0, 0.05, raw[..., 0] - raw[..., 2])))
    col = col + worn(kelp, LOCKS, share=0.3, knee=1.7, top=3.0)
    col = page.mixed(col, worn(bone > 0.05, PLATE, reach=0.08, share=0.5, knee=1.2, top=1.45), bone)
    slit, deep = _maw(q, N, surf.ao[own])
    mouth = np.zeros(m.shape, bool)
    mouth[own] = slit & hide[own]
    col[mouth] = (MAW + (GULLET - MAW) * deep[:, None])[slit & hide[own]]
    col *= page.shade(surf)
    col, glow = _holes(col, glow, made_by.raw(p), own & np.isin(names, ['head', 'jaw', 'neck']))
    if stone.any():
        col[stone] = _slab(p[stone] - np.asarray(block.AT)) * page.shade(surf)[stone]
    return np.clip(col, 0, 1) * m[..., None], glow * m
