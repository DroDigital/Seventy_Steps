"""
What is mended of the picture a generator made for a person before they wear it (dress.py, tools/player/body/dressed.py). Every picture is worn as it came,
byte for byte, but for four with a fault of the generator's own that anyone would see: the weave of Nathaniel's coat runs out on its back and its sides and
leaves pale smears, Kuranes's robe has a fold drawn black, Carter's hair is plum, his temples are bleached white and his waistcoat comes out violet, and the investigator's boots are brown leather in front and grey behind, his
belt nearly the grey of his coat, his buttons and his buckle dull as the cloth they are on, his coat blotted, and his left side is lit blue, hat and all. The investigator is the
one the player looks at all along, so he also has back what he had in the game before and the generator did not draw: a coat and a hat as light as they were, khaki
trousers, pale laces, brown hair, the dark band of his hat, a face drawn harder, mud from the road. It is done on the picture itself, at its full size, and only there (docs/FIGURE_MODELS.md; public/people/CREDITS.md names them).

    python3 -I tools/people/mend.py <name> [...] [--show out.png]      the body from behind and from the side, as the generator drew it and as it is mended
"""

from __future__ import annotations

import io
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent / 'creatures'), str(HERE.parent / 'player' / 'body')]

import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates  # noqa: E402
from scipy.spatial import cKDTree  # noqa: E402

from mottle import fbm  # noqa: E402
from wear_anew import raster  # noqa: E402
from wear_retouch import lab, ramp, shown  # noqa: E402

LIGHT = np.array([0.299, 0.587, 0.114])
MARGIN = 28  # texels a mend goes on past the edges of the picture's islands: the game's body is cut along them, and shows some of what lies beyond


class Page:
    """A generated body's picture, and where on the body each of its texels lies (`at`, by the body's height) and faces (`way`). Those just past the edge of an island
    (`on`, but not `body`) lie where the skin would, went it on there."""

    def __init__(self, P, T, UV, tex):
        self.rgb = np.asarray(tex, np.float32)
        h, w = self.rgb.shape[:2]
        self.tri, share = raster(np.stack([UV[..., 0] * w, (1 - UV[..., 1]) * h], -1), (w, h))
        self.body = self.tri >= 0
        P = P / P[:, 1].max()
        P = P - (P.min(0) + P.max(0)) / 2 * (1, 0, 1)  # (the investigator's maker stands him a little to one side of where he was generated)
        corners = P[T]
        n = np.cross(corners[:, 1] - corners[:, 0], corners[:, 2] - corners[:, 0])
        self.at = np.full((h, w, 3), np.nan, np.float32)
        self.way = np.zeros((h, w, 3), np.float32)
        self.at[self.body] = np.einsum('nk,nkd->nd', share[self.body], corners[self.tri[self.body]])
        self.way[self.body] = (n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12))[self.tri[self.body]]
        far, near = distance_transform_edt(~self.body, return_indices=True)
        self.on = far <= MARGIN
        past = np.argwhere(self.on & ~self.body)
        edge = near[:, past[:, 0], past[:, 1]].T
        within = np.clip(2 * edge - past, 0, [h - 1, w - 1])  # (as far within the edge as this one lies past it)
        there = self.body[within[:, 0], within[:, 1]]
        at = self.at[edge[:, 0], edge[:, 1]]
        at[there] = 2 * at[there] - self.at[within[there, 0], within[there, 1]]
        self.at[past[:, 0], past[:, 1]] = at
        self.way[past[:, 0], past[:, 1]] = self.way[edge[:, 0], edge[:, 1]]

    def even(self, v, sigma):
        """A value evened over the texels about each, those off the body left out of it."""
        w = np.maximum(gaussian_filter(self.on.astype(np.float32), sigma), 1e-3)
        v = np.where(self.on if v.ndim == 2 else self.on[..., None], v, 0).astype(np.float32)
        return (gaussian_filter(v, sigma) / w) if v.ndim == 2 else np.stack([gaussian_filter(v[..., c], sigma) / w for c in range(v.shape[-1])], -1)

    def folds(self, light, among, wide):
        """How much lighter or darker each texel is than what of its own stuff (`among`, 0..1) lies `wide` texels about it: the log of it."""
        light = np.log(np.maximum(light, 0.03))
        least = np.maximum(among, 1e-3)
        return light - self.even(light * least, wide) / np.maximum(self.even(least, wide), 1e-4)


# The investigator's leathers, as their tint against their light (Oklab's a and b over its L): his belt is of one hide with the strap and the satchel he carries
# (tools/player/body/surface.py `tan`), his boots the quieter one that is on their own fronts, a little stronger.
TAN = np.array([0.110, 0.136])
BOOT = np.array([0.068, 0.105])
# His belt, all round him from the middle of his back (-pi) over his right side to it again: the height of its upper and its lower edge there, by his own height.
BELT = np.array([[-3.142, 0.6325, 0.6093], [-2.44, 0.6350, 0.6112], [-1.75, 0.6361, 0.6121], [-1.05, 0.6343, 0.6110], [-0.38, 0.6313, 0.6082],
                 [0.40, 0.6290, 0.6069], [1.15, 0.6293, 0.6070], [1.95, 0.6300, 0.6075], [2.60, 0.6318, 0.6085], [3.142, 0.6325, 0.6093]])
