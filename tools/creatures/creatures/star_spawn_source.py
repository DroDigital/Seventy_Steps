"""
The star-spawn's flesh as Tripo AI made it (docs/creature_models/star_spawn.md, "Tripo"): the body `a2`, not rigged, an octopus standing
on dry land. Its six arms are told from its body here by their own middle lines, read off the download (rings of equal distance over
the skin from the crown), in the download's own size: feet on the ground, 1 high, left +x, ahead +z. Its arms are cut away and the eight
this creature walks on are laid in their place (star_spawn_arms.py), for an arm made standing cannot be unrolled along the ground.
"""

from __future__ import annotations

import numpy as np

import tripo

ID = 'star_spawn'

# Each arm's middle line, from where it leaves the body to its tip.
LINES = (
    [(-0.07, 0.31, 0.22), (-0.09, 0.25, 0.23), (-0.11, 0.19, 0.25), (-0.13, 0.14, 0.27), (-0.17, 0.09, 0.28), (-0.24, 0.06, 0.31),
     (-0.29, 0.04, 0.35), (-0.37, 0.04, 0.36), (-0.46, 0.03, 0.37)],
    [(0.11, 0.34, 0.22), (0.12, 0.28, 0.22), (0.13, 0.22, 0.25), (0.16, 0.16, 0.26), (0.19, 0.11, 0.27), (0.25, 0.07, 0.30),
     (0.32, 0.05, 0.34), (0.37, 0.05, 0.40), (0.37, 0.01, 0.42)],
    [(-0.23, 0.26, 0.08), (-0.24, 0.21, 0.07), (-0.29, 0.16, 0.04), (-0.33, 0.12, 0.02), (-0.39, 0.09, -0.02), (-0.45, 0.12, -0.08),
     (-0.47, 0.16, -0.10), (-0.45, 0.19, -0.10), (-0.40, 0.19, -0.07), (-0.41, 0.16, -0.09)],
    [(0.23, 0.26, 0.06), (0.26, 0.22, 0.05), (0.29, 0.17, 0.03), (0.34, 0.12, 0.01), (0.40, 0.10, -0.03), (0.465, 0.107, -0.112)],
    [(-0.13, 0.29, -0.07), (-0.14, 0.23, -0.12), (-0.15, 0.17, -0.18), (-0.17, 0.12, -0.22), (-0.20, 0.08, -0.26), (-0.25, 0.05, -0.30),
     (-0.32, 0.06, -0.33), (-0.35, 0.08, -0.34)],
    [(0.18, 0.32, -0.11), (0.19, 0.27, -0.15), (0.18, 0.22, -0.18), (0.19, 0.17, -0.22), (0.20, 0.12, -0.25), (0.22, 0.08, -0.30),
     (0.28, 0.06, -0.35), (0.34, 0.08, -0.40), (0.33, 0.12, -0.41), (0.29, 0.11, -0.38)],
)
ABOUT = 0.085  # how far about an arm's middle line its flesh lies, suckers and all
STRANDS = [(0.03, 0.33, -0.01), (0.03, 0.17, -0.05), (0.075, 0.08, -0.10)]  # the thin feelers under its middle: ours take their place
STRANDS_ABOUT = 0.06


def made(height=1.0):
    """The download, grown to `height` metres."""
    return tripo.Body(ID, height)


def tubes():
    """What is cut away: (its middle line, how far about it), in the download's size."""
    return [(np.array(line, float), ABOUT) for line in LINES] + [(np.array(STRANDS, float), STRANDS_ABOUT)]
