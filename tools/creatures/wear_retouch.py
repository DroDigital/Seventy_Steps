"""
What is mended of a generator's picture before a creature wears it (tools/creatures/wear.py). An original is worn as it came unless it says something the
tale denies: a Deep One blue where it is "a greyish-green", a scar over the wrong eye, eyes on a beast that has none. There the colour is
turned and the light is let be, or a place is laid over with the body's own skin from beside it: every other wrinkle, stain and gleam stays where and as
strong as the generator put it. It is done on the picture itself, at its full size. What is done to which picture, and the words of the tale it answers to,
is in mends/<creature>.py (docs/CREATURE_MODELS.md §6; public/creatures/models/CREDITS.md names them): `MENDED`, a picture's name to a function that is given
its `Picture`; and `COPIES`, a second picture made of one original, for a part that was cut from the same cloth and dyed another colour.

    python3 -I tools/creatures/wear_retouch.py <piece> [...] [--show out.png]      writes the mended pictures again at the sizes the game holds them in, and
                                                                                   says which creatures are to be dressed again (wear.py) and why
"""

from __future__ import annotations

import glob
import importlib
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path[:0] = [HERE]

import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402
from scipy.ndimage import binary_closing, binary_erosion, distance_transform_edt, gaussian_filter, map_coordinates  # noqa: E402
from scipy.sparse import coo_matrix, diags  # noqa: E402
from scipy.sparse.linalg import spsolve  # noqa: E402
from scipy.spatial import cKDTree  # noqa: E402