BELT_AT = 0.0236  # (how far forward of his middle the belt's middle is)
# What of his is brass. The buckle and the keeper on the belt: from where to where round him, and the height of their lower and their upper edge. The flap beside them is a
# pouch's, of its own dark leather. And his buttons, the stud of the belt among them: x and height of each, and how far it reaches either way.
PLATES = np.array([[0.785, 1.016, 0.5890, 0.6310], [1.230, 1.403, 0.6030, 0.6297]])
FLAP = np.array([1.575, 1.863, 0.5881, 0.6323])
BUTTONS = np.array([[-0.0520, 0.7511, 0.0076, 0.0082], [0.0705, 0.7922, 0.0070, 0.0060], [-0.0246, 0.6714, 0.0085, 0.0089], [0.0466, 0.6729, 0.0084, 0.0092], [0.0114, 0.6169, 0.0049, 0.0055],
                    [-0.0229, 0.6025, 0.0077, 0.0067], [0.0476, 0.6017, 0.0050, 0.0048], [-0.0228, 0.5697, 0.0083, 0.0086], [0.0431, 0.5693, 0.0071, 0.0075], [0.0627, 0.7528, 0.0070, 0.0070]])
BRASS, GLEAM = np.array([0.042, 0.161]), (0.36, 0.80)  # (its tint, and how light it is where it shines least and where it shines most)
# His scarf's red, as deep as it has always been in the game.
SCARF = np.array([0.250, 0.165])

# The grey of his coat, the felt of his hat, a quiet brown, its darker band, the khaki of his trousers, the pale laces of his boots, his dark brown hair, his skin, and the
# road's mud, as all of them have always been in the game: as above, the mud as a colour. And how much of the pale and of the dark blots a hand's breadth of his coat has is
# taken back toward what is about them.
WOOL = np.array([-0.003, 0.020])
FELT = np.array([0.024, 0.056])
BAND = np.array([0.052, 0.046])
KHAKI = np.array([0.022, 0.074])
LACE = np.array([0.016, 0.082])
BROWN = np.array([0.034, 0.056])
SKIN = np.array([0.094, 0.102])
MUD = np.array([0.205, 0.158, 0.108]) * 255
LEGS = 0.059, -0.015, 0.058  # (how far to either side and how far forward the middle of a trouser leg is below the coat, and how far its cloth is from that)
BLOTS = 0.60, 0.45


def dressed(p):
    """The investigator: one light over all his cloth, his leathers, his brass, the red of his scarf, and what of him the generator left out or drew too dark to be seen."""
    cloth(p)
    leathers(p)
    brass(p)
    scarf(p)
    legs(p)
    laces(p)
    head(p)
    road(p)


def cloth(p):
    """The investigator's hat, coat and trousers, each of one colour all round. The generator lit his left side blue and his right side yellow: half his hat, a shoulder, a
    pocket and a flank of the skirt had come navy, and the rest the green of an olive. And it blotted his coat with pale and dark as no cloth is: that is calmed, the
    weave and the seams left as they are. Coat and hat are as light as they have always been in the game, and their folds are drawn a little harder."""
    of = p.body | p.on
    ok, y = lab(p.rgb[of]), p.at[of][:, 1]
    L = np.maximum(ok[:, :1], 0.05)
    tint = ok[:, 1:] / L
    grey = ramp(0.030, 0.014, tint[:, 0])  # (skin, hair, scarf, leather and glove are redder than any of it)
    yellow = ramp(0.085, 0.060, tint[:, 1])  # (and brass is yellower)
    belt = ramp(0.598, 0.602, y) * ramp(0.645, 0.641, y)  # (its steel may be as cold as it is)
    felt = ramp(0.902, 0.908, y) * ramp(0.075, 0.055, tint[:, 1])
    want = np.where((felt > 0)[:, None], FELT, WOOL) * L
    share = grey * np.where(felt > 0, felt, yellow * (1 - belt))
    ok[:, 1:] += (want - ok[:, 1:]) * share[:, None]
    # the blots: what is broader than the weave and narrower than a side of him, and only among cloth
    wool = np.zeros(p.on.shape, np.float32)
    wool[of] = grey * yellow * (1 - belt) * ramp(0.905, 0.895, y)
    light = np.zeros(p.on.shape, np.float32)
    light[of] = np.log(L[:, 0])
    least = np.maximum(wool, 1e-3)
    about = lambda wide: p.even(light * least, wide) / np.maximum(p.even(least, wide), 1e-4)
    blot = about(11) - about(60)
    ok[:, 0] *= np.exp(-(np.where(blot > 0, *BLOTS) * blot * wool)[of])
    # and as light as they have always been: the generator drew the coat a quarter darker, darkest at his back, which is the side of him one looks at; its folds are drawn a little harder
    wool, back = wool[of], ramp(0.2, -0.6, p.way[of][:, 2])
    light = np.zeros(p.on.shape, np.float32)
    light[of] = ok[:, 0]
    among = np.zeros(p.on.shape, np.float32)
    among[of] = np.maximum(wool, felt)
    fold = np.clip(p.folds(light, among, 14)[of], -0.5, 0.4)
    ok[:, 0] *= 1 + ((0.30 + 0.07 * back) * wool + 0.12 * felt) * ramp(0.60, 0.34, ok[:, 0])
    ok[:, 0] *= np.exp(fold * (0.18 * wool + 0.35 * felt))
    p.rgb[of] = shown(ok)


