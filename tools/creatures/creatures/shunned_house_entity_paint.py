"""
The Shunned House entity's pages (its sheet, docs/creature_models/shunned_house_entity.md). The body was built in code and no generator ever made it, so its
page is dressed in what the generator made for others (wear_swatch.py, 2026-12-28). The head, "rugose insect-like": the wrinkled folds of a star-spawn's
mantle, gone a diseased yellow and lit of themselves, paler and thinner toward its crown where it "dissolved at the top to a thin stream of mist", darker in
its folds and its mouthparts. Its eyes, "all eyes -- wolfish and mocking": a yellow light with a dark slit and a dark rim, each eye its own (until 2026-12-28
only one of those that share a bone was painted, and the others were left dark). The titan elbow, "a kind of semi-putrid congealed jelly with suggestions of
translucency", "a mammoth soft blue-white stovepipe": the dripping folds of the daemon pipers, blue-white, with a moon-beast's wet gleam over them, bluer where
one sees into them, the cellar's earth smeared on it from below. The "white fungous growths": an albino penguin's cracked white hide, faintly phosphorescent.
The nitre, "a vague, shifting deposit": the Gnoph-keh's rime, thicker where the doubled-up figure is densest, thinning to the bare earth at its edge.
The veils' page is painted in code: the yellow of corpse-light, densest at the axis, thinning toward each hem and tip, a greener thread in it
("greenish-yellow vapour"), all lit of itself. Its left is +x; metres.
"""

from __future__ import annotations

import numpy as np

from scipy.ndimage import map_coordinates
from scipy.spatial import cKDTree

import shunned_house_entity_bits as bits
import shunned_house_entity_clay as shape
import wear_swatch as swatch
from wear_retouch import shown

FOLDS = ('star_spawn', 38, (0.095, 0.285, 0.60, 0.83), 0)  # the wrinkles behind its eye
JELLY_OF = ('daemon_pipers_a4', 38, (-0.26, 0.27, 0.02, 0.50), 0)  # their heaped, dripping folds
WET = ('moon_beast', 0, (-0.20, 0.20, 0.28, 0.61), 0)  # the gleams on its belly
CRACKED = ('albino_penguin', 180, (-0.13, 0.13, 0.26, 0.56), 0)
RIME = ('gnoph_keh', 180, (-0.10, 0.10, 0.60, 0.88), 270)
SPAWN, PIPER, BEAST, PENGUIN, KEH = 2.6, 3.0, 3.0, 0.55, 2.4  # metres those bodies would stand, as large as what is taken from them is laid here

CORPSE = np.array([0.60, 0.51, 0.19])  # the head: corpse-light set hard, duller than the vapour it is seen in, and yellower, for the moon takes the yellow out of it
SORE = np.array([0.42, 0.40, 0.20])  # where it is worse diseased
DUSK = np.array([0.20, 0.16, 0.07])  # in its folds and its mouth
MIST = np.array([0.93, 0.83, 0.38])  # toward its crown, thinning to mist, and the wet of its folds: the vapour's own yellow
IRIS = np.array([0.98, 0.90, 0.48])  # an eye's yellow light
AMBER = np.array([0.95, 0.76, 0.26])  # about its slit
SLIT = np.array([0.05, 0.04, 0.02])
RIM = np.array([0.20, 0.17, 0.08])
JELLY = np.array([0.73, 0.775, 0.82])  # the elbow: "blue-white", a half-putrid jelly; pale, for the moon makes a bluer page a bright blue
DEEP = np.array([0.31, 0.36, 0.45])  # what is seen into it
EARTH = np.array([0.24, 0.20, 0.15])
FUNGUS = np.array([0.86, 0.86, 0.80])
GILL = np.array([0.55, 0.53, 0.44])
NITRE = np.array([0.80, 0.81, 0.78])
CRUST = np.array([0.90, 0.90, 0.86])  # (that, thick on the ground: whitish by the moon and by a lantern)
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


def about(p, n):
    """Round the tube, level: the way its folds lie."""
    return np.stack([n[:, 2], np.zeros(len(n)), -n[:, 0]], 1) + np.array([1e-3, 0.0, 0.0])


