"""
The Colossus Beneath the Pyramids' arrival (docs/CREATURE_MODELS.md §8), on the shots and captions of its scene (data/cutscenesBoss.ts):
"It is the hands you see first." In "Under the Pyramids" the thing that comes to the aperture to feed is taken for a beast, "yellowish and
hairy, and endowed with a sort of nervous motion", five heads in a row; and then more of it comes out, and it is seen to be "that of which
it is the merest fore paw". So nothing is there; then the right hand's five heads stand up out of the sand on their one pad, and look
about, each for itself, and come down; the left after it; the hooks dart at what may be before them; and they are leaned on. The ground
between them lifts, and it is a back, and a mane, and the brow; and the head goes on up. The muzzle stays shut on its seam of teeth: the
throat is its change of phase's to show (colossus_pyramids_clips.carriage).
"""

from __future__ import annotations

from math import pi, sin, tau

import numpy as np

from keykit import Clip

FRAMES = 456
RIGHT, RIGHT_DOWN = 46, 98  # the right hand's five heads out of the sand; and down on it
LEFT, LEFT_DOWN = 112, 142  # the left's
LEANS = 164  # it puts its weight on them
BACK, BROW = 206, 252  # the back and the mane out; the brow
UP, REARS = 318, 352  # on its four legs; and the head at its height
LOOKS = 398  # and let down to look at them

ZERO = (0.0, 0.0, 0.0)
SHOULDER = np.array((7.1, 2.5))  # how high it is, and how far forward, as it stands


