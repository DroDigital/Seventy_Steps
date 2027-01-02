"""
Ghatanothoa's originals where they lie on it (tools/creatures/wear.py): the mound as it was made, its eyes opened to balls of a size, without the trunk and
the two lumps that were cut from it, whose place wears the hide of its flank; the one root-end made alone, along each of the sixteen of its skirt; and the one
trunk. Its eyes, their bars and lids, the trunk's lip, its throat and its teeth are the repository's own.
"""

from __future__ import annotations

import numpy as np

import ghatanothoa_flesh as flesh
import ghatanothoa_limbs as parts
import ghatanothoa_pieces as pieces
import ghatanothoa_source as source
import wear_relief
from region_skin import segment
from wear_bodies import Body
from wear_set import as_told
from wear_source import Source

SCAR, WIDE = (0.10, 3.95), (1.85, 1.70)  # metres, across and up: the middle of the place in front where the trunk and the lumps stood, and its half size
TURN = 72.0  # degrees round to its right from there is the flank whose hide it wears, as dark as what lies about it
REACH = 0.06  # of its height: how far off the generator's hide may lie (flesh.SAGS lets the skin hang more than half a metre out from where it was made)
CELL = (2.0, 0.15)  # degrees and metres: the steps in which the skin there is measured


def scarred(p, more=1.0):
    return (((p[:, 0] - SCAR[0]) / WIDE[0]) ** 2 + ((p[:, 1] - SCAR[1]) / WIDE[1]) ** 2 < more ** 2) & (p[:, 2] > 2.0)


def _mound():
    b = source.made()
    mid = b.P[b.T].mean(1)
    keep = ~scarred(mid)
    for line, r in source.cuts():
        near = np.flatnonzero(((mid > line.min(0) - r) & (mid < line.max(0) + r)).all(1))
        for a, c in zip(line[:-1], line[1:]):
            keep[near] &= segment(mid[near], a, c) > r
    return Source(b.creature, b.P, b.T[keep], b.UV[keep])


def _out(around, up):
    """How far from its middle the skin is in front, at bearings (degrees) and heights: the outermost of it there, evened."""
    from scipy.ndimage import gaussian_filter, map_coordinates
    p = flesh._mound()[0]
    at = np.stack([(np.degrees(np.arctan2(p[:, 0], p[:, 2])) + 60.0) / CELL[0], p[:, 1] / CELL[1]], 1).round().astype(int)
    size = (int(120.0 / CELL[0]) + 1, int(9.0 / CELL[1]) + 1)
    on = ((at >= 0) & (at < size)).all(1)
    far = np.zeros(size)
    np.maximum.at(far, tuple(at[on].T), np.hypot(p[on, 0], p[on, 2]))
    known = gaussian_filter((far > 0).astype(float), 0.8)
    far = gaussian_filter(far, 0.8) / np.maximum(known, 1e-6)
    return map_coordinates(far, [(around + 60.0) / CELL[0], up / CELL[1]], order=1, mode='nearest')


def _flank():
    """The hide of its right flank, turned round to the front and laid on the skin there."""
    b = source.made()
    around, out = np.degrees(np.arctan2(b.P[:, 0], b.P[:, 2])) + TURN, np.hypot(b.P[:, 0], b.P[:, 2])
    a, r = np.radians(around), _out(around, b.P[:, 1])
    q = np.stack([r * np.sin(a), b.P[:, 1], r * np.cos(a)], 1)
    outer = (out > 4.4) & (np.abs(around) < 55.0)
    tri = q[b.T]
    way = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    keep = outer[b.T].all(1) & scarred(tri.mean(1), 1.12) & ((way * tri.mean(1) * [1.0, 0.0, 1.0]).sum(1) > 0.0)
    return Source(b.creature, q, b.T[keep], b.UV[keep])


def _own():
    """Points of what is made by hand, and stands on the skin or behind it."""
    r = np.random.default_rng(5)
    out = []
    for e in pieces.pieces():
        tri = np.asarray(e['points'], float)[np.asarray(e['tris'], int)]
        out.append(np.einsum('tnk,tkd->tnd', r.dirichlet(np.ones(3), (len(tri), 12)), tri).reshape(-1, 3))
    return np.concatenate(out)


def laid(mod, sk):
    limbs, root, trunk = flesh.limbs(), flesh._alone('root', 0.147, thick_root=True), flesh._alone('trunk', 0.195)
    out = [_mound(), _flank()]
    for k, name in enumerate(limbs.names):
        alone, under = (trunk, 'trunk') if name == parts.TRUNK else (root, 'root')
        out += wear_relief.limb(limbs, k, alone, flesh.UNDER[under])
    skin = np.concatenate([np.asarray(s.rough.tree.data) for s in out])
    return as_told(Body(out, mod.HEIGHT, REACH), [(skin, -1), (_own(), -2)])
