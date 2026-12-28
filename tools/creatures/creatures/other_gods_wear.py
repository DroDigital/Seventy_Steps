"""
An Other God's originals where they lie on it (tools/creatures/wear.py): the bloated sack on its two stumps, the sleeve of wet hide along each of the four
arms that grow out of it in one skin, and the paw at the end of each. The feelers of its crown are the repository's own.
"""

from __future__ import annotations

import numpy as np

import other_gods_flesh as flesh
import other_gods_limbs as parts
import other_gods_source as source
import wear_relief
from wear_bodies import Body, whole
from wear_set import as_told, set_by


def laid(mod, sk):
    arms, sleeve, crown = flesh.arms(), source.Sleeve(), flesh.feelers()
    skin = [whole(source.made())] + [part for k in range(len(arms)) for part in wear_relief.limb(arms, k, sleeve, 0.0)]
    paws = [set_by('other_gods_paw', lambda q, a=a: flesh.of_paw(a, q)) for a in parts.ARMS]
    told = [(flesh._sack()[0], -1)] + [(part.L, -1) for part in skin[1:]]
    told += [(np.asarray(p.rough.tree.data), len(skin) + k) for k, p in enumerate(paws)]
    told += [(crown.line(k)[0], -2) for k in range(len(crown))]
    return as_told(Body(skin + paws, source.HEIGHT), told)
