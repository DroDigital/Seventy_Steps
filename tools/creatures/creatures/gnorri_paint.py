"""
The gnorri's page (docs/creature_models/gnorri.md, Phase 16b): the textures Tripo AI painted on the body, the beard and the fin it made, found
again on the baked mesh and carried where the sheet has them: the hide a deep sea teal going olive over the back and paler under the belly,
the plate over the face a worn bone-white where Tripo laid it, the sail and the fans thin and paler toward their edges, the beard a darker,
wet green-black, the claws dark horn. The slit cut for its mouth is dark flesh within; the eyes are small, dark and wet, deep in the plate's
great sockets. The block of stone it throws is painted here in the shot's own colours (data/shotForms.ts), the spiral cut on its face pale.
No glow but the wet of the eye.

A texel here is near two centimetres, wider than the paint's own specks, so each reads the mean of the few places about it; and the light
Tripo painted in, from the body's left, is evened between its two sides, for the game lights it.

Since 2026-12-28 it wears the generator's own pictures (gnorri_wear.py, mends/gnorri.py), which have the eyes too. Of this page the inside of
the mouth, the skin between the two sides of the jaw and the block of stone are seen; the rest is only what build.py lays on the undressed
model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import gnorri_block as block
import gnorri_body as made_by
import gnorri_parts as parts
import region_skin as rs
import tripo_paint as tp

hexed = lambda v: np.array([v >> 16 & 255, v >> 8 & 255, v & 255]) / 255  # noqa: E731
# the hide: its flanks and limbs, its back, its underside (more green than blue: the moon lays its own blue over it, and a truer teal went electric)
TEAL, OLIVE, BELLY = hexed(0x2C6A54), hexed(0x5C6838), hexed(0x74997A)
BONE, WORN = hexed(0xB6AB8E), hexed(0x6C634E)  # the plate, and the stain in its pits
WEB, EDGE = hexed(0x387A62), hexed(0xA4BE9A)  # the thin of the sail and the fans, and their edges
KELP, LOCK = hexed(0x0F1B15), hexed(0x355238)  # the beard's dark and its lights
HORN = hexed(0x262B2A)
MAW, GULLET = hexed(0x5E2A2C), hexed(0x130A0C)
EYE, WET = hexed(0x0A0C0F), hexed(0xA9C4BA)
SLAB, CUT, WEED = hexed(0x718A62), hexed(0xD3D8B0), hexed(0x2C5146)  # the block: its stone, the spiral, the weed at its foot
EYES = (((0.103, 1.062, 0.272), 0.027), ((-0.136, 1.064, 0.266), 0.027))  # on the body as made: each eye's middle, deep in its socket, and its size
# the plate's lesser holes
PITS = (((0.046, 0.902, 0.450), 0.034), ((-0.050, 0.902, 0.455), 0.034), ((0.094, 0.935, 0.385), 0.030), ((-0.096, 0.932, 0.380), 0.030))
PULL = 0.82  # how far each hue of the hide goes to the sheet's
LEVEL = 0.86  # how bright the whole is laid: at full the moon blew the plate out to white, its sockets and its pits lost
SPECK = 0.0075  # how far about each place its colour is read, metres
SHADE = 0.075  # how wide the painted light is read, to even it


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


def _evened(body, P):
    """What brings each place's light to the mean of its own side's and the other's (Tripo paints a light in; the game has its own)."""
    at = made_by.shaped()[0][::3]
    lum = tp.luma(body.colour(at))
    tree = cKDTree(at)

    def wide(p):
        d, i = tree.query(p, k=140)
        w = np.exp(-(d / SHADE) ** 2)
        return (lum[i] * w).sum(1) / w.sum(1)
    own, other = wide(P), wide(P * [-1.0, 1.0, 1.0])
    return np.clip(0.5 * (own + other) / np.maximum(own, 1e-3), 0.5, 2.0)


def _from(cloud, p):
    """Each place's colour from the nearest few of a coloured cloud, and how far the nearest is."""
    at, colours = cloud
    d, i = cKDTree(at).query(p, k=6)
    w = 1.0 / np.maximum(d, 2e-3)
    return (colours[i] * w[..., None]).sum(1) / w.sum(1, keepdims=True), d[:, 0]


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


