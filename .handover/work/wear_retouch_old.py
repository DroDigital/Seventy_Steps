"""
What is mended of a generator's picture before a creature wears it (tools/creatures/wear.py). Nearly every original is worn as it came, byte for byte. A few
say something the tale denies: a Deep One blue where it is "a greyish-green", a sorcerer rosy whose hands are "of a deathly, marble-like whiteness". There the
colour is turned and the light is let be: every wrinkle, stain and gleam stays where and as strong as the generator put it. It is done on the picture itself,
at its full size, and each case says the words it answers to (docs/CREATURE_MODELS.md §6; public/creatures/models/CREDITS.md names them).
`COPIES`: a second picture made of one original, for a part that was cut from the same cloth and dyed another colour.

    python3 -I tools/creatures/wear_retouch.py <piece> [...] [--show out.png]      writes the mended pictures again at the sizes the game holds them in
"""

from __future__ import annotations

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path[:0] = [HERE]

import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates  # noqa: E402
from scipy.spatial import cKDTree  # noqa: E402

# Oklab (Björn Ottosson, 2020): in it a colour's light, its strength and its hue can each be turned with the eye's other two standing still
_TO_LMS = np.array([[0.4122214708, 0.5363325363, 0.0514459929], [0.2119034982, 0.6806995451, 0.1073969566], [0.0883024619, 0.2817188376, 0.6299787005]], np.float32)
_TO_LAB = np.array([[0.2104542553, 0.7936177850, -0.0040720468], [1.9779984951, -2.4285922050, 0.4505937099], [0.0259040371, 0.7827717662, -0.8086757660]], np.float32)
PLACES = 1024  # texels a side of the map that says where on the body a texel lies


def lab(rgb):
    """0..255 display colours to Oklab."""
    c = np.asarray(rgb, np.float32) / 255.0
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return np.cbrt(np.maximum(c @ _TO_LMS.T, 0.0)) @ _TO_LAB.T


def shown(ok):
    """Oklab to 0..255 display colours; one past what a screen can show loses strength, never light."""
    out = np.empty(ok.shape, np.float32)
    left, k = np.ones(ok.shape[:-1], bool), 1.0
    for _ in range(8):
        lms = (ok[left] * np.array([1.0, k, k], np.float32)) @ np.linalg.inv(_TO_LAB).T.astype(np.float32)
        c = (lms ** 3) @ np.linalg.inv(_TO_LMS).T.astype(np.float32)
        out[left] = c
        past = ((c < -0.002) | (c > 1.002)).any(-1)
        now = np.zeros_like(left)
        now[left] = past
        left, k = now, k * 0.85
        if not left.any():
            break
    c = np.clip(out, 0.0, 1.0)
    return np.clip(np.round(np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055) * 255.0), 0, 255).astype(np.uint8)


