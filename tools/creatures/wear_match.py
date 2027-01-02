"""
What the repository's code made of a body, brought to the colours of what it joins (tools/creatures/wear.py). A tail, a lid or a root that was modelled in
code was painted to go with the page as it was baked, whose colours were not the original's; beside the original it would stand out. So where such a part is
of the flesh or the cloth it stands by, as its painter coloured both, it is turned by as much as that has turned; what is of a colour of its own (a blade,
a tooth, a jewel) is left as it is, and so is all that hangs on a creature's `HANDMADE` bones, of whatever colour: Simon Orne's sword was near enough to his
white hands, as the page had them, to be taken for flesh, and went pink with them.
"""

from __future__ import annotations

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt
from scipy.spatial import cKDTree

from wear_sheet import shrunk

ABOUT = 40  # triangles of the generator's a place is held against: the nearest
MOST = 2.6  # times over that a colour may be raised, or lowered
KIN = (0.035, 0.085)  # how far apart two colours' hues may be for one flesh, and from where they are two things
LIKE = (0.8, 1.5)  # and how far apart their light, in the logarithm


def _ramp(lo, hi, v):
    t = np.clip((v - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def _hue(c):
    return (c + 0.01) / (c + 0.01).sum(-1, keepdims=True)


def _luma(c):
    return c @ np.array([0.299, 0.587, 0.114])


def page(meta, blob, skin):
    """A skin's page as it was shipped: (S, S, 4), 0..1."""
    b, p = bytes(blob), next((p for p in meta['pages'] if p['name'] == skin), meta['pages'][0])
    ink = np.frombuffer(b, np.uint8, p['colours'] * 4, p['palette']).reshape(-1, 4)
    return ink[np.frombuffer(b, np.uint8, p['size'] ** 2, p['texels']).reshape(p['size'], p['size'])] / 255.0


class Match:
    """What the generator's part of a level was painted, and what it is now, triangle by triangle."""

    def __init__(self, meta, blob, skin, worn, places, sheet):
        theirs = np.flatnonzero(worn.source >= 0)
        self.none = not len(theirs)
        if self.none:
            return
        was, small = page(meta, blob, skin), shrunk(sheet, 4) / 255.0
        uv, at = worn.old[theirs].mean(1), places[theirs].mean(1) / 4
        size, (h, w) = len(was), small.shape[:2]
        self.was = was[np.clip(((1 - uv[:, 1]) * size).astype(int), 0, size - 1), np.clip((uv[:, 0] * size).astype(int), 0, size - 1), :3]
        self.now = small[np.clip(at[:, 1].astype(int), 0, h - 1), np.clip(at[:, 0].astype(int), 0, w - 1), :3]
        p = worn.pos[theirs]
        self.area = np.linalg.norm(np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]), axis=1)
        self.tree = cKDTree(p.mean(1))

    def about(self, points):
        """What the generator's triangles about each point were painted, and what they are now."""
        d, i = self.tree.query(points, k=min(ABOUT, self.tree.n))
        w = self.area[i] / (d + d[:, -1:] * 0.5 + 1e-6)
        w /= w.sum(1, keepdims=True)
        return (self.was[i] * w[..., None]).sum(1), (self.now[i] * w[..., None]).sum(1)

    def brought(self, ink, at, points, apart):
        """A patch's colours (h, w, 4 bytes) brought to what it stands by. `at` (T, 3, 2): its triangles, in its own texels; `points` (T, 3): where on the
        body each is; `apart` (T,): which of them are of no flesh and no cloth of the body's."""
        if self.none or apart.all():
            return ink
        h, w = ink.shape[:2]
        which = Image.new('I', (w, h), 0)
        draw = ImageDraw.Draw(which)
        for k, t in enumerate(at):
            draw.polygon([tuple(v) for v in t], fill=k + 1, outline=k + 1)
        which = np.asarray(which)
        near = distance_transform_edt(which == 0, return_distances=False, return_indices=True)
        which = which[tuple(near)] - 1
        was, now = self.about(points)
        turn = np.clip((now + 0.02) / (was + 0.02), 1.0 / MOST, MOST)[which]
        c, was = ink[..., :3] / 255.0, was[which]
        kin = 1.0 - _ramp(*KIN, np.linalg.norm(_hue(c) - _hue(was), axis=-1))
        kin = kin * (1.0 - _ramp(*LIKE, np.abs(np.log((_luma(c) + 0.03) / (_luma(was) + 0.03)))))
        kin = np.where((ink[..., 3] > 5) | apart[which], 0.0, kin)[..., None]  # (what is lit of itself is its own)
        return np.concatenate([np.clip(np.round(c * (1.0 + kin * (turn - 1.0)) * 255), 0, 255).astype(np.uint8), ink[..., 3:]], -1)
