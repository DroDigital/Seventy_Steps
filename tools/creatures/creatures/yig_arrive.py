"""
Yig's arrival (docs/CREATURE_MODELS.md §8), on the shots, sounds and captions of his scene (data/cutscenesBoss.ts): "The grass is
moving. It is not the wind." In "The Curse of Yig" he is "the half-human father of serpents", who has "a relentless devotion to his
children" and who "did not forget things"; what the settlers hear first is "somethin' a-singin' and buzzin' and rustlin'", and what
Audrey Davis sees is "against the stars the black, daemoniac silhouette of something anthropoid—the undulant bulk of a gigantic head and
shoulders fumbling slowly toward her". So he is down in it and under it, no more to be seen
than the brow and the tips of the wings, and only the rattle is heard. The head comes up on the hiss; and then all the rest, the head and
the shoulders and the long arms, higher than it should go and never still, a slow wave going up it, the claws feeling the air on one side
and the other for who is there. Then it has found them. It stops; and the rattle begins again, for he knows what was done; and he bends
down to them over his coil.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

from keykit import Clip

import yig_clips as clips

FRAMES = 456
HISS = 84  # the head up out of the grass (1.4 s)
FUMBLES = (108, 214)  # to his height, and feeling for them
FINDS = 228  # the rattle again (3.8 s)
BENDS = (300, 366)  # down to them, as he is named (5.8 s)
LAG = {'hips_rot': 0, 'spine': 5, 'chest': 11, 'neck': 18, 'nape': 24, 'head': 30}  # frames: the wave going up him


def arrive(sk, mod):
    r = clips.rest(mod)
    c = Clip('arrive', FRAMES, base=mod.base(sk))
    down = clips.opened(mod, sk, clips.low(r))
    down = dict(down, hips=np.array([0.0, -0.16, -0.1]), head=down['head'] + [6.0, 0.0, 0.0])
    tongue = dict(scale_tongue2=np.array([1.0, 1.0, 2.2]), tongue1=np.array([-6.0, 0.0, 0.0]))
    hiss = dict(clips.bend(r, -2.0, 24.0, 4.0, aim=-16.0, jaw=48.0, claw=34.0), **tongue)
    tall = dict(clips.bend(r, -8.0, -2.0, 2.0, aim=4.0, jaw=8.0, claw=30.0))
    finds = dict(clips.bend(r, -4.0, 4.0, 2.0, aim=10.0, jaw=0.0, claw=16.0))
    over = dict(clips.bend(r, 8.0, 26.0, -2.0, aim=10.0, jaw=14.0, claw=30.0))
    c.key(0, **r)
    c.key(10, ease='smooth', **dict(r, **down))
    c.key(HISS - 24, ease='linear', **dict(r, **down))
    for f, ease, under in ((0, 'smooth', 5.6), (10, 'smooth', 4.4), (46, 'smooth', 3.15), (HISS - 20, 'smooth', 3.0), (HISS, 'out', 1.5), (HISS + 14, 'smooth', 1.25),
                           (FUMBLES[0] + 28, 'smooth', 0.0), (FRAMES, 'linear', 0.0)):  # up out of it
        c.key(f, ease=ease, root_at=(0.0, -under, 0.0))
    c.key(HISS, ease='out', **dict(r, **hiss))
    c.key(HISS + 14, ease='smooth', **dict(r, **hiss))
    c.key(FUMBLES[0] + 22, ease='smooth', **dict(r, **tall))
    c.key(FUMBLES[1] - 20, ease='smooth', **dict(r, **tall))
    c.key(FINDS - 4, ease='smooth', **dict(r, **finds))  # still
    c.key(BENDS[0] - 26, ease='linear', **dict(r, **finds))
    c.key(BENDS[0] + 14, ease='smooth', **dict(r, **over))
    c.key(BENDS[1] - 24, ease='smooth', **dict(r, **{**over, **tongue, 'jaw': np.array([34.0, 0.0, 0.0])}))
    c.key(BENDS[1], ease='smooth', **dict(r, **dict(over, jaw=np.array([6.0, 0.0, 0.0]))))
    c.key(FRAMES, ease='smooth', **r)

    def fumbles(f, ch):
        k = lambda g: float(np.interp(g, (FUMBLES[0] - 14, FUMBLES[0] + 24, FUMBLES[1] - 14, FUMBLES[1] + 8), (0.0, 1.0, 1.0, 0.0)))  # noqa: E731
        for name, late in LAG.items():
            w = k(f) * sin(tau * (f - late - FUMBLES[0]) / 74.0)
            ch.add(name, (0.0, (3.5 if name != 'head' else 7.0) * w, (3.0 if name != 'head' else -5.0) * w))
        for s, sx, at in (('L', 1.0, 0.0), ('R', -1.0, 37.0)):  # the claws, first one side and then the other
            g = k(f) * max(0.0, sin(tau * (f - at - FUMBLES[0] - 8) / 74.0))
            ch.add('arm' + s, (-26.0 * g, 0.0, 12.0 * sx * g))
            ch.add('fore' + s, (-20.0 * g, 0.0, 0.0))
            ch.add('hand' + s, (16.0 * g + 9.0 * k(f) * sin(tau * f / 19.0 + at), 0.0, 0.0))
        flick = k(f) * max(0.0, sin(tau * (f - FUMBLES[0]) / 37.0)) ** 3  # tasting them
        ch['scale_tongue2'] = ch.v('scale_tongue2') + np.array([0.0, 0.0, 1.3 * flick])
        ch.add('tongue1', (7.0 * flick * sin(tau * f / 7.0), 0.0, 0.0))

    def rattles(f, ch):
        first = float(np.interp(f, (0, 6, HISS - 20, HISS - 8), (0.6, 1.0, 1.0, 0.0)))
        again = float(np.interp(f, (FINDS - 4, FINDS + 4, BENDS[1], BENDS[1] + 26), (0.0, 1.0, 0.8, 0.0)))
        clips.buzz(ch, f, max(first, again))
    c.layer(fumbles).layer(rattles)
    return c.mark(cry=HISS - 4, rises=[0], whole=[12])
