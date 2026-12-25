"""
Yig's stagger and his fall (docs/creature_models/yig.md: "Slack first at the head, then down the spine. Keep the rattle at 0.5 s and the
hiss at 1.4 s in the first shot"; cutscenesFall.ts and bossDeathsDeep.ts `yig` carry him off and shed his skin). The stagger: thrown
back on the reared trunk, the head tossed up, the jaw wide, and gathered again. The fall: the rattle's last shake; the head goes slack
and droops on the nape, then the neck, then the trunk topples forward over the front of the coil and he lies along the ground before
it, rolled a little on his side, the jaw slack; the tail settles last. Invented to fit.
"""

from __future__ import annotations

import numpy as np

from keykit import Clip

from yig_clips import MOVES, bend, buzz, lay, reach, rest


def stagger(sk, mod):
    f = MOVES['stagger']['frames']
    r = rest(mod)
    c = Clip('stagger', f, base=mod.base(sk))
    thrown = dict(bend(r, -8.0, -6.0, -10.0, aim=-22.0, jaw=30.0), hips=np.array([0.0, -0.04, -0.08]))
    c.key(0, **r)
    c.key(7, ease='out', **thrown)
    c.key(18, ease='smooth', **dict(thrown, jaw=np.array([12.0, 0.0, 0.0])))
    c.key(f, ease='smooth', **r)
    return c


def death(sk, mod):
    f = MOVES['death']['frames']
    r = rest(mod)
    c = Clip('death', f, base=mod.base(sk))
    slack = bend(r, 0.0, 4.0, 22.0, aim=44.0, jaw=16.0)  # the head first
    neck = bend(r, 6.0, 30.0, 32.0, aim=62.0, jaw=20.0, roll=8.0)  # then the neck
    down, _ = reach(mod, sk, r, 'chin', (0.7, 0.42, 3.0), aim=12.0, jaw=22.0, clear=0.8, roll=24.0)  # then the trunk, over the coil
    tail = [*mod.TNAMES, 'rattle']
    laid = lay(mod, sk, r, tail, [(-0.75, 0.42, -1.3), (-0.95, 0.3, -1.5), (-1.12, 0.24, -1.6), (-1.35, 0.2, -1.78)])
    laid = {n: laid[n] for n in tail}
    c.key(0, **r)
    c.key(14, ease='smooth', **slack)
    c.key(30, ease='smooth', **neck)
    c.key(54, ease='in', **down)
    c.key(62, ease='out', **dict(down, jaw=np.array([26.0, 0.0, 0.0])))
    c.key(f - 4, ease='smooth', **dict(down, jaw=np.array([24.0, 0.0, 0.0]), **laid))
    c.key(f, ease='linear', **dict(down, jaw=np.array([24.0, 0.0, 0.0]), **laid))

    def rattle(fr, ch):  # its last shake (0.5 s into the first shot)
        buzz(ch, fr, float(np.clip(fr / 4, 0, 1) * np.clip((34 - fr) / 8, 0, 1)))
    c.layer(rattle)
    c.mark(cry=24)
    return c


def made():
    return (stagger, death)
