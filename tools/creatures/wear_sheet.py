"""
The sheet a creature's unwrap lies on when it wears the generator's own textures (tools/creatures/wear.py): each original whole, in a place of its own, and
over them the few patches that are not the generator's: what of the body the repository's code made, and what of it is brightly lit of itself. What is only
faintly lit keeps the original's colours, and small maps say how far. The game puts it together as the creature comes near (render/models/modelSheet.ts)
from the pictures under public/creatures/textures; `composed` is the same thing here.
"""

from __future__ import annotations

import functools
import os

import numpy as np
from PIL import Image
from scipy.ndimage import find_objects, label

import originals
import wear_retouch

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
TEXTURES = os.path.join(ROOT, 'public', 'creatures', 'textures')
FULL = 2048  # the side the generator's textures have
MARGIN = 6  # texels kept clear round what a mesh uses, when a patch is laid in a part of an original no triangle lies on
WIDEST = 4096  # (every graphics card the game runs on takes a texture this wide)
GLOW = 4  # texels of a sheet, each way, to one of the maps that say how far it is lit
STEP = 128  # the widths a sheet is tried in
CELL = 4  # and the steps in which a patch is tried on it
PARTED = 48, 0.45  # texels a side of the least that a patch is cut into, and how much of one must be set for it to be left whole


def rows(sizes, width):
    """Rectangles laid side by side in rows, the tallest first: (each one's place, the height taken)."""
    order = sorted(range(len(sizes)), key=lambda i: (-sizes[i][1], -sizes[i][0]))
    at, x, y, tall = [None] * len(sizes), 0, 0, 0
    for i in order:
        w, h = sizes[i]
        if x + w > width:
            x, y, tall = 0, y + tall, 0
        at[i] = (x, y)
        x, tall = x + w, max(tall, h)
    return at, y + tall


def stacked(sizes, width):
    """Rectangles laid in a strip of `width` one after another, each as low as it goes and as far to the left: (each one's place, the height taken)."""
    line, at = [(0, 0)], []  # the skyline: where each step of it begins, and how low it is
    for w, h in sizes:
        best = None
        for i, (x, _) in enumerate(line):
            if x + w > width:
                break
            y = max(low for k, (start, low) in enumerate(line) if start < x + w and (line[k + 1][0] if k + 1 < len(line) else width) > x)
            if best is None or y < best[1]:
                best = (x, y)
        x, y = best
        at.append(best)
        after = [low for start, low in line if start <= x + w][-1]
        line = [s for s in line if s[0] < x] + [(x, y + h)] + ([(x + w, after)] if x + w < width else []) + [s for s in line if s[0] > x + w]
    return at, max(y + h for (_, y), (_, h) in zip(at, sizes))