import originals  # noqa: E402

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
        return self._at[:2]

    @property
    def laid(self):
        """Which texels lie on the body: not those between the islands of the picture, which are told the place of the nearest edge and may be of any colour."""
        return self.at and self._at[2]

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
        mean = self._meaned(self.L, much, q, wide)
        self.L = self.L * (1.0 + (np.clip((to / np.maximum(mean, 1e-3)) ** share, 1.0 / most, most) - 1.0) * much)
        return self

    def grain(self, wide=0.03):
        """How much fine light and dark there is about each place (`wide` of the body's height), against the body's own usual: 1 there, well under a half where the
        generator saw nothing for a limb that stood before it, and smeared its colours over (an armpit, a flank behind the arm, the inside of a thigh)."""
        fine = np.abs(self.L - gaussian_filter(self.L, 2.5)) / np.maximum(gaussian_filter(self.L, 12.0), 0.05)
        q, much = self.at[0], self.laid.astype(np.float32)
        fine = self._meaned(fine, much, q, wide)
        return fine / np.median(fine[self.laid])

    def plain(self, wide=0.012):
        """As `grain`, but from texel to texel, and only between such as lie side by side on the body too: so that a plate of one colour, which the generator laid
        where it knew of nothing (each an island of its own, no larger than a hand), is told by what is on it and not by the edge about it."""
        q, much, far = self.at[0], self.laid.astype(np.float32), 3.0 / _density(self.piece, self.L.shape)
        step, near = np.zeros_like(self.L), np.zeros_like(self.L)
        for of, to in (((slice(None), slice(1, None)), (slice(None), slice(None, -1))), ((slice(1, None), slice(None)), (slice(None, -1), slice(None)))):
            both = (np.linalg.norm(q[of] - q[to], axis=-1) < far) * much[of] * much[to]
            by = both * np.abs(self.L[of] - self.L[to]) / np.maximum(self.L[of] + self.L[to], 0.05)
            for side in (of, to):
                step[side] += by
                near[side] += both
        step = self._meaned(step / np.maximum(near, 1e-6), np.minimum(near, 1.0) + 1e-5, q, wide)
        return step / np.median(step[self.laid])

    def about(self, of, wide=0.06):
        """The colour of the body about each place (`wide` of its height), of those texels that `of` says (0..1)."""
        q, much = self.at[0], np.asarray(of, np.float32) * self.laid + 1e-4
        return np.stack([self._meaned(self.ab[..., k], much, q, wide) for k in (0, 1)], -1)

    @staticmethod
    def _meaned(v, much, q, wide):
        """The mean of `v` over the body about each place, `wide` of its height across, each texel counting for as `much` as is said."""
        low = q.reshape(-1, 3).min(0)
        at = (q - low) / (wide / 2.0)
        cell = np.round(at).astype(np.int64)
        size = cell.reshape(-1, 3).max(0) + 1
        flat = np.ravel_multi_index(cell.reshape(-1, 3).T, size)
        all_, count = (gaussian_filter(np.bincount(flat, w.ravel(), size.prod()).reshape(size), 1.0) for w in (v * much, much))
        return map_coordinates(all_ / np.maximum(count, 1e-6), at.reshape(-1, 3).T, order=1, mode='nearest').reshape(v.shape)

    def blackened(self, by, strong):
        """A black thing that came grey or blue: its light `by` times as strong but for its gleams, its colour `strong` times."""
        self.ab = self.ab * strong
        return self.light(by, about=0.52)

    def taken(self, where, place, fine=0.0):
        """What is set in `where` (0..1) as it is at another place of the body: `place`, a function of the points and the ways they face there (n, 3 both), gives
        the point and the way for each. A scar put over the wrong eye, a good eye laid over a spoilt one. `fine`: only what is finer than that share of the
        body's height is taken, against what is about it (a pore, a wrinkle); its light and its colour in the large stay."""
        on = np.asarray(where) > 0.004
        at, much = np.flatnonzero(on), np.asarray(where, np.float32)[on][:, None]
        for flat, took in zip(self._bands(), self._there(on, place, fine)):
            flat[at] += (took if fine else took - flat[at]) * much
        return self

    def covered(self, on, kind, way, **how):
        """A piece of a generator's picture laid over the places `on` as a furrier lays skins, its hair the `way` theirs runs (wear_swatch.py `laid`, the body one
        high): the light and the colour of it at each texel (elsewhere, and between the picture's islands, those of the nearest), to be drawn from as the mend sees
        fit (`over`). A pelt that came on the neck alone carried on down the back."""
        import wear_swatch
        seen = self.at
        body = _Skin(seen[0], seen[1], np.asarray(on) & self._at[2], _density(self.piece, self.L.shape))
        own = self.rgb() if kind[0] == self.piece else None  # (of itself: as it is by now)
        ok = lab(wear_swatch.laid(body, kind, how.pop('size', 1.0), way, ink=own, **how) * 255.0)
        ok = ok[tuple(distance_transform_edt(~body.mask, return_distances=False, return_indices=True))]
        return ok[..., 0], ok[..., 1:]

    def over(self, light, colour, where):
        """Another light and colour laid over it, `where` (0..1)."""
        much = np.asarray(where, np.float32)
        self.L = self.L + (light - self.L) * much
        self.ab = self.ab + (colour - self.ab) * much[..., None]
        return self

    def eye(self, middle, nose, opened, iris, white, pale, clear=1.0):
        """An eye painted under the lids that are there, where the generator left a blank or a smear: seen from ahead, its middle (across and up, the body one
        high), which way the nose lies (1 or -1), how far the lids stand open about it (to a side, up, down), how wide the iris and the pupil are, the colours of
        the ball and of the iris; `clear`: 1 for a black pupil and a sharp light in it, less for one that is filmed over. Returns where it lies (0..1)."""
        q, n = self.at
        ball_, iris_ = lab(np.array(white, np.float32)), lab(np.array(pale, np.float32))
        face = (q[..., 2] > 0.030) & (n[..., 2] > 0.0)
        dx, dy = q[..., 0] - middle[0], q[..., 1] - middle[1]
        out = np.abs(dx) / opened[0]
        arc = np.sqrt(np.clip(1.0 - out ** 2, 0.0, 1.0))  # (an almond, its lower lid flatter toward the nose)
        up, low = opened[1] * arc, opened[2] * arc * (0.80 + 0.20 * ramp(-0.6, 0.6, dx * nose / -opened[0]))
        far = np.where(dy > 0.0, dy / np.maximum(up, 1e-5), -dy / np.maximum(low, 1e-5))
        ring = np.hypot(dx, dy)
        on = face * (out < 1.0) * (1.0 - ramp(0.85, 1.05, far))
        ink = ball_ + (iris_ - ball_) * (1.0 - ramp(iris[0] * 0.88, iris[0] * 1.10, ring))[..., None]
        light = ink[..., 0] * (1.0 - 0.45 * ramp(-0.0010, 0.0020, dy)) * (1.0 - clear * ramp(iris[1] * 1.25, iris[1] * 0.75, ring))
        light = light * (1.0 - 0.40 * ramp(iris[0] * 0.65, iris[0], ring) * (ring < iris[0] * 1.08)) * (1.0 - 0.25 * ramp(0.5, 1.0, out))
        gleam = clear * ramp(0.0009, 0.0004, np.hypot(dx + 0.0010, dy - 0.0006))
        light = light + (0.95 - light) * gleam
        self.light(0.42, face * ramp(1.3, 1.0, out) * ramp(0.0011, 0.0004, np.abs(dy - up - 0.0004)))  # (the lashes, and the lower lid's edge)
        self.light(0.80, face * ramp(1.1, 0.8, out) * ramp(0.0010, 0.0003, np.abs(dy + low + 0.0004)))
        return self.over(light, ink[..., 1:] * (1.0 - gleam)[..., None], on) and on

    def _bands(self):
        """Its light and its colour, texel after texel: what is written in them is written in the picture."""
        return [band.reshape(-1, band.shape[-1]) for band in (self.L[..., None], self.ab)]

    def _there(self, on, place, fine):
        """The light and the colour of `place` for each texel of `on`; `fine`: only how far they are from what is about them."""
        q, n = self.at
        to, way = place(q[on], n[on])
        low, high = to.min(0) - 0.01, to.max(0) + 0.01
        near = np.flatnonzero((((q >= low) & (q <= high)).all(-1) & self.laid).ravel())
        points = np.concatenate([q.reshape(-1, 3)[near], 0.02 * n.reshape(-1, 3)[near]], 1)  # (of two skins that lie on one another, the one that faces as it does)
        _, k = cKDTree(points).query(np.concatenate([to, 0.02 * way], 1), workers=-1)
        return [flat[near[k]] - (self._about(flat, near[k], fine) if fine else 0.0) for flat in self._bands()]

    def _about(self, flat, some, wide):
        """The mean colour of the body about each of the texels `some`, as far as `wide` of its height."""
        q = self.at[0].reshape(-1, 3)
        every = np.flatnonzero(self.laid.ravel())[::13]
        d, k = cKDTree(q[every]).query(q[some], 48, workers=-1)
        by = np.exp(-(d / wide) ** 2) + 1e-6
        return (flat[every[k]] * by[..., None]).sum(1) / by.sum(1, keepdims=True)

    def healed(self, where, place, fine=0.012, broad=0.0):
        """What is set in `where` (0..1) laid over with skin: its light and colour in the large run on from the rim round about, and the grain of it (what is finer
        than `fine` of the height) is that of another place of the body (`place`: as `taken` has it). Eyes on a beast that has none, a navel, a seam. `broad`: a
        place wider than a few folds; it is drawn over as a skin is over a drum, from every side of the rim at once, in steps of that share of the height."""
        much = np.asarray(where, np.float32)
        on, q = much > 0.004, self.at[0]
        low, high = q[on].min(0) - 0.05, q[on].max(0) + 0.05
        near = ((q >= low) & (q <= high)).all(-1) & self.laid
        rim = np.flatnonzero((~on & near).ravel())[::7]
        at, bands, grain = np.flatnonzero(on), self._bands(), self._there(on, place, fine)
        if broad:
            over = np.split(self._drawn(np.concatenate(bands, 1), at, rim, broad), [1], 1)
        else:
            d, k = cKDTree(q.reshape(-1, 3)[rim]).query(q[on], min(160, len(rim)), workers=-1)
            by = 1.0 / np.maximum(d, 1e-4) ** 2
            over = [(flat[rim[k]] * by[..., None]).sum(1) / by.sum(1, keepdims=True) for flat in bands]
        for flat, now, fine_ in zip(bands, over, grain):
            flat[at] += (now + fine_ - flat[at]) * much[on][:, None]
        return self

    def _drawn(self, flat, at, rim, step):
        """The colours of the texels `rim` drawn over the body to the texels `at`: each place the mean of those next to it, `step` apart."""
        q = self.at[0].reshape(-1, 3)
        some = np.concatenate([rim, at[::7]])
        cell, who = np.unique(np.round(q[some] / step).astype(np.int32), axis=0, return_inverse=True)
        many = np.bincount(who.ravel())

        def mean(v, by=None):
            return np.stack([np.bincount(who.ravel(), v[:, c] * (1.0 if by is None else by), len(cell)) for c in range(v.shape[1])], 1)
        held = np.arange(len(some)) < len(rim)
        kept = np.bincount(who.ravel(), held, len(cell))
        points = mean(q[some]) / many[:, None]
        value = mean(flat[some], held) / np.maximum(kept, 1.0)[:, None]
        still = kept > 0.0
        d, k = cKDTree(points).query(points, 9)
        by = 1.0 / np.maximum(d[:, 1:], 0.2 * step)
        rows = np.repeat(np.arange(len(cell)), 8)
        links = coo_matrix((by.ravel(), (rows, k[:, 1:].ravel())), (len(cell),) * 2).tocsr()
        links = links + links.T
        a = (diags(np.asarray(links.sum(1)).ravel()) - links).tocsr()
        a = a + diags(np.full(len(cell), 1e-6))
        value[~still] = spsolve(a[~still][:, ~still].tocsc(), -(a[~still][:, still] @ value[still]) + 1e-6 * value[still].mean(0))
        d, k = cKDTree(points).query(q[at], 12, workers=-1)
        by = np.exp(-(d / step) ** 2) + 1e-9
        return ((value[k] * by[..., None]).sum(1) / by.sum(1, keepdims=True)).astype(np.float32)

    def ball(self, middle, wide, soft=0.3):
        """How far each texel lies in a ball about `middle` (the body one high), `wide` from it: 1 within, to nothing over its last `soft` share. `wide` may be three
        numbers: an egg."""
        d = np.linalg.norm((self.at[0] - np.asarray(middle, np.float32)) / np.asarray(wide, np.float32), axis=-1)
        return ramp(1.0, 1.0 - soft, d)

    def rgb(self):
        return shown(np.concatenate([self.L[..., None], self.ab], -1))