def arrive(rest, hl, hr, alive, swells):
    """Its coming, up out of the sand to its first phase's carried pose `rest`: `hl` and `hr` where its hands stand, `alive` and `swells`
    the breath and the hooks of every clip of its (colossus_pyramids_clips)."""
    fl, fr = np.asarray(rest['footL'], float), np.asarray(rest['footR'], float)
    hl, hr = np.asarray(hl, float), np.asarray(hr, float)
    c = Clip('arrive', FRAMES, base=rest)

    def under(down, z=0.0, x=0.0, **more):
        """The body `down` metres under where it stands (the hind feet with it); the hands are the ground's."""
        return dict(hips=(x, -down, z), footL=fl + [0.0, -down, 0.8 * z], footR=fr + [0.0, -down, 0.8 * z], **more)
    # Head down between its shoulders and the shoulders thrust up, so that its mane is all under the sand while its hands are out of it.
    bowed = dict(z=-1.5, spine=(2, 0, 0), chest=(15, 0, 0), neck=(70, 0, 0), head=(30, 0, 0), clavL=(0, 0, 35), clavR=(0, 0, -35))

    c.key(0, **{**rest, **under(16.0), 'handL': hl + [0.0, -16.0, 0.0], 'handR': hr + [0.0, -16.0, 0.0]})
    c.key(14, 'smooth', **under(12.4, **bowed), handR=hr + [-0.6, -5.2, 0.0], handR_rot=(-40, 0, 0), handL=hl + [1.6, -5.6, 0.0], handL_rot=(-40, 0, 0))
    c.key(RIGHT - 12, 'smooth', handR=hr + [-1.2, -1.5, -0.4], handR_rot=(-62, 0, 0), paw_snapR=0.0, t_extR=0.10)
    c.key(RIGHT, 'out', **under(11.7, **bowed), handR=hr + [-1.4, 0.25, -0.5], handR_rot=(-58, 6, 0), paw_fanR=1.0, paw_snapR=0.7)  # five heads in a row, stood up out of the sand
    c.key(RIGHT + 16, 'smooth', handR=hr + [-1.6, 0.35, -0.5], handR_rot=(-40, 20, 5), paw_snapR=0.2, t_extR=0.55)  # looking about
    c.key(RIGHT + 34, 'smooth', handR=hr + [-1.35, 0.35, -0.45], handR_rot=(-34, -18, -5), paw_snapR=0.9, t_extR=0.8)
    c.key(RIGHT_DOWN - 8, 'smooth', handR=hr + [-1.7, 0.3, -0.4], handR_rot=(-24, 0, 0), paw_snapR=0.4)
    c.key(RIGHT_DOWN, 'in', **under(11.65, **bowed), handR=hr + [-1.95, 0.0, -0.2], handR_rot=ZERO, paw_fanR=0.5, t_extR=1.0)
    c.key(LEFT - 10, 'smooth', handL=hl + [2.2, -1.9, -0.4], handL_rot=(-52, 0, 0), paw_snapL=0.0, t_extL=0.10)
    c.key(LEFT, 'out', handL=hl + [1.9, 0.3, -0.45], handL_rot=(-44, -8, 0), paw_fanL=1.0, paw_snapL=0.9, t_extL=0.6)
    c.key(LEFT_DOWN - 7, 'smooth', handL=hl + [1.8, 0.3, -0.5], handL_rot=(-22, -4, 0), paw_snapL=0.4)
    c.key(LEFT_DOWN, 'in', **under(11.65, **bowed), handL=hl + [2.0, 0.0, -0.25], handL_rot=ZERO, paw_fanL=0.4, t_extL=1.0)
    c.key(LEANS, 'smooth', **under(11.7, **bowed), paw_snapL=0.9, paw_snapR=0.9, paw_fanL=1.0, paw_fanR=1.0, t_extL=0.3, t_extR=0.3)  # sinks, and gathers under them
    c.key(LEANS + 14, 'smooth', **under(10.9, **{**bowed, 'z': -3.0}))  # drawn back from its own hands
    c.key(BACK, 'smooth', **under(6.2, z=-3.4, x=-0.2, spine=(2, 0, 2), chest=(8, 3, 3), neck=(16, -3, 0), head=(4, 0, 0), clavL=ZERO, clavR=ZERO), morph_heave=0.7, paw_snapL=0.2, paw_snapR=0.2)  # the ground lifts: a back, a mane
    c.key(BACK + 14, 'smooth', **under(6.0, z=-3.3, x=-0.1, spine=(2, 0, 1), chest=(8, 2, 2), neck=(14, -2, 0), head=(2, 0, 0)), morph_heave=0.4)
    c.key(BROW, 'smooth', **under(3.5, z=-2.4, x=0.2, spine=(2, 0, -2), chest=(6, -3, -3), neck=(8, 3, 0), head=(4, 0, 0)), morph_heave=0.8)
    c.key(BROW + 14, 'smooth', **under(3.3, z=-2.2, x=0.1, spine=(2, 0, -1), chest=(6, -2, -2), neck=(7, 2, 0), head=(4, 0, 0)), morph_heave=0.5)
    c.key(UP, 'smooth', **under(0.0, z=0.05, x=0.0, spine=ZERO, chest=(2, 0, 0), neck=(-2, 0, 0), head=(4, 0, 0)), morph_heave=0.7)  # on its four legs
    c.key(REARS, 'smooth', **under(0.16, z=0.0, spine=(-2, 0, 0), chest=(-7, 0, 0), neck=(-14, 0, 0), head=(-14, 4, 0)), morph_heave=0.9)  # the head goes on up
    c.key(REARS + 18, 'smooth', chest=(-7, 0, 0), neck=(-14, -2, 0), head=(-13, -5, 0))
    c.key(LOOKS, 'smooth', **under(0.12, spine=(1, 0, 0), chest=(4, 0, 0), neck=(6, 0, 0), head=(5, 0, 0)), morph_heave=0.2, t_extL=0.6, t_extR=0.6, paw_snapL=0.6, paw_snapR=0.6)
    for s, at, home, out in (('R', UP + 10, hr, [-1.95, 0.0, -0.2]), ('L', UP + 28, hl, [2.0, 0.0, -0.25])):  # each hand lifted once, and set down where it stands
        c.key(at, 'smooth', **{'hand' + s: home + out, f'hand{s}_rot': ZERO})
        c.key(at + 12, 'smooth', **{'hand' + s: home + np.array(out) * 0.5 + [0.0, 0.9, 0.2], f'hand{s}_rot': (-14, 0, 0)})
        c.key(at + 22, 'in', **{'hand' + s: home, f'hand{s}_rot': ZERO})
    c.key(FRAMES, 'smooth', **rest)

    def nervous(f, ch):  # "a sort of nervous motion": each hand trembles with its own mouths while it is all there is to see
        for s, f0, off in (('R', RIGHT, 0.0), ('L', LEFT, 1.4)):
            k = float(np.interp(f, (f0, f0 + 8, BACK, UP), (0.0, 1.0, 0.6, 0.0)))
            ch.add(f'hand{s}_rot', (2.6 * k * sin(0.83 * f + off), 3.0 * k * sin(0.47 * f + off), 2.0 * k * sin(0.61 * f + 2 * off)))

    def strains(f, ch):  # the weight coming up on two arms
        k = sin(pi * np.clip((f - LEANS) / (UP - LEANS), 0.0, 1.0)) ** 2
        ch.add('spine', (0.8 * k * sin(0.71 * f), 0.0, 0.7 * k * sin(0.53 * f)))
        ch.add('chest', (0.0, 0.0, 0.9 * k * sin(tau * f / 38.0)))

    def elbows(f, ch):
        """The elbows fold behind the arm wherever it points (tests/colossusPhase.test.ts): under a hand reached out before it, before one
        reached up out of the sand. The carried poles are for an arm that stands, and are its own again once it is on its legs."""
        k = float(np.interp(f, (0, 10, BROW, UP - 8), (0.0, 1.0, 1.0, 0.0)))
        hips, bow = ch.v('hips'), ch.v('spine')[0] + ch.v('chest')[0]
        for s in 'LR':
            to = ch.v('hand' + s)[1:] - (SHOULDER + hips[1:] + [0.02 * ch.v('clavL')[2] - 0.035 * bow, 0.0])  # up, and forward, from the shoulder
            up, fore = to / max(np.linalg.norm(to), 1e-6)
            pole = ch.v('elbow' + s)
            ch['elbow' + s] = (1.0 - k) * pole + k * np.array((pole[0], -fore, up))
    c.layer(nervous).layer(strains).layer(elbows)
    c.mark(rises=[0], whole=[24], snd_sandstrain=[4, LEANS], snd_hookclack=[RIGHT - 4, RIGHT + 30, RIGHT_DOWN + 6, LEFT, LEFT_DOWN + 6, LEANS + 4], snd_sandshed=[RIGHT - 10, BACK - 16, BROW - 8, UP - 20])
    return c.layer(alive(FRAMES, 0.75, ends=FRAMES)).layer(swells(FRAMES, ends=FRAMES))
