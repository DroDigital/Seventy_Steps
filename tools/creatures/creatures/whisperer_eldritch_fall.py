"""
The Whisperer's second body: its fall (the sheet: docs/creature_models/whisperer.md, decided 6 and 8). The buzz stops; the thing unclamps
from the face and hands, which drop into the seat as the first body's do; its wings open to their span (`spread`) and beat; the gown sags
empty as it leaves (`empty`). The rise itself is the game's (data/bossDeathsWaking.ts: the body lifted 0.9 m from a third of the way
in, fading), which takes the thing and its wings and none of what stays (`model.keeps`). Its stagger, coming and phase are the first
body's keys on the same bones (whisperer_fall.py).
"""

from __future__ import annotations

from math import sin, tau

from keykit import Clip
from whisperer_clips import GAME, HUM, carried, pose
from whisperer_fall import nought_till_moved

OPEN = (10, 34)  # the frames its wings open over
BEAT = 18  # frames a wing-beat takes, once open


def death(sk, mod):
    F = GAME['moves']['death']['frames']
    b = carried(sk, mod)
    c = Clip('death', F, base=b)
    c.key(0, **b)
    c.key(5, ease='out', **pose(b, head=(-4, 0, 0), morph_quiver=[-HUM]))  # the buzz stops; a last stiffening
    let_go = dict(morph_quiver=[-HUM], face=(70, 0, -6), face_at=(0.0, -0.52, 0.12),  # the face unclamped, into the seat
                  handL=(38, 0, 8), handL_at=(0.0, -0.11, -0.05), handR=(40, 0, -10), handR_at=(0.0, -0.11, -0.04),  # the hands
                  footL=(28, 0, 6), footL_at=(0.0, -0.02, 0.06), footR=(26, 0, -6), footR_at=(0.0, -0.02, 0.07))  # the bandages off
    c.key(OPEN[0], ease='in', **pose(b, head=(6, 0, 0), chest=(4, 0, 0), morph_quiver=[-HUM], morph_empty=[0.1]))
    c.key(20, ease='out', **pose(b, head=(-2, 0, 0), chest=(1, 0, 0), face=(14, 0, -2), face_at=(0.0, -0.04, 0.15),  # the face let go,
                                 morph_quiver=[-HUM], morph_empty=[0.3], morph_spread=[0.4], wingL=(0, 0, 16), wingR=(0, 0, -16)))  # off its front
    c.key(OPEN[1], ease='smooth', **pose(b, **let_go, head=(-8, 0, 0), chest=(-4, 0, 0), wingL=(0, 0, 40), wingR=(0, 0, -40),
                                         morph_spread=[1.0], morph_empty=[0.7]))
    c.key(F, ease='smooth', **pose(b, **let_go, head=(-10, 0, 0), chest=(-5, 0, 0), wingL=(0, 0, 40), wingR=(0, 0, -40),
                                   morph_spread=[1.0], morph_empty=[1.0]))

    def beat(f, ch):
        if f <= OPEN[1]:
            return
        s = 24.0 * sin(tau * (f - OPEN[1]) / BEAT) * min(1.0, (f - OPEN[1]) / 6)
        ch.add('wingL', (0.0, 0.0, s))
        ch.add('wingR', (0.0, 0.0, -s))
    c.layer(beat)
    return nought_till_moved(c)