class _Skin:
    """What wear_swatch.py asks of a body it lays matter over: where each texel is, how it faces, which are wanted and how many there are to its height."""

    def __init__(self, pos, nrm, mask, density):
        self.pos, self.nrm, self.mask, self.density = pos, nrm, mask, density

    def stretch(self):
        return {'texels_per_metre': self.density}


def _density(piece, shape):
    """How many texels of its picture go to the height of a body, on the whole of it."""
    d = originals.body(source_of(piece))
    P, T, UV = d['P'].astype(float) / float(d['P'][:, 1].max()), d['T'], d['UV'].astype(float)
    uv = UV[T] if UV.shape[0] != len(T) or UV.ndim == 2 else UV
    e, f = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]
    skin = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1).sum()
    return float(np.sqrt(np.abs(e[:, 0] * f[:, 1] - e[:, 1] * f[:, 0]).sum() * shape[0] * shape[1] / skin))


def _places(piece, shape):
    """Where on the body (one high, v down) each texel of its picture lies, and which way it faces: told by many spots on every triangle, the gaps by the nearest;
    and which texels are no gap."""
    d = originals.body(source_of(piece))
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
    out[1] /= np.maximum(np.linalg.norm(out[1], axis=-1, keepdims=True), 1e-6)
    within = binary_erosion(binary_closing(on))
    if within.sum() < 0.4 * on.sum():
        within = on  # (a picture of mere shreds)
    out.append(np.asarray(Image.fromarray(within).resize((shape[1], shape[0]), Image.NEAREST)))
    return tuple(out)