def legs(p):
    """The investigator's trousers below his coat, which the generator left nearly black: khaki again, and as light as they have always been, so that their folds are seen."""
    of = p.on & (p.at[..., 1] > 0.118) & (p.at[..., 1] < 0.29)  # (above, the coat hides them, and lies nearer to them than they are wide)
    at = p.at[of]
    x, back, far = LEGS
    share = ramp(0.1295, 0.1325, at[:, 1]) * ramp(0.284, 0.276, at[:, 1]) * ramp(far + 0.002, far - 0.002, np.hypot(np.abs(at[:, 0]) - x, at[:, 2] - back))
    ok = lab(p.rgb[of])
    light, among = np.zeros(p.on.shape, np.float32), np.zeros(p.on.shape, np.float32)
    light[of], among[of] = ok[:, 0], share
    fold = np.clip(p.folds(light, among, 16)[of], -0.6, 0.4)
    L = 0.355 * np.power(np.maximum(ok[:, 0], 0.05) / 0.215, 1.05) * np.exp(0.45 * fold)
    L = np.minimum(L, 0.46 + 0.45 * (L - 0.46))
    L = np.maximum(L, 0.27 + 0.35 * (L - 0.27))  # (what had come black at the top of them has no more to show than that it is in the shadow of his coat)
    want = np.column_stack([L, L[:, None] * KHAKI])
    p.rgb[of] = shown(ok + (want - ok) * share[:, None])


def laces(p):
    """The laces of his boots, which came as dark as the tongues they lie on: pale cord. They are what is lighter than all about it up the front of a boot."""
    of = p.on & (p.at[..., 1] > 0.035) & (p.at[..., 1] < 0.136)
    at, ok = p.at[of], lab(p.rgb[of])
    light = np.where(p.on, lab(p.rgb.reshape(-1, 3))[:, 0].reshape(p.on.shape), 0).astype(np.float32)
    fine, about = p.even(light, 1.2)[of], p.even(light, 9)[of]
    x, back, _ = LEGS
    front = np.degrees(np.arctan2(np.abs(at[:, 0]) - x - 0.004, at[:, 2] - back + 0.02))
    share = ramp(1.06, 1.24, fine / np.maximum(about, 0.05)) * ramp(44, 30, np.abs(front)) * ramp(0.046, 0.056, at[:, 1]) * ramp(0.134, 0.128, at[:, 1]) * ramp(0.40, 0.30, about)
    L = np.clip(0.50 * (ok[:, 0] / np.maximum(about, 0.05)) ** 0.8, 0.3, 0.68)
    want = np.column_stack([L, L[:, None] * LACE])
    p.rgb[of] = shown(ok + (want - ok) * share[:, None])


