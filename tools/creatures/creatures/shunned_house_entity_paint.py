"""
The Shunned House entity's pages (its sheet, docs/creature_models/shunned_house_entity.md), painted in code. The body's page: the
head of mist set hard, a diseased yellow lit of itself, paler and thinner toward its crown where it goes to mist ("a kind of
thin, yellowish, shimmering exhalation"), its mouthparts and folds darker; its eyes, "glassy" and yellow-lit, a dark slit in each,
their rims dark; the titan elbow, "a kind of semi-putrid congealed jelly with suggestions of translucency", a bluish white veined
darker, the cellar's earth smeared on it from below; the fungi "like nothing else ... ever seen", white and faintly
phosphorescent; the nitre a whitish crust, thicker where the doubled-up figure is densest. The veils' page: the yellow of
corpse-light, densest at the axis, thinning toward each hem and tip, a greener thread in it ("greenish-yellow vapour"), all lit of
itself. Its left is +x; metres.
"""

from __future__ import annotations

import numpy as np

import shunned_house_entity_bits as bits
import shunned_house_entity_clay as shape

CORPSE = np.array([0.62, 0.54, 0.26])  # the head: corpse-light set hard, duller than the vapour it is seen in
DUSK = np.array([0.20, 0.16, 0.07])  # in its folds and its mouth
MIST = np.array([0.88, 0.85, 0.62])  # toward its crown, thinning to mist
IRIS = np.array([0.98, 0.90, 0.48])  # an eye's yellow light
SLIT = np.array([0.05, 0.04, 0.02])
RIM = np.array([0.20, 0.17, 0.08])
JELLY = np.array([0.70, 0.73, 0.78])  # the elbow: "blue-white", a half-putrid jelly, pale
VEIN = np.array([0.38, 0.42, 0.50])
EARTH = np.array([0.24, 0.20, 0.15])
FUNGUS = np.array([0.86, 0.86, 0.80])
GILL = np.array([0.55, 0.53, 0.44])
NITRE = np.array([0.86, 0.86, 0.82])
STAIN = np.array([0.62, 0.58, 0.42])
VAPOUR = np.array([0.86, 0.78, 0.40])  # the veils
CORE = np.array([0.97, 0.93, 0.70])
THIN = np.array([0.62, 0.60, 0.30])
GREEN = np.array([0.66, 0.76, 0.34])


def mix(a, b, t):
    return a + (b - a) * np.clip(t, 0, 1)[..., None]


