"""
The being of Ib's page (docs/creature_models/being_of_ib.md): the texture Tripo AI painted on the body, on the scallop ears and on the
platter, found again on the baked mesh and carried where the tale has them: "in hue as green as the lake and the mists that rise above
it", paler down the breast and the belly; the lips swollen, a dull red going green; the eyes glassy and pale, clouded like a dead fish's,
with a dim pupil so that their turning is seen. The platter is bright gold, its stones "rubies and diamonds" turn about: four red, four
white (Tripo made its rubies magenta). The flames are painted here, the hue the thrown one has (src/data/shotForms.ts), and glow.

Since 2026-12-28 it wears the generator's own pictures (being_of_ib_wear.py, mends/being_of_ib.py), its eyes among them. Of this page
only the flames are seen, and a few small places on the platter; the rest is only what build.py lays on the undressed model, and wear.py
takes off again.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

LAKE = np.array([0x58, 0x7c, 0x55]) / 255  # the lake under its mist (little blue in it: the moon lays its own over it, and with more it went to ice)
MIST = np.array([0x99, 0xaa, 0x86]) / 255  # the mist: down the breast, the belly, the throat, the insides of the limbs
DEEP = np.array([0x2c, 0x4a, 0x40]) / 255  # the folds
EAR = np.array([0x66, 0x86, 0x5c]) / 255
LEVEL = 0.80  # how bright its flesh is laid (the eyes, the dish and the fire as they are): brighter, the moon blew its crown out to white
LIP = np.array([0x74, 0x40, 0x38]) / 255
LIP_GREEN = np.array([0x5a, 0x62, 0x48]) / 255
MOUTH = np.array([0x3a, 0x16, 0x18]) / 255
GLASS = np.array([0xc0, 0xce, 0xb8]) / 255  # the eyes' clouded glass
IRIS = np.array([0x6e, 0x7e, 0x62]) / 255
PUPIL = np.array([0x26, 0x30, 0x2a]) / 255
GOLD = np.array([0xe2, 0xaa, 0x3c]) / 255
GRIME = np.array([0x5a, 0x40, 0x18]) / 255
RUBY = np.array([0xc0, 0x16, 0x1e]) / 255
DIAMOND = np.array([0xe6, 0xee, 0xf0]) / 255
FIRE_AT = (0.0, 0.22, 0.50, 0.78, 1.0)  # how far up a flame each of these is
FIRE = np.array([[1.0, 0.95, 0.70], [1.0, 0.84, 0.42], [0.98, 0.62, 0.20], [0.88, 0.34, 0.10], [0.58, 0.15, 0.06]])
PULL = 0.72  # how far each hue of the hide goes to the lake's


def _over(col, on, share):
    """`col` drawn toward `on` by `share` (each a picture)."""
    return col + (on - col) * np.clip(share, 0.0, 1.0)[..., None]


def _hide(surf, near_col, mod):
    """The skin: the lake's green, the mist's pale down its front, the folds deep; Tripo's mottling kept as light and dark."""
    p, n = surf.pos, surf.nrm
    raw = near_col
    lum = tp.luma(raw)
    mid = max(float(np.median(lum[surf.mask])), 1e-3)
    tone = np.clip(lum / mid, 0.35, 1.9) ** 0.85
    under = np.clip((n[..., 2] * 0.8 - n[..., 1] * 0.55 + 0.10) / 0.7, 0.0, 1.0)  # (what faces ahead and down: the paler side)
    trunk = np.clip((0.30 - np.abs(p[..., 0])) / 0.12, 0.0, 1.0) * np.clip((p[..., 1] - 0.80) / 0.2, 0.0, 1.0)
    pale = under * (0.30 + 0.60 * trunk)
    hue = LAKE + (MIST - LAKE) * pale[..., None]
    col = raw + (hue * tone[..., None] - raw) * PULL
    fold = np.clip((0.80 - surf.ao) / 0.32, 0.0, 1.0)
    return _over(col, np.broadcast_to(DEEP, col.shape), 0.55 * fold)