def _hide(raw, P, N, q, names):
    """The hide: teal, olive over the back, paler under the belly; the sail thin and pale at its edge; and the plate of bone."""
    lum = tp.luma(raw)
    warm = (raw[:, 0] - raw[:, 2]) / (lum + 0.05)
    head = np.isin(names, ['head', 'jaw', 'neck', 'crest1']) * rs.smooth(0.10, 0.19, q[:, 2])
    bony = rs.smooth(-0.16, 0.06, warm) * rs.smooth(0.10, 0.22, lum)
    front = rs.smooth(0.27, 0.35, q[:, 2]) * rs.smooth(1.14, 1.04, q[:, 1]) * rs.smooth(0.20, 0.15, np.abs(q[:, 0]))
    plate = np.clip(head * (0.92 * bony + 0.75 * front), 0.0, 1.0)
    plate = np.where(names == 'jaw', np.maximum(plate, 0.85), plate)
    skin = plate < 0.3
    mid = max(float(np.median(lum[skin])), 1e-3)
    back = rs.smooth(-0.15, 0.75, N @ np.array([0.0, 0.75, -0.66])) * rs.smooth(0.75, 1.15, q[:, 1])
    under = rs.smooth(0.1, 0.8, -N[:, 1]) * rs.smooth(0.55, 0.7, q[:, 1]) * rs.smooth(0.42, 0.30, np.abs(q[:, 0]))
    hue = TEAL + (OLIVE - TEAL) * (0.85 * back)[:, None]
    hue = hue + (BELLY - hue) * (0.6 * under)[:, None]
    k = lum / mid
    k = np.where(k > 1.0, 1.0 + 0.75 * np.tanh((k - 1.0) / 0.9), k ** 0.85)  # (its lights let through, but not to white)
    out = raw + (hue * k[:, None] - raw) * PULL
    thorn = bony * ~np.isin(names, ['head', 'jaw', 'neck'])  # its spikes and the barnacled places of its back keep some of their bone
    out = out + (BONE * (0.55 + 0.35 * k)[:, None] - out) * (0.38 * thorn)[:, None]
    level = np.clip(lum / max(float(np.quantile(lum[plate > 0.7], 0.7)), 1e-3), 0.0, 1.12) if (plate > 0.7).any() else lum
    out = out + (WORN + (BONE - WORN) * level[:, None] - out) * plate[:, None]
    up, _ = made_by.sail(q)
    fin = rs.smooth(0.015, 0.05, up) * rs.smooth(0.05, 0.03, np.abs(q[:, 0]))
    web = WEB * np.clip(0.55 + 0.45 * k, 0.4, 1.5)[:, None]
    web = web + (EDGE - web) * (rs.smooth(0.05, 0.15, up) * 0.7)[:, None]
    out = out + (web - out) * (0.8 * fin)[:, None]
    tip = np.where(q[:, 1] < 0.30, rs.smooth(0.27, 0.19, q[:, 1]) * (np.abs(q[:, 0]) > 0.5), 0.0)
    toe = rs.smooth(-0.125, -0.085, q[:, 2]) * (q[:, 1] < 0.05) * (np.abs(q[:, 0]) < 0.36)
    return out + (HORN * (0.7 + 0.6 * np.clip(k, 0.0, 1.5))[:, None] - out) * np.clip(tip + toe, 0, 0.85)[:, None]


def _slab(kit, stone, local):
    """The block: a hewn stone long under water, its edges worn pale, pitted and cracked, weed run down it, and the spiral cut into its upper face: dark
    under the cut's edge and pale where the sea has scoured its floor."""
    y = local[:, 1]
    broad, mid, crack = (kit.noise(per, seed=k, octaves=2)[stone] for per, k in ((4.0, 3), (13.0, 9), (6.5, 21)))  # (a texel of it is a centimetre: no finer)
    worn = np.sort(np.abs(local) / (block.SIZE / 2), axis=1)[:, 1]  # (how near an edge between two sides)
    light = 0.52 + 0.55 * broad + 0.38 * mid + 0.20 * rs.smooth(0.78, 0.96, worn + 0.2 * (mid - 0.5))
    light = light * (1.0 - 0.50 * rs.smooth(0.030, 0.008, np.abs(crack - 0.5)))
    rock = SLAB * light[:, None]
    weed = rs.smooth(-0.02, -0.20, y + 0.30 * (broad - 0.5) + 0.12 * (mid - 0.5))
    rock = rock + (WEED * (0.55 + 0.8 * mid)[:, None] - rock) * (0.85 * weed)[:, None]
    cut, deep = block.carved(local), block.carved(local, 0.55)
    rock[cut] = rock[cut] * 0.34
    rock[deep] = (CUT * (0.40 + 0.40 * broad + 0.35 * mid)[:, None])[deep]
    return rock