def head(p):
    """The investigator's hair, which the generator drew the red of a fox; the band of his hat, as pale as its felt; and his face, drawn so softly that nothing was left of it a few steps off,
    ashen on the one side and orange on the other."""
    of = p.on & (p.at[..., 1] > 0.845) & (p.at[..., 1] < 0.962)
    at, way, ok = p.at[of], p.way[of], lab(p.rgb[of])
    L = np.maximum(ok[:, 0], 0.03)
    red = ok[:, 1] / L
    # his hair: behind his ears down to the line of his nape, and above them and before them what is as dark as hair
    x, y, z = at.T
    behind = ramp(-0.008, -0.014, z) * ramp(-0.002, 0.002, y - np.maximum(0.898 + 0.52 * (z + 0.009), 0.884)) * ramp(0.38, 0.30, L)
    beside = ramp(0.036, 0.028, z) * ramp(0.898, 0.903, y) * ramp(0.27, 0.19, L)
    whisker = ramp(0.034, 0.028, z) * ramp(0.010, 0.014, z) * ramp(0.890, 0.896, y) * ramp(0.42, 0.34, L) * ramp(0.095, 0.115, red)
    share = np.maximum(np.maximum(behind, beside) * ramp(0.055, 0.080, red), whisker)
    light = L * (1 + 0.45 * ramp(0.27, 0.17, L))
    ok += (np.column_stack([light, light[:, None] * BROWN]) - ok) * share[:, None]
    # the band of his hat, but for what shines on it
    back = np.clip((0.066 - z) / 0.12, 0, 1)
    round_ = np.hypot(x / 0.0525, (z - 0.006) / 0.060)
    share = ramp(0.0005, -0.0005, y - 0.9485 - 0.008 * back) * ramp(-0.001, 0.001, y - 0.929 - 0.009 * back) * ramp(0.90, 0.94, round_) * ramp(1.20, 1.14, round_)
    share *= ramp(0.72, 0.60, np.abs(way[:, 1])) * ramp(0.48, 0.41, L)
    light = 0.62 * L
    ok += (np.column_stack([light, light[:, None] * BAND]) - ok) * share[:, None]
    # his face: its light and its shadow as they are, drawn harder, against how light his face is about each place
    skin = ramp(0.045, 0.065, red) * ramp(0.17, 0.14, red) * ramp(0.20, 0.28, L) * ramp(-0.020, 0.0, z) * ramp(0.925, 0.915, y)  # (his scarf is redder)
    light = np.log(np.maximum(ok[:, 0], 0.05))
    some = np.flatnonzero(skin > 0.5)
    some = some[np.random.default_rng(8).choice(len(some), min(len(some), 24000), replace=False)]
    far, which = cKDTree(at[some]).query(at[some], k=1200, workers=-1)
    weight = np.exp(-(far / 0.011) ** 2)
    about = (light[some][which] * weight).sum(1) / weight.sum(1)
    near, which = cKDTree(at[some]).query(at, k=8, workers=-1)
    weight = 1 / (near + 0.0005) ** 2
    about = (about[which] * weight).sum(1) / weight.sum(1)
    harder = 0.75 * np.clip(light - about, -0.5, 0.30)
    ok[:, 0] = np.where(ok[:, 0] * np.exp(harder) > 0.80, np.maximum(ok[:, 0], 0.80 + 0.35 * (ok[:, 0] * np.exp(harder) - 0.80)), ok[:, 0] * np.exp(harder)) * skin + ok[:, 0] * (1 - skin)
    ok[:, 0] *= 1 + 0.07 * skin * ramp(0.75, 0.55, ok[:, 0])
    # and of one colour on both sides of him: the left had come as grey as ash, the right as an orange
    brim = ramp(0.896, 0.901, y) * ramp(0.054, 0.060, np.hypot(x, z - 0.006))
    flesh = ramp(0.008, 0.022, red) * ramp(0.17, 0.14, red) * ramp(0.20, 0.28, L) * ramp(-0.020, 0.0, z) * ramp(0.925, 0.915, y) * (1 - brim)
    want = np.minimum(ok[:, 0], 0.62 + 0.4 * (ok[:, 0] - 0.62))[:, None] * SKIN
    ok[:, 1:] += (want - ok[:, 1:]) * (0.60 * flesh)[:, None]
    p.rgb[of] = shown(ok)


def road(p):
    """What the roads have left on him: mud at the hem of his coat and on the ends of his trousers, and on his boots."""
    of = p.on & (p.at[..., 1] < 0.37)
    at = p.at[of]
    x, back, far = LEGS
    leg = ramp(far + 0.002, far - 0.002, np.hypot(np.abs(at[:, 0]) - x, at[:, 2] - back))
    boot = ramp(0.134, 0.126, at[:, 1])
    rough = lambda wide, seed: fbm(at * 1.8, wide, seed)
    hem = np.clip(ramp(0.355, 0.245, at[:, 1]) * (0.35 + 1.3 * (rough(0.05, 9) - 0.32)), 0, 0.75) * (1 - leg) * (1 - boot)
    ends = np.clip(ramp(0.29, 0.19, at[:, 1]) * (0.25 + 1.2 * (rough(0.05, 13) - 0.4)), 0, 0.5) * leg * (1 - boot)
    soles = np.clip(ramp(0.095, 0.0, at[:, 1]) * (0.4 + 1.2 * (rough(0.03, 11) - 0.35)), 0, 0.5) * boot
    share = (hem + ends + soles)[:, None]
    light = p.rgb[of] @ LIGHT
    weave = light / np.maximum(p.even(np.where(p.on, p.rgb @ LIGHT, 0), 10)[of], 4.0)  # (the cloth's own grain and folds show in it)
    p.rgb[of] += (MUD * np.clip(weave, 0.5, 1.7)[:, None] * (0.75 + 0.5 * rough(0.16, 1)[:, None]) - p.rgb[of]) * share


def on_button(at, button):
    """How far each of these places is on a button: 1 on it, 0 off it."""
    x, y, wide, high = button
    return ramp(1.06, 0.94, np.hypot((at[:, 0] - x) / wide, (at[:, 1] - y) / high))