def _lips(col, raw, p, made_by):
    """The lips: swollen, a dull red that goes green toward their edges and their corners, as mottled as Tripo made them; what is between
    them dark and wet."""
    q = p.reshape(-1, 3)
    much = made_by._lips(q).reshape(p.shape[:-1])
    lum = tp.luma(raw)
    on = much > 0.3
    tone = np.clip(lum / max(float(np.median(lum[on])) if on.any() else 1.0, 1e-3), 0.55, 1.5)[..., None]
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    col = _over(col, LIP_GREEN * tone, np.clip(much * 2.4, 0.0, 0.8))
    red = np.clip((much - 0.30) / 0.45, 0.0, 1.0) * np.clip((0.085 - np.abs(x)) / 0.045, 0.25, 1.0)
    col = _over(col, LIP * tone, 0.85 * red)
    gap = np.clip(1.0 - np.abs(y - (1.361 - 1.5 * x ** 2)) / 0.013, 0.0, 1.0) * np.clip((0.446 - z) / 0.02, 0.0, 1.0) * (z > 0.30) * (np.abs(x) < 0.08)
    return _over(col, np.broadcast_to(MOUTH, col.shape), 0.9 * gap)


def _eyes(col, glow, raw, surf, made_by):
    """The eyes: a dead fish's, glassy and pale, clouded over: a wide dim iris and a wide low pupil under the cloud (so their turning is
    seen), Tripo's own wet lights kept; the lids dark about them."""
    p = surf.pos
    lum = tp.luma(raw)
    for s, c in made_by.EYES.items():
        d = p - np.asarray(c)
        r = np.linalg.norm(d, axis=-1)
        way = d / np.maximum(r[..., None], 1e-9)
        ball = np.clip((made_by.EYE_R * 1.04 - r) / 0.004, 0.0, 1.0) * (way[..., 2] > -0.1) * surf.mask
        look = np.array([0.30 if s == 'L' else -0.30, -0.05, 1.0])
        look /= np.linalg.norm(look)
        side = np.cross([0.0, 1.0, 0.0], look)
        side /= np.linalg.norm(side)
        up = np.cross(look, side)
        ahead = way @ look
        h, v = way @ side, way @ up
        lid = np.clip(1.0 - np.abs(r - made_by.EYE_R * 1.15) / 0.010, 0.0, 1.0) * surf.mask
        col = _over(col, col * 0.5, 0.50 * lid)
        rim = np.clip((ahead - 0.15) / 0.6, 0.0, 1.0)  # (the ball goes dark toward the lids)
        glass = GLASS * (0.52 + 0.54 * rim * (0.8 + 0.2 * np.clip(v + 0.5, 0.0, 1.0)))[..., None]
        col = _over(col, glass, 0.95 * ball)
        wide = np.hypot(h / 1.0, v / 0.9)
        iris = np.clip((0.66 - wide) / 0.10, 0.0, 1.0) * (ahead > 0)
        col = _over(col, IRIS * (0.75 + 0.5 * wide)[..., None], 0.42 * iris * ball)
        slot = np.hypot(h / 0.45, v / 0.27)
        col = _over(col, np.broadcast_to(PUPIL, col.shape), np.clip((1.12 - slot) / 0.35, 0.0, 1.0) * (ahead > 0) * ball * 0.80)
        wet = ball * np.clip(((way @ np.array([-0.25, 0.58, 0.77])) - 0.955) / 0.02, 0.0, 1.0)
        col = _over(col, np.broadcast_to(np.array([0.93, 0.97, 0.95]), col.shape), wet * 0.9)
        glow = np.maximum(glow, 0.12 * ball * (1.0 - iris))
        glow = np.maximum(glow, 0.45 * wet)
    return col, glow


