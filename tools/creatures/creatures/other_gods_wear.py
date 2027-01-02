"""
An Other God's originals where they lie on it (tools/creatures/wear.py): the bloated sack on its two stumps, the sleeve of wet hide along each of the four
arms that grow out of it in one skin, and the paw at the end of each. The feelers of its crown are the repository's own. Where the string of hide was cut
from its left foot (other_gods_source.LEG) the generator had made nothing under it: there the hide of its other heel is laid.
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import other_gods_flesh as flesh
import other_gods_limbs as parts
import other_gods_source as source
import wear_relief
from wear_bodies import Body
from wear_set import as_told, set_by
from wear_source import Source

STRING = (0.45, 1.70), (-1.30, -0.30), 1.62  # the string hung down here behind its left leg: across, through, and up to this height
LEFT = 0.015  # metres outside its skin that what is left of the body may be: what stands farther out there is the string
BARE = 0.012  # metres from what is left of it: farther off, nothing of the generator's is there
HEEL = 0.62  # the bare place lies under this height,
ROUND = -22.0, 62.0  # and between these degrees round its left foot, from straight behind toward its outer side;
OTHER = -58.0  # and so many degrees on from there round its right foot is the hide that is laid there
SOLE = 0.03  # metres up: under that a foot has turned in to its sole
WIDE = 1.6  # metres from its middle a foot reaches at most


def _middle(s):
    """Where the middle of a foot stands once it is drawn out and turned in (across, up, through)."""
    x, z = source.FEET[s]
    return x - np.sign(x) * source.CLOSER, 0.0, z


def _behind(p, middle):
    """Degrees round a foot from straight behind it, toward +x the more; and how far out."""
    x, z = p[..., 0] - middle[0], p[..., 2] - middle[2]
    return np.degrees(np.arctan2(x, -z)), np.hypot(x, z)


def _sack():
    """The body without the string, and its right heel's hide on its left one."""
    b = source.made()
    skin = flesh._sack()[0]
    mid = b.P[b.T].mean(1)
    left, right, (across, through, top) = _middle('L'), _middle('R'), STRING
    near = (mid[:, 0] > across[0]) & (mid[:, 0] < across[1]) & (mid[:, 2] > through[0]) & (mid[:, 2] < through[1]) & (mid[:, 1] < top)
    keep = np.ones(len(b.T), bool)
    keep[near] = flesh.off_body(mid[near], 0.3) < LEFT

    turn, out = _behind(skin, left)
    heel = (turn > ROUND[0] - 6) & (turn < ROUND[1] + 6) & (skin[:, 1] < HEEL + 0.05) & (out < WIDE)
    girth = out[heel].mean()
    like = cKDTree(np.stack([np.radians(turn[heel]) * girth, skin[heel, 1]], 1))
    there, _ = _behind(b.P, right)
    about = there - OTHER
    some = ((about > ROUND[0]) & (about < ROUND[1]) & (b.P[:, 1] > SOLE) & (b.P[:, 1] < HEEL) & (b.P[:, 0] < 0.0))[b.T].all(1)
    which, faces = np.unique(b.T[some], return_inverse=True)
    y, a = b.P[which, 1], np.radians(about[which])
    far, who = like.query(np.stack([a * girth, y], 1), k=6, workers=-1)
    w = 1.0 / (far + 1e-3) ** 2
    r = (w * out[heel][who]).sum(1) / w.sum(1)
    laid_on = np.stack([left[0] + r * np.sin(a), y, left[2] - r * np.cos(a)], 1)
    faces = faces.reshape(-1, 3)
    bare = cKDTree(mid[keep & near]).query(laid_on[faces].mean(1), workers=-1)[0] > BARE
    return Source(b.creature, np.concatenate([b.P, laid_on]), np.concatenate([b.T[keep], faces[bare] + len(b.P)]), np.concatenate([b.UV[keep], b.UV[some][bare]]))


def laid(mod, sk):
    arms, sleeve, crown = flesh.arms(), source.Sleeve(), flesh.feelers()
    skin = [_sack()] + [part for k in range(len(arms)) for part in wear_relief.limb(arms, k, sleeve, 0.0)]
    paws = [set_by('other_gods_paw', lambda q, a=a: flesh.of_paw(a, q)) for a in parts.ARMS]
    told = [(flesh._sack()[0], -1)] + [(part.L, -1) for part in skin[1:]]
    told += [(np.asarray(p.rough.tree.data), len(skin) + k) for k, p in enumerate(paws)]
    told += [(crown.line(k)[0], -2) for k in range(len(crown))]
    return as_told(Body(skin + paws, source.HEIGHT), told)