def on_plate(at, plate):
    """The same for a plate on his belt, whose corners are round."""
    x, z = at[:, 0], at[:, 2] - BELT_AT
    a, b, low, high = plate
    round_ = 0.0030  # (the corners)
    off = np.column_stack([np.abs(np.arctan2(x, z) - (a + b) / 2) - (b - a) / 2, np.zeros(len(at))]) * np.hypot(x, z)[:, None]
    off[:, 1] = np.abs(at[:, 1] - (low + high) / 2) - (high - low) / 2
    out = np.linalg.norm(np.maximum(off + round_, 0), axis=1) + np.minimum((off + round_).max(1), 0) - round_
    return ramp(0.0004, -0.0004, out)


def brass(p):
    """The investigator's buttons, the stud, the buckle and the keeper of his belt, of one brass. The generator made two of them gold, the others bone and pewter and the buckle
    chrome. How light and dark they are stays, but that the dull ones are brought up to the bright."""
    of = p.on & (p.at[..., 1] > 0.55) & (p.at[..., 1] < 0.81) & (p.at[..., 2] > 0.02)
    at, way, ok = p.at[of], p.way[of], lab(p.rgb[of])
    for share, deep in (*((on_button(at, button), 0.0052) for button in BUTTONS), *((on_plate(at, plate), 0.0110) for plate in PLATES)):
        face = (share > 0.5) & (at[:, 2] > np.percentile(at[share > 0.5, 2], 60) - 0.004) & (way[:, 2] > 0.3)
        ahead = np.median(way[face], axis=0)
        ahead /= np.linalg.norm(ahead)
        under = np.percentile(at[face] @ ahead, 80) - at @ ahead  # (how far behind its face: farther than it is thick is the cloth)
        share = share * ramp(1.15, 0.9, under / deep)
        mine = share > 0
        L = ok[mine, 0]
        low, high = np.percentile(ok[face, 0], [12, 96])
        L = np.clip(GLEAM[0] + (L - low) * (GLEAM[1] - GLEAM[0]) / max(high - low, 0.16), 0.6 * L, 0.92)
        L = L * (0.5 + 0.5 * ramp(0.15, 0.65, way[mine] @ ahead))  # (its rim lies in its own shade)
        want = np.column_stack([L, np.minimum(L, 0.62 + 0.3 * (L - 0.62))[:, None] * BRASS])  # (where it gleams it is pale)
        ok[mine] += (want - ok[mine]) * share[mine, None]
    p.rgb[of] = shown(ok)


def scarf(p):
    """The investigator's scarf, which the generator's light had bleached to the pink of a brick: red again, its folds and its weave as they are."""
    of = p.on & (p.at[..., 1] > 0.69) & (p.at[..., 1] < 0.90) & (np.abs(p.at[..., 0]) < 0.075) & (p.at[..., 2] > -0.06)
    ok, at = lab(p.rgb[of]), p.at[of]
    L = np.maximum(ok[:, 0], 0.05)
    red = ramp(0.105, 0.135, ok[:, 1] / L)
    face = ramp(0.853, 0.861, at[:, 1]) * ramp(-0.015, 0.0, at[:, 2])  # (his chin is over it)
    lighter = 1 - 0.14 * ramp(0.42, 0.62, L)
    want = np.column_stack([L * lighter, (L * lighter)[:, None] * SCARF])
    p.rgb[of] = shown(ok + (want - ok) * (red * (1 - face))[:, None])


def leathers(p):
    """The investigator's belt and boots, brown leather all round. The generator drew the boots brown in front and grey behind, and the belt so near the coat's grey
    that it was lost in it. Their tint is changed, the belt is a little lighter, and the creases of the boots are drawn harder: every scuff, stitch and light on them stays."""
    y = p.at[..., 1]
    # the boots
    of = p.on & (y < 0.135)
    share = ramp(0.1325, 0.1295, y[of])
    tinted(p, of, share, BOOT, 1.08)
    light, among = np.zeros(p.on.shape, np.float32), np.zeros(p.on.shape, np.float32)
    ok = lab(p.rgb[of])
    light[of], among[of] = ok[:, 0], share
    L = ok[:, 0] * np.exp(0.35 * np.clip(p.folds(light, among, 14)[of], -0.6, 0.5))
    behind = ramp(0.1, -0.5, p.way[of][:, 2])
    L *= 1 - 0.20 * behind * ramp(0.26, 0.36, L)  # (their backs had come paler than their fronts, and pink)
    want = np.column_stack([L, np.minimum(L, 0.42 + 0.3 * (L - 0.42))[:, None] * BOOT])
    leather = share * ramp(0.02, 0.04, ok[:, 1] / np.maximum(ok[:, 0], 0.05))
    ok[:, 0] += (L - ok[:, 0]) * share
    ok[:, 1:] += (want[:, 1:] - ok[:, 1:]) * (leather * ramp(0.60, 0.48, L))[:, None]
    p.rgb[of] = shown(ok)
    # the belt: what is outermost at its height, between its edges
    of = p.on & (y > 0.600) & (y < 0.642) & (np.abs(p.at[..., 0]) < 0.16)
    at = p.at[of]
    x, z = at[:, 0], at[:, 2] - BELT_AT
    round_ = np.arctan2(x, z)
    out = (p.way[of][:, 0] * np.sin(round_) + p.way[of][:, 2] * np.cos(round_)) > -0.3
    upper, lower = (np.interp(round_, BELT[:, 0], BELT[:, k]) for k in (1, 2))
    share = ramp(0.0, 0.0012, upper - at[:, 1]) * ramp(0.0, 0.0012, at[:, 1] - lower) * out
    for plate in (*PLATES, FLAP):
        share *= 1 - on_plate(at, plate)
    share *= 1 - on_button(at, BUTTONS[4])
    tinted(p, of, share, TAN, 1.28)