MENDED, COPIES = {}, {}
for _path in sorted(glob.glob(os.path.join(HERE, 'mends', '[a-z]*.py'))) if __name__ != '__main__' else ():
    _said = importlib.import_module(f'mends.{os.path.basename(_path)[:-3]}')
    MENDED.update(_said.MENDED)
    COPIES.update(getattr(_said, 'COPIES', {}))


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


def wearers(piece):
    """Which of the game's models are to be dressed again for the mended picture of `piece` to be seen on the whole of them, and why ({model: why})."""
    import repaint
    import s7m
    import wear_bodies
    out = {}
    for path in sorted(glob.glob(os.path.join(repaint.MODELS, '*.s7m'))):
        with open(path, 'rb') as f:
            meta = s7m.unpack(f.read())[0]
        name, worn = os.path.basename(path)[:-4], [p['texture'] for p in meta.get('sheet', {}).get('pieces', [])]
        ends = [t[len(piece) + 1:] for t in worn if t.startswith(piece + '_')]
        own = piece in worn or any(e.isdigit() for e in ends)
        anew = (own or piece in wear_bodies.ANEW.get(name, ())) and any(t.startswith(f'{name}_laid') for t in worn)
        skins = [e for e in ends if e in {*meta['skins'], *(p['name'] for p in meta['pages'])}]
        if anew:
            out[name] = f'some of it, or all, lies in {name}_laid.jpg, which only a dressing makes'
        elif skins:
            out[name] = f'its other skin ({", ".join(skins)}) is a picture made from it'
        elif own:
            out[name] = 'its small page that stands in, and what was painted to match it, have the old colours'
        elif _matter(name, piece):
            out[name] = 'some of it is painted in matter that is taken from it (wear_swatch.py)'
    return out


