"""
Ghatanothoa's originals where they lie on it (tools/creatures/wear.py): the mound as it was made, its eyes opened to balls of a size, without the trunk and
the two lumps that were cut from it; the one root-end made alone, along each of the sixteen of its skirt; and the one trunk.
"""

from __future__ import annotations

import numpy as np

import ghatanothoa_flesh as flesh
import ghatanothoa_limbs as parts
import ghatanothoa_source as source
import wear_relief
from region_skin import segment
from wear_bodies import Body
from wear_source import Source


def _mound():
    b = source.made()
    mid = b.P[b.T].mean(1)
    keep = np.ones(len(mid), bool)
    for line, r in source.cuts():
        near = np.flatnonzero(((mid > line.min(0) - r) & (mid < line.max(0) + r)).all(1))
        for a, c in zip(line[:-1], line[1:]):
            keep[near] &= segment(mid[near], a, c) > r
    return Source(b.creature, b.P, b.T[keep], b.UV[keep])


def laid(mod, sk):
    limbs, root, trunk = flesh.limbs(), flesh._alone('root', 0.147, thick_root=True), flesh._alone('trunk', 0.195)
    out = [_mound()]
    for k, name in enumerate(limbs.names):
        alone, under = (trunk, 'trunk') if name == parts.TRUNK else (root, 'root')
        out += wear_relief.limb(limbs, k, alone, flesh.UNDER[under])
    return Body(out, mod.HEIGHT)
