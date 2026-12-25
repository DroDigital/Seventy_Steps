"""
The Colour's arrival (docs/CREATURE_MODELS.md §8), on the shots, sounds and captions of its scene (data/cutscenesBoss.ts): "It is a
colour. It is not any of the colours." In "The Colour Out of Space" it lies at the bottom of the Gardners' well and comes out of it: "the
shaft of phosphorescence from the well was getting brighter and brighter ... It was no longer shining out; it was pouring out"; and at the
end "the column of unknown colour flared suddenly stronger, and began to weave itself into fantastic suggestions of shape which each
spectator later described differently". So nothing of it stands at first: the vapour wells up out of the ground low and spread, its
currents feeling out along it before anything else; then the column stands up, turning as it comes, and its sheets try one shape and
another, a few at a time, and none of them holds; it flares; and it is only itself.
"""

from __future__ import annotations

from math import pi, sin, tau

from keykit import Clip

from colour_out_of_space_blows import UNDER
from colour_out_of_space_clips import STREAMS, ease, env, seethe, sheets

FRAMES = 336
WELLS = (8, 62)  # the glow of it lies over the ground, and its currents go feeling out
LIES = -2.55  # how much of it stands out of the ground then: its crown, no more
POURS = (66, 150)  # the column up out of it
SHAPES = ((140, 196, ('lick0', 'lick3', 'lick6')), (172, 230, ('lick1', 'lick5', 'lick8', 'armL')), (206, 262, ('lick2', 'lick4', 'lick7', 'lick9', 'armR')))
FLARES = (250, 304)


def arrive(sk, mod):
    c = Clip('arrive', FRAMES)

    def life(f, ch):
        wells, pours = ease(f, *WELLS), ease(f, *POURS)
        lies = wells * (1.0 - pours)
        ch.add('float', (0.0, UNDER + (LIES - UNDER) * wells - LIES * pours + 0.16 * sin(pi * ease(f, POURS[1] - 20, POURS[1] + 40)), 0.0))
        ch.add('whorl', (0.0, 300.0 * ease(f, WELLS[0], 236) + 60.0 * ease(f, 214, FRAMES - 24), 0.0))
        sheets(ch, 7.0 * lies, 14.0 * lies, 24.0 * lies)  # laid open over the ground
        lift = 4.0 * sin(pi * ease(f, POURS[0] - 10, POURS[1])) + lies
        for k, s in enumerate(STREAMS):
            ch.add(s, (5.0 * lift + 2.0 * lies * sin(tau * f / 23 + k), 4.0 * lift, 5.0 * lift + 4.0 * lies * sin(tau * f / 17 + 2 * k)))
        for f0, f1, names in SHAPES:  # what might be a shape, and is let go
            k = sin(pi * ease(f, f0, f1))
            sheets(ch, 5.0 * k, 9.0 * k, -4.0 * k, only=[n for n in names if n.startswith('lick')])
            sheets(ch, -14.0 * k, 5.0 * k, 9.0 * k, only=[n for n in names if n.startswith('arm')])
            ch.add('s4', (3.0 * k * sin(f0), 0.0, 3.0 * k * sin(f1)))
        u = (f - FLARES[0]) / (FLARES[1] - FLARES[0])
        if 0.0 < u < 1.0:
            k = sin(pi * ease(f, *FLARES)) * (0.75 + 0.25 * sin(tau * 3 * u) ** 2)
            sheets(ch, 6.0 * k, 12.0 * k, 19.0 * k)
        seethe(ch, f / FRAMES, env(f, FRAMES, 0.12), 6)
    c.mark(rises=[0], whole=[24], cry=FLARES[0] + 12)
    return c.layer(life)
