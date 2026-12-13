"""
The Dunwich Horror's page (docs/creature_models/dunwich_horror.md). The tale's colours: "all grey, with kinder blue or purple rings";
the half face "with the red eyes an' crinkly albino hair"; what it leaves "a kind o' tar-like stuff that smells awful". The egg is the
texture Tripo AI painted on the body it made (its ropes grey and banded, its bulging eyes, the reddish half face), found again on the
baked mesh (tripo.Body.colour), its colour held to a cold grey but for its bands' blues and purples and the face's flesh. Tripo made the
face twice (the prompt asked it "symmetric"); the one behind is painted over as the grey ropes it melts into. The face's eyes are laid
again red at their anchors, faintly aglow, and its crinkly albino hair over its brow in pale wisps. The legs and the trunks, made in code,
are painted as the egg's ropes are: grey, ringed with blue and purple bands along their length; each sole's underside a tar-dark fan of
lines spreading from its middle ("like as if big palm-leaf fans"); each maw's lip a livid grey-mauve, its throat black. All of it is
then toned as the tale's jelly (2026-12-13: by moon it read pale and blue): a dull, dark grey leaning warm so the moon's blue leaves it
grey, its creases a deep violet-grey rather than black, and a wet glint on its ropes' crests where they face the sky.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

import dunwich_horror_body as made_by
import dunwich_horror_limbs as limbs

GREY = np.array([0.55, 0.56, 0.57])  # the ropes' grey
BLUE = np.array([0.34, 0.42, 0.62])  # "kinder blue..."
PURPLE = np.array([0.46, 0.33, 0.56])  # "...or purple rings"
TAR = np.array([0.07, 0.06, 0.05])  # its soles, sticky with what it leaves
LIP = np.array([0.45, 0.36, 0.42])
THROAT = np.array([0.05, 0.02, 0.03])
RED = np.array([0.82, 0.10, 0.08])  # "the red eyes"
ALBINO = np.array([0.93, 0.91, 0.86])  # "crinkly albino hair"
EYE = 0.16  # each red eye's radius (m)
GLOW = 0.5
TONE = 0.7  # the jelly's darkness: what of the painted grey is kept
WARM = np.array([1.03, 1.0, 0.93])  # leaning warm, so the moon's blue leaves it grey
CREASE = np.array([0.15, 0.14, 0.17])  # deep in its creases: a violet-grey, as through jelly
GLINT = np.array([0.30, 0.31, 0.30])  # a wet glint on a rope's crest that faces the sky


def _along(surf, sk, names):
    """For each texel on one of `names`' bones: how far along that bone it lies from its joint (m), and its bone's way."""
    b = surf.bone
    t = np.zeros(b.shape)
    for n in names:
        i = sk.index(n)
        on = surf.mask & (b == i)
        if not on.any():
            continue
        head = sk.head[i]
        tail = sk.tail.get(n, head + [0.0, -0.1, 0.0])
        d = (tail - head) / max(np.linalg.norm(tail - head), 1e-6)
        t[on] = (surf.pos[on] - head) @ d + 0.37 * (i % 7)
    return t


def _rings(t, period, width):
    """1 on a ring, 0 between: rings every `period` metres along a limb, `width` of it."""
    f = (t / period) % 1.0
    return tp.ramp(width * 0.5, width * 0.3, np.abs(f - 0.5))


def paint(surf, kit, skin, mod, sk):
    m, p, n = surf.mask, surf.pos, surf.nrm
    names = np.array(sk.names)
    owner = names[surf.bone]
    limb = m & np.isin(owner, limbs.ALL_LEGS + limbs.ALL_TRUNKS)
    egg = m & ~limb
    col = np.zeros(p.shape)
    col[egg] = made_by.made().colour(p[egg])
    # the egg: its colour held to a cold grey, the bands' blues and purples and the face's flesh kept
    lum = tp.luma(col)
    _, x, y = tp._plane(col)
    chroma = np.hypot(x, y)
    hue = np.arctan2(y, x)
    near = [np.cos(hue - np.arctan2(by, bx)) for _, bx, by in (tp._plane(BLUE), tp._plane(PURPLE))]
    blueish = tp.ramp(0.03, 0.08, chroma) * (np.maximum(*near) > 0.5)
    face = made_by.Face().share(p.reshape(-1, 3)).reshape(m.shape) * (p[..., 2] > 0.0)
    back = made_by.Face().share((p * [1.0, 1.0, -1.0]).reshape(-1, 3)).reshape(m.shape) * (p[..., 2] < 0.0)
    keep = np.clip(np.maximum(face, blueish * 0.8), 0.0, 1.0)
    grey = lum[..., None] * (GREY / tp.luma(GREY))
    col = np.where(egg[..., None], grey + (col - grey) * (0.25 + 0.75 * keep)[..., None], col)
    col = np.where(egg[..., None], col + (grey * 0.95 - col) * back[..., None], col)  # (the face behind, painted over as ropes)
    # the bands the tale gives, laid over the ropes as Tripo made them (faint: Tripo's own are there)
    band = np.sin(7.0 * np.arctan2(p[..., 0], p[..., 2]) + 2.3 * p[..., 1])
    ring = tp.ramp(0.82, 0.95, band) * (1.0 - face)
    tint = np.where((np.sin(1.3 * p[..., 1] + 3.0 * np.arctan2(p[..., 0], p[..., 2])) > 0.0)[..., None], BLUE, PURPLE)
    col = np.where(egg[..., None], col + (tint * (0.55 + 0.6 * lum[..., None]) - col) * (0.45 * ring)[..., None], col)
    # the limbs: grey ropes, ringed
    t = _along(surf, sk, limbs.ALL_LEGS + limbs.ALL_TRUNKS)
    rope = kit.noise(6.0, seed=3)
    shade = 0.82 + 0.12 * rope
    lc = GREY * shade[..., None]
    rr = _rings(t, 0.42, 0.16)
    which = ((t / 0.42).astype(int) % 2 == 0)[..., None]
    lc = lc + (np.where(which, BLUE, PURPLE) - lc) * (0.7 * rr)[..., None]
    col = np.where(limb[..., None], lc, col)
    # the soles: tar-dark underneath, a fan of lines spreading from its middle
    for i, leg in enumerate(limbs.LEGS):
        on = m & (owner == f'sole{i}')
        under = on & (n[..., 1] < -0.3)
        if not under.any():
            continue
        g = leg['ground']
        a = np.arctan2(p[..., 0] - g[0], p[..., 2] - g[2])
        r = np.hypot(p[..., 0] - g[0], p[..., 2] - g[2])
        lines = 0.5 + 0.5 * np.cos(14.0 * a)
        fan = TAR * (1.0 + 1.6 * lines * tp.ramp(0.05, 0.2, r))[..., None]
        col = np.where(under[..., None], fan, col)
        rim = on & ~under
        col = np.where(rim[..., None], col * 0.55 + TAR * 0.45, col)
    # the maws: a livid lip, a black throat
    for j in range(limbs.NTRUNKS):
        names_j = limbs.trunk_bones(j)
        on_maw = m & (owner == names_j[-1])
        col = np.where(on_maw[..., None], LIP * (0.8 + 0.2 * shade)[..., None], col)
        end = limbs.trunk_joints(j)[-1]
        d = limbs.trunk_joints(j)[-1] - limbs.trunk_joints(j)[-2]
        d = d / np.linalg.norm(d)
        inside = m & np.isin(owner, names_j[-2:]) & (((p - end) @ d) < -0.02) & (np.linalg.norm(np.cross(p - end, d), axis=-1) < limbs.LIP * 0.6)
        col = np.where(inside[..., None], THROAT, col)
    col *= (0.62 + 0.42 * surf.ao)[..., None]
    # the jelly: darker and leaning warm, its creases violet-grey, a wet glint on each rope's crest that faces the sky
    col = col * TONE * WARM
    crease = tp.ramp(0.55, 0.2, surf.ao)
    col = col + (CREASE - col) * (0.5 * crease)[..., None]
    ridge = np.where(egg, tp.ramp(0.5, 0.68, lum), tp.ramp(0.35, 0.85, rope))
    up = np.clip(n[..., 1], 0.0, 1.0) ** 2
    col = col + GLINT * (ridge * up * (1.0 - face))[..., None]
    glow = np.zeros(m.shape)
    # the half face's red eyes, and its crinkly albino hair over its brow
    for e in ('eyeL', 'eyeR'):
        c = np.asarray(mod.ANCHORS[e][1], float)
        r = np.linalg.norm(p - c, axis=-1)
        ball = m & (r < EYE)
        col = np.where(ball[..., None], RED * (0.7 + 0.3 * tp.ramp(EYE, 0.0, r))[..., None], col)
        col = np.where((m & (r >= EYE) & (r < EYE * 1.35))[..., None], col * 0.45, col)
        glow = np.where(ball, np.maximum(glow, GLOW * tp.ramp(EYE, EYE * 0.3, r)), glow)
    hair_at = face * tp.ramp(8.05, 8.3, p[..., 1])
    crinkle = kit.noise(14.0, seed=7)
    wisp = m & (hair_at > 0.3) & (crinkle > 0.55)
    col = np.where(wisp[..., None], ALBINO * (0.75 + 0.25 * crinkle)[..., None], col)
    return np.clip(col, 0, 1) * m[..., None], glow * m