def heaped(surf, kind, size, p):
    """A kind of matter wound once about the doubled tube, its top at the bend and its foot in the earth on either leg, each leg from another part of it;
    its ends meet on the inside, where the legs hide them. Oklab, one row a place."""
    (a0, a1, _, _), (b0, b1, _, _) = shape.LEG_A, shape.LEG_B
    bend = [shape.BEND + shape.BEND_R * np.array([0.0, np.sin(t), -np.cos(t)]) for t in np.linspace(0.0, np.pi, 40)]
    line = np.concatenate([np.linspace(a0, a1, 40), bend[1:-1], np.linspace(b0, b1, 40)])
    ahead = np.gradient(line, axis=0)
    ahead /= np.linalg.norm(ahead, axis=1, keepdims=True)
    far = np.r_[0.0, np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]
    near = cKDTree(line).query(p, workers=-1)[1]
    off = p - line[near]
    out = np.cross([1.0, 0.0, 0.0], ahead[near])  # (away from the inside of its bend)
    over = far[near] + (off * ahead[near]).sum(1) - 0.5 * far[-1]
    round_ = np.arctan2(off[:, 0], (off * out).sum(1))
    what, per = swatch._grained(surf, kind, size)
    ok = what.evened(0.3, 0.2 * what.on.shape[1])
    h, w = what.on.shape
    thick = per * 0.5 * (shape.LEG_A[2] + shape.TUBE)

    def seen(turn, mirrored, start):
        at = np.stack([start * h + np.abs(over) * per, 0.5 * w + (-1 if mirrored else 1) * turn * thick])
        return np.stack([map_coordinates(ok[..., c], at, order=1, mode='reflect') for c in range(3)], -1)

    inner = np.where(round_ > 0, round_ - np.pi, round_ + np.pi)
    legs = []
    for mirrored, start in ((False, 0.02), (True, 0.09)):
        a, b = seen(round_, mirrored, start), seen(inner, not mirrored, start)
        legs.append(a + (b - a) * smooth(0.78 * np.pi, 0.92 * np.pi, np.abs(round_))[:, None])
    return legs[0] + (legs[1] - legs[0]) * smooth(-0.12, 0.12, over)[:, None]


def light(rgb):
    return np.asarray(rgb) @ np.array([0.30, 0.59, 0.11])