def tinted(p, of, share, tint, light):
    """What `of` marks, `share` of it brought to the brown of a leather (`tint`), its dark and middle tones by `light` lighter."""
    ok = lab(p.rgb[of])
    L = ok[:, 0] * (1 + (light - 1) * ramp(0.42, 0.27, ok[:, 0]))
    want = np.column_stack([L, np.minimum(L, 0.32 + 0.2 * (L - 0.32))[:, None] * tint])  # (where it shines it is pale, not orange)
    p.rgb[of] = shown(ok + (want - ok) * share[:, None])


# The opening of Nathaniel's coat, where what he wears under it is seen: from which x to which, by the height (all by his own height).
OPENING = np.array([[0.20, -0.064, 0.067], [0.28, -0.062, 0.065], [0.46, -0.054, 0.062], [0.52, -0.047, 0.058], [0.60, -0.039, 0.055], [0.72, -0.035, 0.050], [0.83, -0.033, 0.046]])


def coat(p):
    """The outside of Nathaniel's coat, but for its sleeves: which texels are on it, and how far round it each lies from the middle of his back, along the cloth."""
    x, y, z = np.moveaxis(np.where(p.on[..., None], p.at, 0), -1, 0)
    round_, out = np.arctan2(x, -z), np.hypot(x, z)
    row, way = np.clip((y * 200).astype(int), 0, 200), np.clip(((round_ + np.pi) * 90 / np.pi).astype(int), 0, 179)
    here = p.body & (y > 0.24) & (y < 0.84) & ((y < 0.70) | (np.abs(x) < 0.14))
    most = np.zeros((201, 180))
    np.maximum.at(most, (row[here], way[here]), out[here])  # (how far out the cloth goes: within it are its lining and his legs)
    left, right = (np.interp(y, OPENING[:, 0], OPENING[:, k]) for k in (1, 2))
    on = p.on & (y > 0.27) & (y < 0.83) & ((y < 0.70) | (np.abs(x) < 0.14)) & (out > 0.9 * most[row, way]) & ~((z > 0.02) & (x > left) & (x < right))
    r = gaussian_filter(most[48:168], (6, 2), mode=('nearest', 'wrap'))
    step = np.hypot(r, np.gradient(np.pad(r, ((0, 0), (1, 1)), 'wrap'), np.pi / 90, axis=1)[:, 1:-1]) * np.pi / 90
    along = np.cumsum(step, 1) - step / 2
    along -= along[:, 89:91].mean(1, keepdims=True)
    turn = (round_ + np.pi) * 90 / np.pi - 0.5
    return on, map_coordinates(along, [np.clip(y * 200 - 48.5, 0, 119), np.clip(turn, 0, 179)], order=1, mode='nearest')