def _matter(name, piece):
    """Whether the painter of `name`, or what its dressing is told, names `piece` as the matter of something."""
    for f in (f'{name}_paint.py', f'{name}_wear.py'):
        path = os.path.join(HERE, 'creatures', f)
        if os.path.exists(path):
            with open(path, encoding='utf-8') as text:
                if f"('{piece}', " in text.read():
                    return True
    return False


def main():
    import argparse

    import wear_sheet
    ap = argparse.ArgumentParser()
    ap.add_argument('pieces', nargs='+')
    ap.add_argument('--show', help='the pictures as they came over what they are now, small')
    a = ap.parse_args()
    rows = []
    for piece in a.pieces:
        now, written = wear_sheet.original(piece), []
        for f in sorted(os.listdir(wear_sheet.TEXTURES)):
            stem = f[:-4]
            if stem == piece or (stem.startswith(piece + '_') and stem[len(piece) + 1:].isdigit()):
                wear_sheet.shipped(piece, wear_sheet.FULL if stem == piece else int(stem[len(piece) + 1:]))
                written.append(f)
        print(f'{piece}: ' + (f'written again: {", ".join(written)}' if written else 'the game has no picture of it by itself: nothing is written'))
        for model, why in wearers(piece).items():
            print(f'    wear.py {model}: {why}')
        rows.append([Image.open(wear_sheet.downloaded(piece)).convert('RGB').resize((640, 640), Image.LANCZOS), Image.fromarray(now).resize((640, 640), Image.LANCZOS)])
    if a.show:
        out = Image.new('RGB', (640 * len(rows), 1280))
        for k, (was, now) in enumerate(rows):
            out.paste(was, (640 * k, 0))
            out.paste(now, (640 * k, 640))
        out.save(a.show)


if __name__ == '__main__':
    import wear_retouch
    wear_retouch.main()
