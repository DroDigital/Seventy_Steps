"""
Where Bokrug's skin is cut to be laid on its page (mesh_alt.py asks a creature that has a `charted`; uv_charts.py lays each chart flat).
His back is all warts and spikes, and cut by the way its faces turn, as a smooth body is, it fell into hundreds of scraps. So it is cut by
where it lies: the trunk, the head, the jaw and the tail in two down his middle, under the fin and along the belly, where the eye seldom
goes, and the trunk across at the shoulders and the hips, so that no chart has a leg's hole in it (Blender gave such a one up); the mouth's
inside from the lips; each foot into its upper side and its sole; the fin and every strand of weed into their two sides.
"""

from __future__ import annotations

from functools import partial

import numpy as np

import bokrug_skin as skin
import bokrug_weed as weed
from bokrug_body import PARTS as SHELLS
from tube_dress import _project

ACROSS = (-1.62, 0.42)  # the hips' and the shoulders' middles, along him
UNDER = 1.30  # and, between them, the flank from the belly's sag
FREE = 8  # how many charts a part begins as at most: past these times the parts, the thin things' own labels


def _within(c, n):
    """Which triangles face the hollow of the mouth: a line down its middle, from the hinge out between the lips."""
    ahead = np.maximum(c[:, 2] - skin.HINGE[1], 0.0)
    middle = np.stack([np.zeros(len(c)), skin.HINGE[0] - 0.12 * ahead, c[:, 2]], 1)
    to = middle - c
    far = np.linalg.norm(to, axis=1)
    return (np.einsum('ij,ij->i', n, to) > 0.10 * far) & (far < 0.95) & (c[:, 2] > skin.HINGE[1] - 0.15)


def _over(c, which, side):
    """Which triangles lie on a leg's upper and outer side: over a surface that runs down it through its bones."""
    line = np.array(skin.LEGS[which][0]) * [side, 1.0, 1.0]
    ends = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
    s = np.clip(_project(line, c), 0.0, ends[-1])
    on = np.stack([np.interp(s, ends, line[:, k]) for k in range(3)], 1)
    flat = skin.smooth(0.55, 0.25, on[:, 1])[:, None]  # (a sole is under it; a shank's inside is toward him)
    up = flat * [0.0, 1.0, 0.0] + (1.0 - flat) * [side * 0.8, 0.6, 0.0]
    return np.einsum('ij,ij->i', c - on, up) > 0.0


def charted(names, points, tris, part):
    """A label for each triangle, from its part's own (`names`, the parts in order) on: the page's first charts."""
    of = skin.shells(points, tris)[tris[:, 0]]
    corner = points[tris]
    c = corner.mean(1)
    n = np.cross(corner[:, 1] - corner[:, 0], corner[:, 2] - corner[:, 0])
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    step = len(names)
    left = c[:, 0] > 0.0
    which = np.zeros(len(tris), int)
    for i, name in enumerate(names):
        at = part == i
        if name in ('belly', 'head', 'tail', 'jaws'):
            which[at & left] = 1
        if name == 'belly':
            which[at] += 2 * np.searchsorted(ACROSS, c[at, 2])
            which[at & (c[:, 1] < UNDER) & (c[:, 2] > ACROSS[0]) & (c[:, 2] < ACROSS[1])] += 4
        if name in ('head', 'jaws'):
            which[at & _within(c, n)] = 2
        if name[:-1] in ('forefoot', 'hind'):
            which[at & _over(c, 'fore' if name.startswith('fore') else 'hind', 1.0 if name[-1] == 'L' else -1.0)] = 1
    out = np.asarray(part, int) + step * which
    at = of == SHELLS.index('fin')
    out[at] = FREE * step + left[at]
    for k, name in enumerate(weed.STRANDS):
        at = of == SHELLS.index(name)
        out[at] = FREE * step + 2 + 2 * k + (np.einsum('ij,ij->i', n[at], weed.facing(name, c[at])) > 0.0)
    return out


def stretch(names):
    """What a chart bears before it is cut again (uv_charts.unwrap): a wart may shrink on the page; and the weed, laid by its own rule."""
    first = FREE * len(names) + 2
    laid = {first + 2 * k + side: partial(weed.flat, name) for k, name in enumerate(weed.STRANDS) for side in (0, 1)}
    return {'low': 0.3, 'high': 3.4, 'pull': 2.3, 'laid': laid}