def woven(p):
    """Nathaniel's coat where its weave runs out: that of his back above, laid on again from there, as pale and as coarse as the cloth about each place."""
    y = p.at[..., 1]
    light = p.rgb @ LIGHT / 255
    plain = p.even(light, 8)
    much = np.sqrt(p.even((light - p.even(light, 3)) ** 2, 6))
    weft = much / np.maximum(plain, 0.02)  # (how strongly the weave is drawn there)
    on, along = coat(p)
    on &= plain > 0.13
    lost = np.zeros(p.on.shape, np.float32)
    lost[on] = 1 - ramp(0.09, 0.17, weft[on])
    lost = np.where(on, np.clip(p.even(lost, 7) * 1.7, 0, 1), 0)
    # the clean of his back, as a cloth of its own: a grid as fine as the picture's grain
    per = 1.0 / np.median(np.linalg.norm(np.diff(p.at, axis=1)[p.body[:, 1:] & p.body[:, :-1]], axis=1))  # (texels to his height)
    back = p.body & (p.way[..., 2] < -0.75) & (np.abs(p.at[..., 0]) < 0.075) & (y > 0.545) & (y < 0.70) & (much > 0.02)
    xs, ys = np.arange(-0.068, 0.068, 1 / per), np.arange(0.553, 0.692, 1 / per)
    grid = np.stack(np.meshgrid(xs, ys), -1)
    near = cKDTree(p.at[back][:, :2]).query(grid.reshape(-1, 2), workers=-1)[1]
    cloth = light[back][near].reshape(grid.shape[:2])
    cloth = cloth / gaussian_filter(cloth, 14, mode='mirror') - 1
    cloth = np.clip(cloth / cloth.std(), -2.4, 2.8)
    turn = lambda v, n: np.abs(np.mod(v, 2 * (n - 1)) - (n - 1)).astype(int)  # (past its edge it runs back)
    of = np.argwhere(lost > 0.004)
    at = p.at[of[:, 0], of[:, 1]]
    weave = cloth[turn(at[:, 1] * per, len(ys)), turn(along[of[:, 0], of[:, 1]] * per, len(xs))]
    # and its colour and how strongly it is drawn: as the coat has them round about, the nearer the more
    good = np.argwhere(on & p.body & (lost < 0.03))
    good = good[np.random.default_rng(3).choice(len(good), min(len(good), 40000), replace=False)]
    far, which = cKDTree(p.at[good[:, 0], good[:, 1]]).query(at[::7], k=400, workers=-1)
    weight = 1 / (far + 0.004) ** 2.5
    have = np.column_stack([p.even(p.rgb, 6)[good[:, 0], good[:, 1]], weft[good[:, 0], good[:, 1]]])
    have = np.einsum('nk,nkc->nc', weight / weight.sum(1, keepdims=True), have[which])[cKDTree(at[::7]).query(at, k=6, workers=-1)[1]].mean(1)
    tone, weave = have[:, :3], 1 + weave * have[:, 3]
    share = lost[of[:, 0], of[:, 1]][:, None]
    p.rgb[of[:, 0], of[:, 1]] = np.clip(p.rgb[of[:, 0], of[:, 1]] * (1 - share) + tone * weave[:, None] * share, 0, 255)


# Carter's hair, as its tint against its light (Oklab's a and b over its L): the brown of near-black hair.
HAIR = np.array([0.036, 0.064])
# His skin, told the same way, as it is where his cheeks are neither red nor in the shade of his hat; and the light from which the glare on his temples is held back, and by how much.
CHEEK = np.array([0.074, 0.083])
GLARE = 0.65, 0.60
# And his waistcoat.
MAUVE = np.array([0.018, 0.000])


def combed(p):
    """Carter's hair, which the generator drew plum: near-black brown. Only its tint is changed: every lock and light on it stays. And his temples and his waistcoat (below)."""
    y = p.at[..., 1]
    of = p.on & (y > 0.86) & (y < 0.94) & (np.abs(p.at[..., 0]) < 0.07)
    ok = lab(p.rgb[of])
    hue = np.degrees(np.arctan2(ok[:, 2], ok[:, 1]))  # (0 rose, -45 violet; his skin and its shadows are from 40 on)
    tinted(p, of, ramp(38, 24, hue) * ramp(-110, -80, hue) * ramp(0.46, 0.40, ok[:, 0]), HAIR, 1.0)
    temples(p)
    waistcoat(p)


def temples(p):
    """Carter's temples and the sides of his cheeks, where the generator drew a lamp's glare on him as a blot of white with hardly any skin left in it: the skin of his own
    face, still the lightest of it. Only the blot as a whole is taken back: every pore and hair drawn in it stays as it stands out from what is about it."""
    at = p.at
    x, y, z = np.abs(at[..., 0]), at[..., 1], at[..., 2]
    of = p.on & (y > 0.84) & (y < 0.94) & (x < 0.065) & (z > -0.012)
    ok = np.zeros((*of.shape, 3), np.float32)
    ok[of] = lab(p.rgb[of])
    L = np.maximum(ok[..., 0], 0.05)
    tint = ok[..., 1:] / L[..., None]
    face = of * ramp(0.006, 0.014, x) * ramp(0.42, 0.52, L) * ramp(0.0, 0.010, z + np.minimum(y - 0.872, 0) * 1.2)  # (not his hair, nor his collar, which is as white and begins behind his jaw)
    least = np.maximum(face, 1e-3) * of
    about = np.maximum(p.even(least, 5), 1e-4)
    light = p.even(L * least, 5) / about
    hue = p.even(tint * least[..., None], 5) / about[..., None]
    pale = (face * ramp(0.074, 0.050, hue[..., 0]))[of]
    less = GLARE[1] * np.maximum(light[of] - GLARE[0], 0) * pale
    want = L[of] - less
    hues = tint[of] + (CHEEK - hue[of]) * (0.9 * pale)[:, None]
    p.rgb[of] = np.where((pale > 0.004)[:, None], shown(np.column_stack([want, hues * want[:, None]])), p.rgb[of])