def smooth(lo, hi, x):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def paint(surf, kit, skin, mod, sk):
    p, n = surf.pos, surf.nrm
    up = n[..., 1]
    names = np.array(sk.names)[surf.bone]
    swirl, fine = kit.noise(4.0, seed=3, octaves=3), kit.noise(22.0, seed=7, octaves=2)
    col = np.zeros(p.shape)
    glow = np.zeros(p.shape[:2])

    # 1. the head: the mist set hard, lit of itself, paler toward its crown; dark in its folds and its mouth
    head = names == 'head'
    rise = smooth(2.62, 2.98, p[..., 1])
    face = mix(CORPSE, DUSK, (1 - surf.ao) * 1.2 + 0.25 * smooth(0.55, 0.8, swirl))
    face = mix(face, MIST, 0.7 * rise * smooth(0.3, 0.7, fine))
    face = face * (0.86 + 0.14 * np.sin(swirl * 14.0 + p[..., 1] * 20.0))[..., None]
    col = np.where(head[..., None], face, col)
    glow = np.where(head, np.clip(0.2 + 0.4 * rise - 0.4 * (1 - surf.ao), 0, 1), glow)

    # 2. the eyes: a yellow light, a dark slit down it, a dark rim
    for bone, part, centre, along, upw, out, length in bits.placed():
        mine = names == bone
        rel = p - centre
        a = np.einsum('...i,i->...', rel, along) / (length / 2)
        u = np.einsum('...i,i->...', rel, upw) / (length / 6)
        edge = np.sqrt(a ** 2 + u ** 2)
        eye = mix(IRIS * (0.85 + 0.15 * fine)[..., None], RIM, smooth(0.75, 1.0, edge))
        eye = mix(eye, SLIT, smooth(0.16, 0.08, np.abs(a)) * smooth(1.0, 0.7, np.abs(u)))
        col = np.where(mine[..., None], eye, col)
        glow = np.where(mine, 1.0 - 0.8 * smooth(0.75, 1.0, edge), glow)

    # 3. the elbow: a bluish jelly, translucent-seeming (paler where it faces up, darker in), veined; earth smeared from below
    elbow = np.isin(names, ['elbow', 'elbowA', 'elbowK', 'elbowB'])
    veins = np.abs(np.sin(swirl * 13.0 + p[..., 1] * 5.0 + p[..., 2] * 3.0))
    jelly = mix(JELLY, VEIN, 0.55 * (1 - surf.ao) + 0.45 * smooth(0.9, 0.99, veins))
    jelly = mix(jelly, JELLY * 1.18, 0.35 * smooth(0.2, 0.9, up) * smooth(0.45, 0.75, fine))  # (its wet shine, as if light went a little into it)
    jelly = mix(jelly, EARTH, 0.85 * smooth(0.55, 0.2, p[..., 1] + 0.25 * swirl))
    col = np.where(elbow[..., None], jelly, col)
    glow = np.where(elbow, 0.12 * smooth(0.6, 0.9, fine), glow)

    # 4. the fungi: white, gilled darker under their caps, faintly phosphorescent
    fungi = np.char.startswith(names.astype(str), 'fungus')
    fun = mix(FUNGUS, GILL, smooth(0.0, -0.6, up) * 0.8 + (1 - surf.ao) * 0.6)
    fun = mix(fun, EARTH, 0.7 * smooth(0.03, 0.0, p[..., 1]))
    col = np.where(fungi[..., None], fun * (0.9 + 0.1 * fine)[..., None], col)
    glow = np.where(fungi, 0.28 + 0.12 * fine, glow)

    # 5. the nitre: a whitish crust, thickest along the figure's middle, stained yellow where the vapour stands over it
    nitre = names == 'nitre'
    flat = p[..., [0, 2]].reshape(-1, 2)
    inside = np.full(len(flat), -9.0)
    for a, b, r in bits.CURLED:
        inside = np.maximum(inside, r * 1.25 - bits._to_seg(flat, np.array(a) * 1.25, np.array(b) * 1.25))
    thick = smooth(0.0, 0.16, inside.reshape(p.shape[:2]))
    crust = mix(STAIN * 0.8, NITRE, 0.35 + 0.65 * thick) * (0.82 + 0.18 * fine)[..., None]
    crust = mix(crust, STAIN, 0.35 * smooth(0.55, 0.85, swirl))
    col = np.where(nitre[..., None], crust, col)
    glow = np.where(nitre, 0.06 * thick, glow)
    return np.clip(col, 0, 1) * surf.mask[..., None], np.clip(glow, 0, 1) * surf.mask


def _threads(rng, w, n):
    return np.interp(np.linspace(0, n - 1, w), np.arange(n), rng.normal(0.0, 1.0, n))


def veils(ribs, page, seed=19):
    """The veils' page: (S, S, 3) colour, (S, S) how far lit of itself, and which texels any ribbon covers. Across a ribbon's rectangle
    is x (a sheet's axis side first), along it y (from its foot to its tip)."""
    rgb, glow, mask = np.zeros((page, page, 3)), np.zeros((page, page)), np.zeros((page, page), bool)
    rng = np.random.default_rng(seed)
    for r in ribs:
        u0, v0, u1, v1 = r.uv
        x0, y0 = int(round(u0 * page - 0.5)), int(round(v0 * page - 0.5))
        x1, y1 = int(round(u1 * page + 0.5)), int(round(v1 * page + 0.5))
        w, h = x1 - x0, y1 - y0
        X, Y = np.meshgrid((np.arange(w) + 0.5) / w, (np.arange(h) + 0.5) / h)
        stream = r.part in ('creep', 'mist')
        dense = (1.0 - np.abs(X - 0.5) * 2) if stream else (1.0 - X)
        thin = np.clip(0.6 * (1 - dense) + 0.55 * Y ** 1.3, 0, 1)
        core = np.clip(dense ** 2.4 * (1 - 0.8 * Y), 0, 1)
        col = mix(VAPOUR[None, None] * np.ones((h, w, 1)), THIN, thin)
        col = mix(col, CORE, 0.7 * core)
        swirl = np.sin(Y * (11 + 6 * rng.random()) + 5.0 * X + rng.random() * 6.3) * 0.5 + 0.5  # bands winding up it
        col = col * (0.8 + 0.2 * swirl[..., None])
        strands = _threads(rng, w, max(6, w // 3))[None, :] + 0.6 * np.sin(Y * 15 + rng.random() * 6.3)
        col = mix(col, GREEN, np.clip((strands - 0.9) * 2.0, 0, 1) * (0.3 + 0.5 * Y))
        col = col + rng.normal(0, 0.025, (h, w))[..., None]
        rgb[y0:y1, x0:x1] = np.clip(col, 0, 1)
        glow[y0:y1, x0:x1] = 0.3 + 0.35 * core * (1 - 0.5 * Y)  # dim: a corpse-light, its core the brightest
        mask[y0:y1, x0:x1] = True
    return rgb, glow, mask
