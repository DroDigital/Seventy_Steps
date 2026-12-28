"""
The sheet a creature's unwrap lies on when it wears the generator's own textures (tools/creatures/wear.py): each original whole, in a place of its own, and
over them the few patches that are not the generator's: what of the body the repository's code made, and what of it is lit of itself. The game puts it
together as the creature comes near (render/models/modelSheet.ts) from the pictures under public/creatures/textures; `composed` is the same thing here.
"""

from __future__ import annotations

import os

import numpy as np
from PIL import Image
from scipy.ndimage import find_objects, label

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
TEXTURES = os.path.join(ROOT, 'public', 'creatures', 'textures')
FULL = 2048  # the side the generator's textures have
MARGIN = 6  # texels kept clear round what a mesh uses, when a patch is laid in a part of an original no triangle lies on
WIDEST = 4096  # (every graphics card the game runs on takes a texture this wide)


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


def laid_out(sizes):
    """Where each original lies, and how large the sheet is: ((x, y) of each, (width, height))."""
    width = max(FULL, max(w for w, _ in sizes))
    at, height = rows(sizes, width)
    if height > WIDEST:
        width = WIDEST
        at, height = rows(sizes, width)
    return at, (width, height + -height % 4)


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


def rooms(used, sizes):
    """A place for each rectangle where nothing of `used` lies (texels no triangle takes, a margin about them), the largest first; None if one has none."""
    full = np.asarray(used, bool).copy()
    at = [None] * len(sizes)
    for i in sorted(range(len(sizes)), key=lambda i: -sizes[i][0] * sizes[i][1]):
        w, h = sizes[i][0] + 2 * MARGIN, sizes[i][1] + 2 * MARGIN
        if h > full.shape[0] or w > full.shape[1]:
            return None
        sums = np.pad(np.cumsum(np.cumsum(full, 0, dtype=np.int32), 1), ((1, 0), (1, 0)))
        spots = np.argwhere(sums[h:, w:] - sums[:-h, w:] - sums[h:, :-w] + sums[:-h, :-w] == 0)
        if not len(spots):
            return None
        y, x = spots[0]
        at[i] = (int(x + MARGIN), int(y + MARGIN))
        full[y:y + h, x:x + w] = True
    return at


class Sheet:
    """What is on the sheet: `pieces` ({texture, at, size}), `patches` ({at, rgba, skins}), and its `size` (w, h)."""

    def __init__(self, size, pieces):
        self.size, self.pieces, self.patches = tuple(size), pieces, []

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

    def composed(self, skin='base'):
        """The sheet as the game has it: (H, W, 4) bytes, rows top first, the last how far a texel is lit of itself."""
        out = np.zeros((self.size[1], self.size[0], 4), np.uint8)
        for p in self.pieces:
            if skin in p.get('skins', [skin]):
                (x, y), (w, h) = p['at'], p['size']
                out[y:y + h, x:x + w, :3] = np.asarray(picture(p['texture']))
        for p in self.patches:
            if skin in p.get('skins', [skin]):
                x, y = p['at']
                out[y:y + p['rgba'].shape[0], x:x + p['rgba'].shape[1]] = p['rgba']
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


def downloaded(piece):
    """The texture of `piece` as it came with it: a JPEG, but for a body or two that came with a PNG."""
    path = os.path.join(HERE, 'build', piece, 'original.jpg')
    return path if os.path.exists(path) else path[:-3] + 'png'


def original(piece):
    """The texture of `piece` as it was downloaded."""
    return np.asarray(Image.open(downloaded(piece)).convert('RGB'))


def shipped(piece, side=FULL):
    """The original of `piece` among the game's textures at `side` texels: its own bytes as they were downloaded, or, where a part seen small needs no more,
    the same picture smaller. The name it has there."""
    path = downloaded(piece)
    data, im = open(path, 'rb').read(), Image.open(path)
    whole = side >= im.size[0] and path.endswith('.jpg')
    name = piece if side >= im.size[0] else f'{piece}_{side}'
    os.makedirs(TEXTURES, exist_ok=True)
    out = os.path.join(TEXTURES, f'{name}.jpg')
    if not whole:
        im = im.convert('RGB')
        (im if side >= im.size[0] else im.resize((side, side), Image.LANCZOS)).save(out, quality=94, subsampling=0, optimize=True)
    elif not os.path.exists(out) or open(out, 'rb').read() != data:
        with open(out, 'wb') as f:
            f.write(data)
    _pictures.pop(name, None)
    return name