def _platter(p, plate):
    """The dish: bright old gold, grimed in its hollow, and its eight stones: rubies and diamonds turn about."""
    raw = plate.colour(p)
    lum = tp.luma(raw)
    col = GOLD * np.clip(0.62 + 0.75 * lum / max(float(np.median(lum)), 1e-3) * 0.5, 0.45, 1.45)[:, None]
    q = plate.own(p) - [0.0, 0.5, 0.0]
    r = np.hypot(q[:, 0], q[:, 1])
    col = _over(col, np.broadcast_to(GRIME, col.shape), 0.45 * np.clip((0.31 - r) / 0.05, 0.0, 1.0) * np.clip(1.15 - lum / max(float(lum.mean()), 1e-3) * 0.6, 0.0, 1.0))
    a = np.arctan2(q[:, 1], q[:, 0])
    step = np.pi / 4
    k = np.round(a / step)
    stone = np.hypot((a - k * step) * 0.43, r - 0.43) < 0.052
    red = (k.astype(int) % 2) == 0
    front = q[:, 2] > 0.0
    shine = np.clip(0.75 + 0.9 * (lum - lum.mean()), 0.6, 1.25)[:, None]
    col = np.where((stone & front)[:, None], np.where(red[:, None], RUBY, DIAMOND) * shine, col)
    glow = np.where(stone & front, 0.22, 0.05)
    return col, glow


def _flame(p, name, plate, lick):
    """A flame: white-gold at its foot, orange through its body and a dull red where it parts, in licks that run up it (`lick`: 0..1), and
    all of it its own light."""
    _, h, *_ = plate.TONGUES[name]
    t = np.clip((p[:, 1] - plate.foot(name)[1]) / h, 0.0, 1.0)
    t = np.clip(t + 0.60 * (lick - 0.5) * np.clip(t * 4.0, 0.25, 1.0), 0.0, 1.0)
    return np.stack([np.interp(t, FIRE_AT, FIRE[:, k]) for k in range(3)], 1), 1.0 - 0.30 * t


def paint(surf, kit, skin, mod, sk):
    from scipy.spatial import cKDTree
    m, p, bone = surf.mask, surf.pos, surf.bone
    plate, made_by = mod.plate, mod.made_by
    dish = m & (bone == sk.index('platter'))
    fires = {f: m & (bone == sk.index(f)) for f in mod.FLAMES}
    flesh = m & ~dish
    for on in fires.values():
        flesh &= ~on
    pts, cols = made_by.cloud()
    raw = np.zeros(p.shape)
    d, i = cKDTree(pts).query(p[flesh], k=4)
    w = 1.0 / np.maximum(d, 1e-5)
    raw[flesh] = (cols[i] * w[..., None]).sum(1) / w.sum(1, keepdims=True)
    raw[~flesh] = LAKE
    col = _hide(surf, raw, mod)
    ears = m & np.isin(bone, [sk.index(n) for n in ('earL', 'earR', 'ear2L', 'ear2R')])
    if ears.any():
        tone = tp.luma(raw[ears]) / max(float(np.median(tp.luma(raw[ears]))), 1e-3)
        col[ears] = raw[ears] + (EAR * np.clip(tone, 0.4, 1.6)[:, None] - raw[ears]) * 0.86
    col[flesh] *= LEVEL
    glow = np.zeros(m.shape)
    face = flesh & (p[..., 2] > 0.28) & (p[..., 1] > 1.2) & (np.abs(p[..., 0]) < 0.2)
    lipped = _lips(col, raw, p, made_by)
    col = np.where(face[..., None], lipped, col)
    eyed, lit = _eyes(col, glow, raw, surf, made_by)
    col = np.where(face[..., None], eyed, col)
    glow = np.where(face, lit, glow)
    if dish.any():
        col[dish], glow[dish] = _platter(p[dish], plate)
    for name, on in fires.items():
        if on.any():
            lick = kit.noise(np.array([70.0, 14.0, 70.0]), seed=3)  # (drawn out upward)
            col[on], glow[on] = _flame(p[on], name, plate, lick[on])
    shade = 0.82 + 0.23 * surf.ao
    for on in fires.values():
        shade = np.where(on, 1.0, shade)
    col *= shade[..., None]
    return np.clip(col, 0, 1) * m[..., None], np.clip(glow, 0, 1) * m
