"""
What the original of the thing in Curwen's pits has lit of itself (tools/creatures/wear.py): the wet of its eyes, faintly, so that they stare out of the dark
of its shaft: the two of its face and the one in its throat (mends/curwen_pit_thing.py). The three marks its painter laid upon its shoulders are let go.
Its third limb is its own right leg once more (curwen_pit_thing_stump.py) and lies where that leg lies on the picture.
"""

from __future__ import annotations

import numpy as np

import curwen_pit_thing as thing
import curwen_pit_thing_body as made_by
import curwen_pit_thing_stump as stump
from wear_bodies import Body
from wear_lit import in_balls
from wear_source import Source

BALLS = [(thing.ANCHORS['eyeA'][1], 0.075), (thing.ANCHORS['eyeB'][1], 0.075), (thing.ANCHORS['eyeC'][1], 0.068)]


def _wet(rgb, pos, way):
    red = np.clip((rgb[:, 0] - 0.5 * (rgb[:, 1] + rgb[:, 2]) - 0.04) / 0.09, 0.0, 1.0)  # (the ball is red from rim to rim, the lids grey)
    return 0.4 * red * in_balls(BALLS, pos)


DROPPED = {'base': ...}
LIT = {'base': _wet}


def laid(mod, sk):
    body, limb = made_by.made(), stump.limb()
    points, tris = np.concatenate([body.P, limb.P]), np.concatenate([body.T, limb.T + len(body.P)])
    return Body([Source('curwen_pit_thing', points, tris, np.concatenate([body.UV, limb.UV]))], mod.HEIGHT)
