"""
Cthulhu's feelers (docs/creature_models/cthulhu.md; "an octopus-like head whose face was a mass of feelers"): twelve hoses in a ring about
his mouth, the foremost the longest and all but down to his feet, no two of a length, thick most of their way and thin only where their ends
curl. Each stands in the skin of his face under the eyes. As made they go out from one another like the ribs of a tent, clear of his hands;
as he is carried they hang (cthulhu_feel.py). Left +x, ahead +z; metres.
"""

from __future__ import annotations

import numpy as np

import cthulhu_source as source

COUNT, BONES = 6, 10  # a side, and to a feeler
NAMES = tuple(f'feeler{s}{i}' for i in range(COUNT) for s in 'LR')  # from the front back
BEARINGS = (14.0, 43.0, 73.0, 104.0, 135.0, 165.0)  # degrees round the mouth from straight ahead
MOUTH = (0.0, 0.2220)  # the middle of the ring they grow from, in the download's size (aside, ahead)
ROOTS = ((0.068, 0.7290), (0.057, 0.7260), (0.069, 0.7240), (0.080, 0.7190), (0.074, 0.7060), (0.052, 0.7020))  # how far out from it each stands in the skin of the face, and how high
LENGTH = (19.6, 18.2, 17.6, 16.4, 15.8, 14.6)  # metres
GIRTH = ((0.72, 0.09), (0.66, 0.09), (0.68, 0.085), (0.64, 0.08), (0.60, 0.08), (0.56, 0.08))  # the radius at the root and at the tip
LINKS = np.array([1.42, 1.38, 1.30, 1.22, 1.12, 0.98, 0.82, 0.68, 0.58, 0.50])  # how long each link is beside the rest: short where the end curls
TAPER = 0.62
SPREAD = (0.36, 0.28, 0.50)  # how far out to every metre down each goes as made: ahead, all of them; ahead or behind, by its bearing; and aside


def side(name):
    """+1 his left, -1 his right."""
    return 1.0 if name[6] == 'L' else -1.0


def number(name):
    return int(name[7:])


def bones(name):
    return [f'{name}_{i}' for i in range(BONES)]


def share(name):
    """No two alike: a feeler's length and thickness beside its pair's."""
    return 1.0 + 0.08 * np.sin(2.1 * number(name) + (0.3 if side(name) > 0 else 2.6))


def length(name):
    return LENGTH[number(name)] * share(name)


def girth(name, t):
    """A feeler's radius at `t` along it (0 its root, 1 its tip)."""
    a, b = GIRTH[number(name)]
    return share(name) * (b + (a - b) * (1.0 - np.clip(np.asarray(t, float), 0.0, 1.0)) ** TAPER)


def steps(name):
    """The length of each link (metres), and how far along the feeler each joint lies (0..1)."""
    d = LINKS / LINKS.sum()
    return length(name) * d, np.concatenate([[0.0], np.cumsum(d)])


def outward(name):
    """The way a feeler stands from the middle of the mouth, level."""
    a = np.radians(BEARINGS[number(name)])
    return np.array([side(name) * np.sin(a), 0.0, np.cos(a)])


def root(name):
    out, high = ROOTS[number(name)]
    v = outward(name)
    return source.grown((MOUTH[0] + out * v[0], high, MOUTH[1] + out * v[2]))


def rest(name):
    """A feeler's joints as made (BONES + 1, 3): straight down at its root and out."""
    ahead, by, aside = SPREAD
    v = outward(name)
    out = np.array([v[0] * aside, 0.0, ahead + by * v[2]])
    s = steps(name)[1]
    t = 0.5 * (s[1:] + s[:-1])
    d = np.array([[0.0, -1.0, 0.0]] * BONES) + (0.30 + 0.70 * np.minimum(1.0, 2.0 * t))[:, None] * out
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    a = root(name)
    return np.concatenate([a[None], a + np.cumsum(steps(name)[0][:, None] * d, axis=0)])