def ramp(lo, hi, v):
    t = np.clip((v - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


class Picture:
    """An original's picture being mended: `L` its light, `ab` its colour (Oklab), and where on the body each texel lies (`at`, the body one high)."""

    def __init__(self, piece, rgb):
        ok = lab(rgb)
        self.piece, self.L, self.ab, self._at = piece, ok[..., 0], ok[..., 1:], None

    @property
    def strength(self):
        return np.hypot(self.ab[..., 0], self.ab[..., 1])

    def hue(self, about, wide):
        """How far each texel is of the hue `about` (degrees; 0 rose, 90 yellow, 145 green, 260 blue), to nothing `wide` degrees off; grey has none."""
        h = np.degrees(np.arctan2(self.ab[..., 1], self.ab[..., 0]))
        return (1.0 - ramp(wide * 0.6, wide, np.abs((h - about + 180.0) % 360.0 - 180.0))) * ramp(0.008, 0.022, self.strength)

    @property
    def at(self):
        """(points, the ways they face) for each texel, (h, w, 3) both."""
        if self._at is None:
            self._at = _places(self.piece, self.L.shape)
        return self._at

    def dye(self, colour, pull=1.0, where=1.0, least=0.0):
        """Turned `pull` of the way to `colour` (0..255 display): its hue, and its strength as far as each texel's own light bears it (`least` of it in the dark)."""
        t = lab(np.asarray(colour, np.float32))
        bears = np.clip(self.L / max(float(t[0]), 1e-3), least, 1.35)
        k = np.asarray(pull * np.asarray(where), np.float32)
        k = k[..., None] if k.ndim else k
        self.ab = self.ab + (t[1:] * bears[..., None] - self.ab) * k
        return self

    def light(self, by, where=1.0, about=None):
        """Its light `by` times as strong; `about`: and what is brighter than that keeps more of it, so that its gleams stay."""
        by = np.asarray(by, np.float32)
        if about is not None:
            by = by + (1.0 - by) * ramp(about, about + 0.28, self.L)
        self.L = self.L * (1.0 + (by - 1.0) * where)
        return self

    def evened(self, to, share=0.8, where=1.0, wide=0.04, most=3.0):
        """Its light brought `share` of the way to `to` where the body about a place (`wide` of its height) is darker or lighter than that: a shade painted into
        it, or a place the generator thought hidden. What is finer than that stands as it was."""
        q, much = self.at[0], np.broadcast_to(np.asarray(where, np.float32), self.L.shape)
        low = q.reshape(-1, 3).min(0)
        at = (q - low) / (wide / 2.0)
        cell = np.round(at).astype(np.int64)
        size = cell.reshape(-1, 3).max(0) + 1
        flat = np.ravel_multi_index(cell.reshape(-1, 3).T, size)
        light, count = (gaussian_filter(np.bincount(flat, v.ravel(), size.prod()).reshape(size), 1.0) for v in (self.L * much, much))
        mean = map_coordinates(light / np.maximum(count, 1e-6), at.reshape(-1, 3).T, order=1, mode='nearest').reshape(self.L.shape)
        self.L = self.L * (1.0 + (np.clip((to / np.maximum(mean, 1e-3)) ** share, 1.0 / most, most) - 1.0) * much)
        return self

    def rgb(self):
        return shown(np.concatenate([self.L[..., None], self.ab], -1))


def _places(piece, shape):
    """Where on the body (one high, v down) each texel of its picture lies, and which way it faces: told by many spots on every triangle, the gaps by the nearest."""
    d = np.load(os.path.join(HERE, 'build', source_of(piece), 'body.npz'))
    P, T, UV = d['P'].astype(np.float32) / float(d['P'][:, 1].max()), d['T'], d['UV'].astype(np.float32)
    uv = UV[T] if UV.shape[0] != len(T) or UV.ndim == 2 else UV
    tri = P[T]
    N = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
    e, f = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]
    texels = np.abs(e[:, 0] * f[:, 1] - e[:, 1] * f[:, 0]) * 0.5 * PLACES * PLACES
    r = np.random.default_rng(5)
    many = np.clip(np.ceil(texels * 2.5).astype(int), 1, 4000)
    who = np.repeat(np.arange(len(T)), many)
    a, b = r.random(len(who), np.float32), r.random(len(who), np.float32)
    a, b = np.where(a + b > 1, 1 - a, a), np.where(a + b > 1, 1 - b, b)
    w = np.stack([1 - a - b, a, b], 1)[..., None]
    p, t = (tri[who] * w).sum(1), (uv[who] * w).sum(1)
    x, y = np.clip((t[:, 0] * PLACES).astype(int), 0, PLACES - 1), np.clip(((1 - t[:, 1]) * PLACES).astype(int), 0, PLACES - 1)
    at, way, on = np.zeros((PLACES, PLACES, 3), np.float32), np.zeros((PLACES, PLACES, 3), np.float32), np.zeros((PLACES, PLACES), bool)
    at[y, x], way[y, x], on[y, x] = p, N[who], True
    near = distance_transform_edt(~on, return_distances=False, return_indices=True)
    out = []
    for m in (at[tuple(near)], way[tuple(near)]):
        out.append(np.stack([np.asarray(Image.fromarray(m[..., k]).resize((shape[1], shape[0]), Image.BILINEAR)) for k in range(3)], -1))
    return tuple(out)


# --- the cases ---------------------------------------------------------------------------------------------------------------------------------------------

def _black_man(p):
    """“a tall, lean man of dead black colouration ... a shapeless robe of some heavy black fabric” (The Dreams in the Witch House). It came olive."""
    p.dye((40, 40, 42), 1.0).light(0.72, about=0.48)


def _charles(p):
    """“his hands, long, claw-like, and gnarled, were of such a deathly, marble-like whiteness as I have never elsewhere seen in man” (The Alchemist)."""
    flesh = p.hue(45, 48) * ramp(0.40, 0.55, p.L) * ramp(0.018, 0.035, p.strength)
    p.dye((214, 217, 220), 0.92, flesh).light(1.10, flesh)


def _deep_one(p):
    """“their predominant colour was a greyish-green, though they had white bellies” (The Shadow over Innsmouth). It came slate blue; its gills stay red."""
    q, n = p.at
    red = p.hue(25, 40) * ramp(0.05, 0.09, p.strength)
    belly = ramp(0.35, 0.75, n[..., 2]) * (1.0 - ramp(0.075, 0.12, np.abs(q[..., 0]))) * ramp(0.42, 0.50, q[..., 1]) * (1.0 - ramp(0.80, 0.84, q[..., 1]))
    p.dye((110, 122, 93), 0.78, (1.0 - red) * (1.0 - belly))
    p.dye((204, 204, 186), 0.60, belly * (1.0 - red)).light(1.12, belly * (1.0 - red))


def _great_one(p):
    """Her gown is "pale grey-white, going to a dusk violet at its hem", as the vapours are they dance in (docs/creature_models/great_ones.md): it came brown
    there with dust. The gold of its border stays gold."""
    q, _ = p.at
    gold = p.hue(80, 40) * ramp(0.050, 0.064, p.strength)
    foot = ramp(0.034, 0.024, q[..., 1]) * ramp(0.075, 0.066, np.abs(q[..., 0]))
    down = ramp(0.50, 0.02, q[..., 1]) * ramp(0.158, 0.146, np.abs(q[..., 0])) * (1.0 - gold) * (1.0 - foot)
    p.dye((112, 100, 136), 0.80, down).light(0.90, down)


def _great_mantle(p):
    q, _ = p.at
    down = ramp(0.45, 0.04, q[..., 1])
    p.dye((112, 100, 136), 0.80, down).light(0.85, down)


def _great_sash(p):
    """The sash's two hanging ends were cut from the mantle's cloth; they are of the girdle's dull gold."""
    p.dye((150, 120, 74), 1.0).light(0.74)


def _great_head(p):
    """Her hair is "all but black"; it came grey behind."""
    hair = ramp(0.020, 0.013, p.strength) * ramp(0.68, 0.56, p.L)
    p.light(0.52, hair, about=0.50)


def _rhan(p):
    """“Near black, wet, blue in the lights and brown in the shadows” (docs/creature_models/rhan_tegoth.md): the limbs and the locks came ultramarine."""
    blue = p.hue(262, 70)
    p.ab = p.ab * (1.0 - 0.55 * blue)[..., None]
    p.dye((46, 36, 31), 0.75, blue * ramp(0.36, 0.20, p.L), least=0.6)


def _rhan_hide(p):
    """What he feeds on is "riddled with a million punctures" (The Horror in the Museum); the hide came whole."""
    q, _ = p.at
    r = np.random.default_rng(11)
    holes = np.stack([r.uniform(-0.38, 0.38, 900), r.uniform(0.0, 1.0, 900)], 1)
    size = 0.0026 + 0.0075 * r.random(len(holes)) ** 2.2
    near, k = cKDTree(holes).query(q[..., :2].reshape(-1, 2).astype(np.float32), workers=-1)
    near, k = near.reshape(p.L.shape), k.reshape(p.L.shape)
    ragged = near / size[k] + 0.35 * (p.L - gaussian_filter(p.L, 6)) / 0.05
    p.dye((112, 74, 52), 0.55, ramp(2.6, 1.0, ragged)).light(0.78, ramp(2.3, 1.0, ragged))  # (stained about each,
    p.dye((40, 20, 16), 0.95, ramp(1.12, 0.88, ragged), least=1.0).light(0.22, ramp(1.12, 0.88, ragged))  # and dark in it)


def _black(by, strong):
    """A black thing that came grey or blue: its light `by` times as strong but for its gleams, its colour `strong` times."""
    def mend(p):
        p.ab = p.ab * strong
        p.light(by, about=0.52)
    return mend


def _night_gaunt(p):
    """“shocking and uncouth black beings with smooth, oily, whale-like surfaces” (The Dream-Quest of Unknown Kadath): its back and its tail came pale grey."""
    p.evened(0.27, 0.55, wide=0.05)
    _black(0.86, 0.9)(p)


def _priest_hide(p):
    """“one of the greyish-white paws” (The Dream-Quest of Unknown Kadath): the paws came dark, the breast brown, and what the generator hid under a veil that
    is not worn here all but black."""
    q, _ = p.at
    hide = ramp(0.060, 0.045, p.strength) * ramp(0.19, 0.23, q[..., 1])
    p.evened(0.62, 0.85, hide).dye((196, 194, 182), 0.80, hide)


def _cthulhu(p):
    """“the green, sticky spawn of the stars”, “its gelatinous green immensity” (The Call of Cthulhu): it came grey, and dull. Its weed stays yellow."""
    weed = p.hue(95, 45) * ramp(0.034, 0.050, p.strength)
    p.dye((86, 112, 78), 0.72, 1.0 - weed)
    p.L = np.maximum(0.40 + (p.L - 0.385) * 1.42, 0.35 * p.L)


def _cone(p):
    """“enormous, iridescent cones” (The Shadow Out of Time): the blue, the olive and the violet it has in its folds, each stronger."""
    mean = p.ab.mean((0, 1))
    p.ab = mean + (p.ab - mean) * 2.3


def _gyaa(p):
    """“great floundering white things, with black fur on their backs” (The Mound): the black came on the neck alone, and runs on down the spine in tufts."""
    q, n = p.at
    x, y, z = (q[..., k] * 1.65 for k in range(3))  # (metres on the creature)
    r = np.random.default_rng(7)
    hairs = np.stack([(z + 0.30 * (1.45 - y)) * 170.0, (1.45 - y) * 9.0 + 6.0 * np.sign(x)], 0)
    streak = map_coordinates(gaussian_filter(r.random((512, 512)), (0.7, 0.9), mode='wrap'), hairs, order=1, mode='grid-wrap')
    streak = (streak - streak.mean()) / streak.std()
    tufts = 0.05 * np.sin(z * 23.0 + 1.3) * np.sin(x * 17.0 + z * 7.0) + 0.03 * np.sin(z * 51.0 + x * 31.0) + 0.035 * streak
    low = 1.18 + 0.1 * ramp(0.1, -0.6, z) + tufts
    fur = ramp(-1.0, -0.85, z) * ramp(0.72, 0.6, z) * ramp(low - 0.02, low + 0.03, y) * ramp(0.42, 0.30, np.abs(x)) * ramp(0.45, 0.55, p.L)
    p.ab = p.ab * (1.0 - fur)[..., None]
    p.L = p.L + (0.245 + 0.045 * streak + 0.10 * (p.L - gaussian_filter(p.L, 9)) - p.L) * fur


MENDED = {
    'black_man': _black_man,
    'cthulhu': _cthulhu,
    'charles_le_sorcier': _charles,
    'deep_one': _deep_one,
    'great_ones': _great_one,
    'great_ones_head': _great_head,
    'great_ones_mantle': _great_mantle,
    'great_ones_sash': _great_sash,
    'gyaa_yothn': _gyaa,
    'high_priest_eldritch': _priest_hide,
    'night_gaunt': _night_gaunt,
    'rhan_hide': _rhan_hide,
    'rhan_limb': _rhan,
    'rhan_lock': _rhan,
    'thousand_young': _black(0.76, 0.65),  # “The Black Goat of the Woods with a Thousand Young!” (The Whisperer in Darkness)
    'yithian_cone': _cone,
}
COPIES = {'great_ones_sash': 'great_ones_mantle'}


def source_of(piece):
    """The folder of the original a picture is made of."""
    return COPIES.get(piece, piece)


def mended(piece, rgb):
    """The picture of `piece` as it is worn, of the one that came with it."""
    if piece not in MENDED:
        return rgb
    p = Picture(piece, rgb)
    MENDED[piece](p)
    return p.rgb()


if __name__ == '__main__':
    import argparse

    import wear_sheet
    ap = argparse.ArgumentParser()
    ap.add_argument('pieces', nargs='+')
    ap.add_argument('--show', help='the pictures as they came over what they are now, small')
    a = ap.parse_args()
    rows = []
    for piece in a.pieces:
        now = wear_sheet.original(piece)
        for f in sorted(os.listdir(wear_sheet.TEXTURES)):
            stem = f[:-4]
            if stem == piece or (stem.startswith(piece + '_') and stem[len(piece) + 1:].isdigit()):
                wear_sheet.shipped(piece, wear_sheet.FULL if stem == piece else int(stem[len(piece) + 1:]))
                print(stem)
        rows.append([Image.open(wear_sheet.downloaded(piece)).convert('RGB').resize((640, 640), Image.LANCZOS), Image.fromarray(now).resize((640, 640), Image.LANCZOS)])
    if a.show:
        out = Image.new('RGB', (640 * len(rows), 1280))
        for k, (was, now) in enumerate(rows):
            out.paste(was, (640 * k, 0))
            out.paste(now, (640 * k, 640))
        out.save(a.show)