def laid_out(sizes, free=None, below=None):
    """Where each original lies, and how large the sheet is: ((x, y) of each, (width, height)), the smallest that holds them and is no wider or higher than
    `WIDEST`; None if none does. `free`: one picture more, a function that says its size for a width it is asked to have; it lies last. `below`: how much height
    is to be left under them all, for the width they take."""
    best = None
    frees = [free(w) for w in range(STEP * 2, WIDEST + 1, STEP)] if free else [None]
    for width in range(-(-max([w for w, _ in sizes] + [STEP]) // STEP) * STEP, WIDEST + 1, STEP):
        under = below(width) if below else 0
        for more in frees:
            if more and (more[0] > width or more[1] > WIDEST):
                continue
            every = list(sizes) + ([more] if more else [])
            for by in (lambda s: (-s[1], -s[0]), lambda s: (-s[0], -s[1])):
                order = sorted(range(len(every)), key=lambda i: by(every[i]))
                spots, height = stacked([every[i] for i in order], width)
                height += -height % 4
                if height + under <= WIDEST and (best is None or (width * (height + under), max(width, height)) < best[0]):
                    best = ((width * (height + under), max(width, height)), [spots[order.index(i)] for i in range(len(every))], (width, height), more)
    return best and best[1:]


def under(sizes):
    """How much height rectangles take laid under a sheet, for the width it has (`laid_out`, `below`): more than there is where one of them is wider."""
    def tall(width):
        if max(w for w, _ in sizes) > width:
            return WIDEST + 1
        height = rows(sizes, width)[1]
        return height + -height % 4
    return tall


def beside(size, sizes):
    """Rectangles laid below a sheet of `size` that has no room for them, or to the right of it, whichever leaves it the smaller: (each one's place, its size
    now); None if there is no room there either."""
    (w, h), best = size, None
    for wide, below in [(w, True)] + [(v, False) for v in range(max(s[0] for s in sizes), WIDEST - w + 1, 32)]:
        if max(s[0] for s in sizes) > wide:
            continue
        spots, tall = rows(sizes, wide)
        now = (w, h + tall + -tall % 4) if below else (w + wide + -wide % 4, max(h, tall + -tall % 4))
        if max(now) <= WIDEST and (best is None or now[0] * now[1] < best[1][0] * best[1][1]):
            best = ([(x, y + h) if below else (x + w, y) for x, y in spots], now)
    return best


def boxes(mask, grow):
    """The rectangles about what is set in `mask` (rows top first), those that touch or lap made one: [(x, y, w, h)]."""
    h, w = mask.shape
    parts, _ = label(mask, np.ones((3, 3)))
    out = [(max(s[1].start - grow, 0), max(s[0].start - grow, 0), min(s[1].stop + grow, w), min(s[0].stop + grow, h)) for s in find_objects(parts)]
    while True:
        k, whole = 0, []
        for a in sorted(out):
            for i, b in enumerate(whole):
                if a[0] <= b[2] and b[0] <= a[2] and a[1] <= b[3] and b[1] <= a[3]:
                    whole[i] = (min(a[0], b[0]), min(a[1], b[1]), max(a[2], b[2]), max(a[3], b[3]))
                    k += 1
                    break
            else:
                whole.append(a)
        out = whole
        if not k:
            return [(a, b, c - a, d - b) for a, b, c, d in out]


def parted(mask, box):
    """A rectangle (x, y, w, h) about what is set in `mask`, cut into lesser ones, across its longer side where least is set, as long as most of it is empty."""
    x, y, w, h = box
    on = mask[y:y + h, x:x + w]
    ys, xs = np.flatnonzero(on.any(1)), np.flatnonzero(on.any(0))
    if not len(ys):
        return []
    (l, r), (t, b) = ((max(int(v[0]) - 2, 0), min(int(v[-1]) + 3, side)) for v, side in ((xs, w), (ys, h)))
    on, x, y, w, h = on[t:b, l:r], x + l, y + t, r - l, b - t
    if on.mean() > PARTED[1] or max(w, h) < 2 * PARTED[0]:
        return [(x, y, w, h)]
    across = on.sum(1 if h >= w else 0) + 0.02 * np.abs(np.arange(max(w, h)) - max(w, h) / 2)
    cut = PARTED[0] + int(np.argmin(across[PARTED[0]:len(across) - PARTED[0] + 1]))
    halves = ((x, y, w, cut), (x, y + cut, w, h - cut)) if h >= w else ((x, y, cut, h), (x + cut, y, w - cut, h))
    return [p for half in halves for p in parted(mask, half)]


def rooms(used, sizes):
    """A place for each rectangle where nothing of `used` lies (texels no triangle takes, a margin about them), the largest first; None if one has none.
    Looked for in steps of `CELL` texels."""
    high, wide = (v // CELL for v in np.shape(used))
    full = np.asarray(used, bool)[:high * CELL, :wide * CELL].reshape(high, CELL, wide, CELL).any((1, 3))
    at = [None] * len(sizes)
    for i in sorted(range(len(sizes)), key=lambda i: -sizes[i][0] * sizes[i][1]):
        w, h = (-(-(v + 2 * MARGIN) // CELL) for v in sizes[i])
        if h > high or w > wide:
            return None
        sums = np.pad(np.cumsum(np.cumsum(full, 0, dtype=np.int32), 1), ((1, 0), (1, 0)))
        spots = np.argwhere(sums[h:, w:] - sums[:-h, w:] - sums[h:, :-w] + sums[:-h, :-w] == 0)
        if not len(spots):
            return None
        y, x = spots[0]
        at[i] = (int(x * CELL + MARGIN), int(y * CELL + MARGIN))
        full[y:y + h, x:x + w] = True
    return at


class Sheet:
    """What is on the sheet: `pieces` ({texture, at, size}), `patches` ({at, rgba, skins}), `glows` ({at, size, lit, skins}: how far a place is lit of itself,
    a byte to `GLOW` texels each way), and its `size` (w, h)."""

    def __init__(self, size, pieces):
        self.size, self.pieces, self.patches, self.glows = tuple(size), pieces, [], []

    @classmethod
    def read(cls, meta, blob):
        """The sheet of a dressed model as its file has it."""
        def bytes_at(at, *shape):
            return np.frombuffer(blob, np.uint8, int(np.prod(shape)), at).reshape(shape)
        own = lambda p: {k: p[k] for k in ('at', 'size', 'skins') if k in p}  # noqa: E731
        sheet = cls(meta['sheet']['size'], meta['sheet']['pieces'])
        sheet.patches = [{**own(p), 'rgba': bytes_at(p['palette'], p['colours'], 4)[bytes_at(p['texels'], *p['size'][::-1])]} for p in meta['sheet'].get('patches', ())]
        sheet.glows = [{**own(g), 'lit': bytes_at(g['texels'], *g['cells'][::-1])} for g in meta['sheet'].get('glows', ())]
        return sheet

    def texels(self, piece, uv):
        """A place on an original (v up) as one on the sheet, in texels right and down."""
        p = self.pieces[piece]
        return np.stack([p['at'][0] + uv[..., 0] * p['size'][0], p['at'][1] + (1.0 - uv[..., 1]) * p['size'][1]], -1)

    def uv(self, at):
        """Texels right and down as the file has them: shares of the sheet, v up."""
        return np.stack([at[..., 0] / self.size[0], 1.0 - at[..., 1] / self.size[1]], -1)

    def patch(self, at, inks):
        """A patch laid for every skin, or one to each where they differ there."""
        skins = list(inks)
        if all(np.array_equal(inks[s], inks[skins[0]]) for s in skins):
            self.patches.append({'at': list(at), 'rgba': inks[skins[0]]})
        else:
            self.patches += [{'at': list(at), 'rgba': inks[s], 'skins': [s]} for s in skins]

    def glow(self, lit, skins):
        """Maps laid for `skins` ({skins: [...]}, or nothing for all) of how far the texels of the whole sheet are lit: `lit` (H, W) bytes."""
        h, w = lit.shape[0] // GLOW, lit.shape[1] // GLOW
        small = lit[:h * GLOW, :w * GLOW].reshape(h, GLOW, w, GLOW)
        mean, on = small.mean((1, 3)), small.max((1, 3)) > 5
        for x, y, bw, bh in boxes(on, 1) if on.any() else []:
            self.glows.append({'at': [x * GLOW, y * GLOW], 'size': [bw * GLOW, bh * GLOW], 'lit': np.round(mean[y:y + bh, x:x + bw]).astype(np.uint8), **skins})

    def composed(self, skin='base'):
        """The sheet as the game has it: (H, W, 4) bytes, rows top first, the last how far a texel is lit of itself. Where nothing lies it has the mean of what
        does, which no seam shows."""
        out, bare = np.zeros((self.size[1], self.size[0], 4), np.uint8), np.ones((self.size[1], self.size[0]), bool)
        for p in self.pieces:
            if skin in p.get('skins', [skin]):
                (x, y), (w, h) = p['at'], p['size']
                out[y:y + h, x:x + w, :3], bare[y:y + h, x:x + w] = np.asarray(picture(p['texture'])), False
        for p in self.patches:
            if skin in p.get('skins', [skin]):
                (x, y), (h, w) = p['at'], p['rgba'].shape[:2]
                out[y:y + h, x:x + w], bare[y:y + h, x:x + w] = p['rgba'], False
        if bare.any() and not bare.all():
            out[bare, :3] = np.round(out[::4, ::4, :3][~bare[::4, ::4]].mean(0))
        for g in self.glows:
            if skin in g.get('skins', [skin]):
                (x, y), (w, h) = g['at'], g['size']
                here = out[y:y + h, x:x + w, 3]
                np.maximum(here, np.asarray(Image.fromarray(g['lit']).resize((w, h), Image.BILINEAR)), out=here)
        return out


def shrunk(rgba, by):
    """A picture `by` times smaller, each texel the mean of those it stands for."""
    h, w = rgba.shape[0] // by * by, rgba.shape[1] // by * by
    return np.round(rgba[:h, :w].reshape(h // by, by, w // by, by, -1).astype(np.float32).mean((1, 3))).astype(np.uint8)


_pictures = {}


def picture(name):
    """One of the game's textures (kept)."""
    if name not in _pictures:
        _pictures[name] = Image.open(os.path.join(TEXTURES, f'{name}.jpg')).convert('RGB')
    return _pictures[name]


ELSEWHERE = {}  # the texture of a piece that is no creature's, by its name: where it is (tools/people/dress.py)


def downloaded(piece):
    """Where the texture of `piece` lies as it came with it."""
    return ELSEWHERE[piece] if piece in ELSEWHERE else originals.picture(wear_retouch.source_of(piece))


@functools.lru_cache(maxsize=6)
def original(piece):
    """The texture of `piece` as it is worn: as it was downloaded, but for the few that are mended (wear_retouch.py)."""
    return wear_retouch.mended(piece, np.asarray(Image.open(downloaded(piece)).convert('RGB')))


@functools.lru_cache(maxsize=12)
def gaps(piece):
    """How far each texel of it lies from what is of the body (wear_retouch.py), (h, w, 1); nothing of a piece that is no creature's."""
    return None if piece in ELSEWHERE else wear_retouch.gaps(piece)[..., None]


def shipped(piece, side=FULL):
    """The original of `piece` among the game's textures at `side` texels: its own bytes as they were downloaded; or, where a part seen small needs no more,
    the same picture smaller, and where it had to be mended, that. The name it has there."""
    path = downloaded(piece)
    data, im = open(path, 'rb').read(), Image.open(path)
    whole = side >= im.size[0] and path.endswith('.jpg') and piece not in wear_retouch.MENDED
    name = piece if side >= im.size[0] else f'{piece}_{side}'
    os.makedirs(TEXTURES, exist_ok=True)
    out = os.path.join(TEXTURES, f'{name}.jpg')
    if not whole:
        im = Image.fromarray(original(piece))
        (im if side >= im.size[0] else im.resize((side, side), Image.LANCZOS)).save(out, quality=95, subsampling=0, optimize=True)
    elif not os.path.exists(out) or open(out, 'rb').read() != data:
        with open(out, 'wb') as f:
            f.write(data)
    _pictures.pop(name, None)
    return name