def paint(surf, kit, skin, mod, sk):
    m, p = surf.mask, surf.pos
    bone = surf.bone
    col = np.zeros(p.shape)
    glow = np.zeros(m.shape)
    stone = m & (bone == sk.index('stone'))
    at = np.argwhere(m & ~stone)
    ij = (at[:, 0], at[:, 1])
    P, N, ao = p[ij], _unit(surf.nrm[ij]), surf.ao[ij]
    q = made_by.raw(P)
    names = np.array(sk.names)[bone[ij]]
    body = made_by.made()
    raw = _read(body, P, N) * _evened(body, P)[:, None]
    far_hide = cKDTree(made_by.shaped()[0]).query(P)[0]
    beard, far_beard = _from(parts.cloud('gnorri_beard', parts.beard_at), P)
    is_fan = np.char.startswith(names, 'fin')
    is_beard = ~is_fan & (np.char.startswith(names, 'beard') | (np.isin(names, ['jaw', 'head']) & (far_beard < 0.007) & (far_beard < far_hide)))
    out = _hide(raw, P, N, q, names)

    # the slit's inside
    half = np.interp(q[:, 2], made_by.GAPE[:, 0], made_by.GAPE[:, 1])
    into = np.abs(q[:, 1] - made_by.lip(q[:, 2])) - half
    facing = N[:, 1] * np.sign(made_by.lip(q[:, 2]) - q[:, 1])  # (its roof looks down and its floor up)
    across, ahead = np.abs(q[:, 0]), q[:, 2]
    within = (across < made_by.MOUTH_SIDE + 0.006) & (ahead > made_by.MOUTH_BACK - 0.012)
    maw = ~is_fan & ~is_beard & (into < 0.012) & within & ((facing > 0.35) | (ao < 0.45))
    under = (N[:, 1] > 0.1) & (across < made_by.FLOOR_SIDE) & (np.abs(q[:, 1] - made_by.floor(ahead)) < 0.022) & (ahead > 0.27) & (ahead < 0.44)
    maw = maw | (~is_fan & ~is_beard & under)  # (the skin between the jaw's two sides)
    deep = rs.smooth(0.44, 0.33, q[:, 2])[:, None]
    out[maw] = (MAW + (GULLET - MAW) * deep)[maw]

    if getattr(mod, 'MATCHED', False):  # (worn beside the generator's own picture, wear.py: what is left to paint of its jaw is of that picture too)
        out[~maw] = (_read(body, P, N) / LEVEL)[~maw]
        is_beard = is_beard & False
    if is_beard.any():
        k = tp.luma(beard[is_beard])
        k = np.clip(k / max(float(np.median(k)), 1e-3), 0.0, 2.0)
        lock = KELP + (LOCK - KELP) * np.clip(0.62 * k - 0.18, 0.0, 1.0)[:, None]
        low = rs.smooth(0.80, 0.50, q[is_beard, 1])[:, None]
        out[is_beard] = lock * (0.9 + 0.35 * low)
    if is_fan.any():
        side = np.where(P[is_fan, 0] > 0, 1.0, -1.0)
        own = np.zeros((is_fan.sum(), 3))
        for s, m_ in (('L', 1.0), ('R', -1.0)):
            on = side == m_
            if on.any():
                own[on] = _from(parts.cloud('gnorri_fin', lambda v, s=s: parts.fin_at(v, s)), P[is_fan][on])[0]
        far = np.linalg.norm(P[is_fan] * np.stack([side, np.ones_like(side), np.ones_like(side)], 1) - parts.fan()[0], axis=1) / parts.FIN['high']
        k = tp.luma(own)
        k = np.clip(k / max(float(np.median(k)), 1e-3), 0.35, 1.8)
        fan = WEB * (k ** 0.8)[:, None]
        out[is_fan] = fan + (EDGE - fan) * (rs.smooth(0.30, 0.80, far) * 0.75)[:, None]
    out *= LEVEL * (0.74 + 0.32 * ao)[:, None]
    col[ij] = out
    col, glow = _holes(col, glow, made_by.raw(p), m & np.isin(bone, [sk.index(n) for n in ('head', 'jaw', 'neck')]))
    if stone.any():
        col[stone] = _slab(kit, stone, p[stone] - np.asarray(block.AT))
    return np.clip(col, 0, 1) * m[..., None], glow * m