def waistcoat(p):
    """Carter's waistcoat, drawn in a dull mauve. By a lantern the few colours the game is drawn in made a bright violet of it, the strongest colour on him: it is the
    warm grey it was nearest to, its tint alone, and a little of the mauve stays."""
    y = p.at[..., 1]
    of = p.on & (y > 0.45) & (y < 0.86) & (np.abs(p.at[..., 0]) < 0.11) & (p.at[..., 2] > -0.01)
    ok = lab(p.rgb[of])
    hue = np.degrees(np.arctan2(ok[:, 2], ok[:, 1]))
    drawn_ = ramp(20, 5, hue) * ramp(-110, -90, hue) * ramp(0.010, 0.020, np.hypot(ok[:, 1], ok[:, 2]))
    tinted(p, of, drawn_, MAUVE, 0.85)


def closed(p):
    """Kuranes's robe where it falls in a fold so deep that the generator drew black in it. The game's body is smoother and goes straight over the fold: what lies in it
    takes the light of the cloth about it."""
    of = np.argwhere(p.on & (p.at[..., 1] > 0.10) & (p.at[..., 1] < 0.63) & (p.at[..., 2] < -0.01))
    at, light = p.at[of[:, 0], of[:, 1]], (p.rgb @ LIGHT)[of[:, 0], of[:, 1]]
    some = np.random.default_rng(5).choice(len(of), min(len(of), 60000), replace=False)
    far, which = cKDTree(at[some]).query(at[some], k=240, workers=-1)
    near = np.where(far < 0.022, light[some][which], np.nan)
    open_ = np.nanpercentile(near, 70, axis=1)[cKDTree(at[some]).query(at, workers=-1)[1]]
    lift = np.maximum(open_ / np.maximum(light, 6.0), 1.0)
    share = ramp(1.35, 1.7, lift)
    p.rgb[of[:, 0], of[:, 1]] = np.clip(p.rgb[of[:, 0], of[:, 1]] * (1 + (lift - 1) * share)[:, None], 0, 255)


MENDED = {'investigator': dressed, 'nathaniel': woven, 'kuranes': closed, 'carter': combed}


def mended(name, P, T, UV, tex, picture):
    """The picture they wear, as the bytes of a JPEG: the generator's own, or, where it is one of those mended, that."""
    if name not in MENDED:
        return picture
    p = Page(P, T, UV, tex)
    was = p.rgb.copy()
    MENDED[name](p)
    changed = np.abs(p.rgb - was).max(-1) > 1
    out = io.BytesIO()
    Image.fromarray(np.clip(np.round(p.rgb), 0, 255).astype(np.uint8)).save(out, 'JPEG', quality=95, subsampling=0, optimize=True)
    print(f'{name}: mended, {100 * changed[p.body].mean():.1f}% of the picture', flush=True)
    return out.getvalue()


def drawn(P, T, UV, tex, yaw, height=900, low=0.0, high=1.0):
    """The body as it stands, unlit, turned by `yaw` degrees: for looking at."""
    P = P / P[:, 1].max()
    c, s = np.cos(np.radians(yaw)), np.sin(np.radians(yaw))
    x, z = P[:, 0] * c - P[:, 2] * s, P[:, 0] * s + P[:, 2] * c
    k = height / (high - low)
    wide = int(0.62 * k)
    tri = np.stack([x * k + wide / 2, (high - P[:, 1]) * k], -1)[T]
    front = (tri[:, 1, 0] - tri[:, 0, 0]) * (tri[:, 2, 1] - tri[:, 0, 1]) - (tri[:, 2, 0] - tri[:, 0, 0]) * (tri[:, 1, 1] - tri[:, 0, 1]) < 0
    order = np.flatnonzero(front)[np.argsort(z[T].mean(1)[front])]
    who, share = raster(tri[order], (wide, height))
    out = np.full((height, wide, 3), 52, np.uint8)
    on = who >= 0
    uv = np.einsum('nk,nkd->nd', share[on], UV[order[who[on]]])
    h, w = tex.shape[:2]
    out[on] = tex[np.clip(((1 - uv[:, 1]) * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * w).astype(int), 0, w - 1)]
    return out


def main():
    import json

    from source import BUILD, Source
    args = sys.argv[1:]
    show = args.pop(args.index('--show') + 1) if '--show' in args else None
    cast = json.loads((HERE / 'sources.json').read_text())['cast']
    cast = {c['id']: c for c in cast} if isinstance(cast, list) else cast
    rows = []
    for name in (a for a in args if a != '--show'):
        b = Source(BUILD / f"{cast[name]['selected']}.glb")
        now = np.asarray(Image.open(io.BytesIO(mended(name, b.P, b.T, b.UV, b.tex, b.picture))).convert('RGB'))
        rows.append(np.concatenate([drawn(b.P, b.T, b.UV, t, yaw) for yaw in (180, 90, 270) for t in (b.tex, now)], 1))
    if show:
        Image.fromarray(np.concatenate(rows)).save(show)


if __name__ == '__main__':
    main()
