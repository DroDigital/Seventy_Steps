"""
Where a creature's original would be drawn out over it, its own hide laid on instead (tools/creatures/wear.py, wear_anew.py). A generated body is bent, filled out
and lengthened on its way to being a creature: the ape's elbow became the middle of the gug's “great black-furred arm”, and a hand's breadth of its fur was
carried over a yard of it. Every texel there had the colour the original has at that spot, and what one saw were streaks. A `Pelt` says what such a place is
covered with: a piece of the same picture where it is whole (wear_swatch.py says how a piece is named), as large as it is where it was generated, in laps as a
furrier lays skins, its hair running the `way` the body's does there. In the large the light and the colour stay what they are about the place.

A creature names its pelts in its `<id>_wear.py`, on the body its `laid()` returns: `body.laid.pelts = [Pelt(...)]`.
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import wear_retouch
from wear_retouch import lab, ramp, shown

DRAWN = 1.5, 2.4  # how many times as long as it is wide a stretch of the original may lie before the pelt is seen through it, and before the pelt is all there is
ABOUT = 0.05  # of a creature's height: how far about a place its light and its colour in the large are taken from
FAINT = 0.04  # how much of them what is drawn out itself may say, where nothing whole lies near
WITHIN = np.array([[1, 1, 1], [3, 1, 1], [1, 3, 1], [1, 1, 3]], float) / np.array([[3], [5], [5], [5]])  # (where in a triangle it is asked)
NEAR = 0.01  # and how far about a place its own colour, to tell what it is skin of
LIGHT, MATTER = 0.3, 600  # (texels to the height of the pelt's body: enough to tell its colour)
MOST = 0.25  # a triangle with so much of the pelt on it has a picture of its own


def drawn_out(look, ways, per):
    """How many times as far as it should a step on the body goes before it has crossed what it would have crossed on the original, the way that is worst.
    `look`: a wear_source.Look; `per`: what of its texture's side each original takes to the metre."""
    a = np.where(np.abs(ways[:, 1:2]) < 0.9, [[0.0, 1.0, 0.0]], [[1.0, 0.0, 0.0]])
    u = np.cross(ways, a)
    u /= np.maximum(np.linalg.norm(u, axis=1, keepdims=True), 1e-12)
    run = np.einsum('nij,nkj->nik', look.map, np.stack([u, np.cross(ways, u)], 1))
    least = np.linalg.svd(run, compute_uv=False)[:, 1]
    return np.where(look.source < 0, 1.0, np.asarray(per)[look.source] / np.maximum(least, 1e-9))


class Pelt:
    """`of`: the numbers of the originals it is laid over where they are drawn out, and `all_of` those it is laid over wherever they lie (what the repository's
    code filled out, which was never generated); `kind`: the piece (wear_swatch.py), `tall` how high, in metres, the body that piece is from stands on the
    creature; `way`: (places, the ways they face) -> which way the hair runs; `wide`: how far a lap reaches from its middle, in metres; `where`: (places, the
    ways they face) -> how much of it may lie there, 0..1; `kin`: how far the skin's own colour there may be from the pelt's (Oklab, its light counting for
    LIGHT of itself) for it to be laid: hide on hide, and not on what is drawn out of a sucker, a gill or a white belly beside it."""

    def __init__(self, kind, tall, way, wide, of=(), all_of=(), even=0.5, seed=0, where=None, kin=None):
        self.kind, self.tall, self.way, self.wide, self.even, self.seed = kind, tall, way, wide, even, seed
        self.of, self.all_of, self.where, self.kin = tuple(of), tuple(all_of), where, kin

    def much(self, look, pos, ways, per):
        """How much of it lies on each of the places `pos`, 0..1."""
        out = ramp(*DRAWN, drawn_out(look, ways, per)) * np.isin(look.source, self.of)
        out = np.where(np.isin(look.source, self.all_of), 1.0, out)
        return (out if self.where is None else out * self.where(pos, ways)).astype(np.float32)

    def _akin(self, own, pos, height):
        """How much each place is, in its colour, of the same hide as the pelt, 0..1."""
        import wear_swatch

        what, wide = wear_swatch.matter(*self.kind, tall=MATTER), NEAR * height
        _, cell, count = np.unique(np.round(pos / wide).astype(np.int64), axis=0, return_inverse=True, return_counts=True)
        mean = lambda v: np.stack([np.bincount(cell.reshape(-1), v[:, k]) for k in range(3)], 1) / count[:, None]  # noqa: E731
        far, near = cKDTree(mean(pos)).query(pos, k=min(8, len(count)), workers=-1)
        share = np.exp(-((far / wide) ** 2)).reshape(len(pos), -1, 1)
        colour = (mean(own)[near.reshape(len(pos), -1)] * share).sum(1) / np.maximum(share.sum(1), 1e-9)
        off = lambda v: np.linalg.norm((v - what.ok[what.on].mean(0)) * [LIGHT, 1.0, 1.0], axis=1)  # noqa: E731
        return (1.0 - ramp(self.kin, 1.5 * self.kin, off(colour))) * (1.0 - ramp(1.5 * self.kin, 2.5 * self.kin, off(own)))  # (itself, and what is about it)

    def over(self, ink, much, pos, ways, per, height):
        """`ink` (n, 3; 0..255), the colours of the places `pos` of a picture of `per` texels to the metre, with the pelt laid over them, as `much` of it as is said."""
        import wear_swatch  # (which reads pictures as wear_anew.py does, and that lays pelts)

        own, q = lab(ink), pos.astype(np.float32)
        akin = np.ones(len(ink)) if self.kin is None else self._akin(own, q, height)
        much = (much * akin).astype(np.float32)
        on = much > 0.0
        if not on.any():
            return ink
        skin = wear_retouch._Skin(pos[None], ways[None], on[None], per)
        laps = lab(wear_swatch.laid(skin, self.kind, self.tall, self.way, seed=self.seed, wide=self.wide, even=self.even)[0][on] * 255.0)
        large = lambda v, w: np.stack([wear_retouch.Picture._meaned(v[:, k], w, q, ABOUT * height) for k in range(3)], 1)  # noqa: E731
        every = np.zeros_like(own)
        every[on] = laps
        laps = laps + (large(own, (1.0 - (1.0 - FAINT) * much) * akin) - large(every, on + 1e-6))[on]
        out = ink.copy()
        out[on] = shown(own[on] + (laps - own[on]) * much[on, None])
        return out


def under(laid, pos, ways, whose):
    """The number of the original each triangle (corners `pos`, the ways they face, which original it is asked of) is of, if a pelt lies over as much of it as
    gives it a picture of its own; -1 for the others."""
    out = np.full(len(pos), -1)
    if not laid.pelts or not len(pos):
        return out
    per = [s.per for s in laid.sources]
    q, n = (np.einsum('sc,tcd->tsd', WITHIN, v).reshape(-1, 3) for v in (pos, ways))
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    look = laid.look(q, n, np.repeat(whose, len(WITHIN)))
    for pelt in laid.pelts:
        much = pelt.much(look, q, n, per).reshape(-1, len(WITHIN)).mean(1)
        some = (much > MOST) & (look.source.reshape(-1, len(WITHIN))[:, 0] >= 0)
        out[some] = look.source.reshape(-1, len(WITHIN))[some, 0]
    return out