def paint(surf, kit, skin, mod, sk):
    p, n, on, ao = surf.pos, surf.nrm, surf.mask, surf.ao
    up = n[..., 1]
    names = np.array(sk.names)[surf.bone]
    swirl, fine = kit.noise(4.0, seed=3, octaves=3), kit.noise(22.0, seed=7, octaves=2)
    col = np.zeros(p.shape)
    glow = np.zeros(p.shape[:2])

    # 1. the head: rugose folds, lit of themselves, paler toward its crown; dark in them and about its mouth
    head = (names == 'head') & on
    rise = smooth(2.62, 2.98, p[..., 1])
    folds = swatch.toned(swatch.laid(surf, FOLDS, SPAWN, (1.0, 0.0, 0.0), seed=3, on=head, wide=0.14, even=0.5), head, CORPSE, contrast=0.62, hues=0.9)
    face = mix(folds, MIST, 0.55 * smooth(0.60, 0.80, light(folds)))  # (its wet gleams are paler than its skin, or it would look gilt)
    face = mix(face, DUSK, (1 - ao) * 1.1)
    face = mix(face, MIST * (light(folds) / light(CORPSE))[..., None], 0.7 * rise * smooth(0.3, 0.7, fine))
    face = mix(face, SORE, 0.45 * smooth(0.52, 0.72, swirl) * (1 - 0.6 * rise))
    face = mix(face, DUSK, 0.55 * smooth(2.60, 2.50, p[..., 1]))
    col = np.where(head[..., None], face, col)
    glow = np.where(head, np.clip(0.2 + 0.4 * rise - 0.4 * (1 - ao), 0, 1), glow)

    # 2. the eyes: each a yellow light, amber about a dark slit, a dark rim. Several ride one bone: each texel is of the eye it is nearest to
    near = np.full(on.shape, 9.0)
    for bone, part, centre, along, upw, out, length in bits.placed():
        rel = p - centre
        far = np.linalg.norm(rel, axis=-1)
        mine = (names == bone) & on & (far < near) & (far < 0.6 * length)
        near = np.where(mine, far, near)
        if bone == 'ogleHead':  # (these two lie under the skin of the head's bulges, and are painted on it, a little wider)
            length = 1.35 * length
            mine |= head & (np.abs(rel @ out) < 0.09) & (n @ out > 0.15)
        a, u = rel @ along / (length / 2), rel @ upw / (length / 5)
        edge = np.sqrt(a ** 2 + u ** 2)
        eye = mix(AMBER, IRIS, smooth(0.12, 0.5, np.abs(a))) * (0.9 + 0.2 * np.abs(np.sin(9.0 * np.arctan2(u, a))) * fine)[..., None]
        eye = mix(eye, RIM, smooth(0.78, 1.0, edge))
        eye = mix(eye, SLIT, smooth(0.17, 0.10, np.abs(a) + 0.05 * np.abs(u)) * smooth(1.0, 0.75, np.abs(u)))
        fades = np.where(head, smooth(1.35, 1.1, edge), 1.0) * mine
        col = mix(col, eye, fades)
        glow = np.where(mine, np.maximum(1.0 - 0.8 * smooth(0.78, 1.0, edge), glow * (1 - fades)), glow)

    # 3. the elbow: a bluish jelly in heaped folds, one sees a little into it; wet; earth smeared from below
    elbow = np.isin(names, ['elbow', 'elbowA', 'elbowK', 'elbowB']) & on
    flesh = np.zeros(p.shape, np.float32)
    flesh[elbow] = shown(heaped(surf, JELLY_OF, PIPER, p[elbow])) / 255.0
    flesh = swatch.toned(flesh, elbow, JELLY, contrast=1.45, hues=0.7)
    wet = swatch.laid(surf, WET, BEAST, about, seed=11, on=elbow, even=0.9)
    gleam = light(wet) - light(wet[elbow]).mean()
    jelly = mix(flesh, DEEP, 0.45 * (1 - ao) + 0.25 * smooth(0.1, -0.7, up))
    jelly = mix(jelly, jelly * STAIN / NITRE, 0.5 * smooth(0.55, 0.80, swirl))  # (half rotten)
    jelly = jelly + 2.4 * np.clip(gleam - 0.05, 0.0, 0.4)[..., None]
    jelly = mix(jelly, EARTH * (0.7 + 0.6 * fine)[..., None], 0.85 * smooth(0.55, 0.2, p[..., 1] + 0.25 * swirl + 0.2 * (fine - 0.5)))
    col = np.where(elbow[..., None], jelly, col)
    glow = np.where(elbow, 0.07 + 0.17 * smooth(0.50, 0.90, light(jelly)), glow)  # (glassy: a little light is held in it, most in its gleams)

    # 4. the fungi: white and cracked, gilled darker under their caps, faintly phosphorescent
    fungi = np.char.startswith(names.astype(str), 'fungus') & on
    hide = swatch.toned(swatch.laid(surf, CRACKED, PENGUIN, (0.0, 1.0, 0.0), seed=7, on=fungi), fungi, FUNGUS, contrast=1.8, hues=0.7)
    fun = mix(hide, GILL, smooth(0.0, -0.6, up) * 0.8 + (1 - ao) * 0.6)
    fun = mix(fun, EARTH, 0.7 * smooth(0.03, 0.0, p[..., 1]))
    col = np.where(fungi[..., None], fun, col)
    glow = np.where(fungi, 0.28 + 0.12 * fine, glow)

    # 5. the nitre: a rime over the earth, thickest along the figure's middle, gone at its edge, stained yellow where the vapour stands over it
    nitre = (names == 'nitre') & on
    flat = p[nitre][:, [0, 2]]
    inside = np.full(len(flat), -9.0)
    for a, b, r in bits.CURLED:
        inside = np.maximum(inside, r * 1.25 - bits._to_seg(flat, np.array(a) * 1.25, np.array(b) * 1.25))
    thick = np.zeros(on.shape)
    thick[nitre] = smooth(-0.08, 0.05, inside + 0.12 * (fine[nitre] - 0.5) + 0.10 * (swirl[nitre] - 0.5))
    crust = swatch.toned(swatch.laid(surf, RIME, KEH, (0.3, 0.0, 1.0), seed=9, on=nitre, even=0.8), nitre, CRUST, contrast=1.2, hues=0.5)
    crust = mix(crust, crust * STAIN / NITRE, 0.35 * smooth(0.55, 0.80, swirl))
    crust = mix(EARTH * (0.7 + 0.6 * fine)[..., None], crust, 0.25 + 0.75 * thick)
    col = np.where(nitre[..., None], crust, col)
    glow = np.where(nitre, 0.06 * thick, glow)
    return np.clip(col, 0, 1) * on[..., None], np.clip(glow, 0, 1) * on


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
