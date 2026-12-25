"""
What befalls the Great One (docs/creature_models/great_ones.md): its wounds, its staggers, its coming, its change and its end.

    arrive   it is found dancing, its back half to you, and comes slowly round to you as the last of the measure goes, its face the first of it
             (made to the scene's own beats, data/cutscenesDeep.ts)
    phase    docs/PHASE_CHANGES.md's kind. "The gods of earth are grown stern", and it has looked up: "I am falling into the sky!" The dance
             stops in it; all that hangs on it lifts from its ends; its heels go up, and it holds itself down by its own gown, shuddering; it
             is torn off the ground with a howl, falls upward, and is caught; and hangs there for the rest of the fight, its face bent down
    death    it is struck double, and let go of; and rises with its breast to the sky, its arms behind it, its eyes closing, and is still
             (what the game does with it then is data/bossDeathsDeep.ts's: it sets, as the face on Ngranek is set, and a cloud takes it home)
"""

from __future__ import annotations

from math import sin

import numpy as np

import great_ones_feet as feet
from great_ones_feet import Step
from great_ones_ways import aired, arms, elbows, face, hands, led, lived, palms, smooth, spotted, strung, turning, whirled
from hypnos_fall import _wound as flinch
from hypnos_ways import shaken
from keykit import Clip

DOWN = (0.0, -1.0, 0.0)
WIDE = dict(fingers=(-46, -36, -30, -38), thumb=-8, spread=9)
SOFT = dict(fingers=(-24, -14, -8, -10), thumb=6, spread=3)
CLENCHED = dict(fingers=(34, 40, 44, 48), thumb=20, spread=0)


def _told(name, sk, mod, frames):
    return Clip(name, frames, base=mod.base(sk))


# ---- wounds (laid over whatever plays: modelPlayer.hurt)

def wounds(k):
    """The four flinches of its phase `k`: struck from before, from behind, from its left, from its right. The dancer sways from the blow as a
    reed does; the god hung in the sky is swung by it, all its length."""
    if k == 0:
        way = dict(frames=34, peak=6, late=0.9, back=0.24, morph_round=0.35, jaw=(6, 0, 0))
        return [
            flinch('hurt_front', **way, hips=(0.0, -0.05, -0.14), hips_rot=(-5, 3, 0), spine=(-5, 2, 0), chest=(-9, 5, 3), neck=(-6, 0, 0), head=(-10, 5, 4),
                   hangL=(0.12, 0.22, 0.34), hangR=(-0.10, 0.18, 0.26), wristL=(-16, 0, 0), wristR=(-12, 0, 0), wind=(0.0, 0.0, 0.40)),
            flinch('hurt_back', **way, hips=(0.0, -0.04, 0.13), hips_rot=(5, 0, 0), spine=(-4, 0, 0), chest=(-10, -4, 0), neck=(-8, 0, 0), head=(-14, -4, 2),
                   hangL=(0.14, 0.12, -0.32), hangR=(-0.14, 0.10, -0.28), wristL=(16, 0, 0), wristR=(14, 0, 0), wind=(0.0, 0.0, -0.40)),
            flinch('hurt_left', **way, hips=(-0.12, -0.04, 0.0), hips_rot=(0, -4, 4), spine=(1, -4, 5), chest=(2, -7, 8), neck=(0, 2, -5), head=(2, 6, -9),
                   hangL=(0.28, 0.16, 0.08), hangR=(0.14, 0.08, 0.12), wristL=(-10, 0, 8), wristR=(-8, 0, 4), wind=(0.36, 0.0, 0.0)),
            flinch('hurt_right', **way, hips=(0.12, -0.04, 0.0), hips_rot=(0, 4, -4), spine=(1, 4, -5), chest=(2, 7, -8), neck=(0, -2, 5), head=(2, -6, 9),
                   hangL=(-0.14, 0.08, 0.12), hangR=(-0.28, 0.16, 0.08), wristL=(-8, 0, -4), wristR=(-10, 0, -8), wind=(-0.36, 0.0, 0.0)),
        ]
    way = dict(frames=40, peak=7, late=1.2, back=0.34, morph_round=0.45, jaw=(9, 0, 0))
    return [
        flinch('hurt_front', **way, hips=(0.0, 0.04, -0.22), hips_rot=(-9, 3, 0), spine=(-3, 2, 0), chest=(-6, 5, 3), neck=(-5, 0, 0), head=(-12, 5, 4),
               hangL=(-0.04, -0.10, 0.30), hangR=(-0.06, 0.16, 0.18), wristL=(-14, 0, 0), wristR=(-12, 0, 0), wind=(0.0, 0.0, 0.55)),
        flinch('hurt_back', **way, hips=(0.0, 0.03, 0.22), hips_rot=(9, 0, 0), spine=(-5, 0, 0), chest=(-10, -4, 0), neck=(-9, 0, 0), head=(-16, -4, 2),
               hangL=(0.06, -0.12, -0.26), hangR=(-0.10, 0.12, -0.26), wristL=(14, 0, 0), wristR=(14, 0, 0), wind=(0.0, 0.0, -0.55)),
        flinch('hurt_left', **way, hips=(-0.20, 0.02, 0.0), hips_rot=(0, -6, 8), spine=(1, -5, 5), chest=(2, -8, 8), neck=(0, 2, -5), head=(2, 7, -9),
               hangL=(0.22, -0.14, 0.05), hangR=(0.12, 0.08, 0.10), wristL=(-10, 0, 8), wristR=(-8, 0, 4), wind=(0.50, 0.0, 0.0)),
        flinch('hurt_right', **way, hips=(0.20, 0.02, 0.0), hips_rot=(0, 6, -8), spine=(1, 5, -5), chest=(2, 8, -8), neck=(0, -2, 5), head=(2, -7, 9),
               hangL=(-0.14, 0.08, 0.10), hangR=(-0.22, 0.14, 0.05), wristL=(-8, 0, -4), wristR=(-10, 0, -8), wind=(-0.50, 0.0, 0.0)),
    ]


# ---- staggers

def stagger_dancer(sk, mod):
    """Out of its measure: it gives back from the blow, one foot put out behind it and both arms flung before; bows over the place; and
    draws itself up into the dance again."""
    c = _told('stagger', sk, mod, 34)
    back = palms(mod, sk, {'hips': (-0.02, -0.17, -0.22), 'hips_rot': (-6, -3, -2), 'spine': (-8, 2, 0), 'chest': (-13, 5, 3), 'neck': (-6, 0, 0),
                           'head': (-14, 8, 6), 'jaw': (12, 0, 0),
                           **arms(L=(0.62, 0.04, 0.86), R=(0.48, -0.32, 0.92)), **elbows(L=(0.8, 0.1, -0.5), R=(0.8, 0.1, -0.5)), 'clavL': (0, 0, 8), 'clavR': (0, 0, -4),
                           'bowL': (0.2, 0.0), 'bowR': (0.4, 0.0), 'wind': (0.0, 0.0, 0.55), 'bell': (3, 5), **face(mirth=0.0, round_=0.6), **hands(**WIDE)},
                 L=((0.1, -0.2, 1.0), (0.4, 0.8, 0.3)), R=((0.0, -0.3, 1.0), (-0.4, 0.7, 0.4)))
    bows = palms(mod, sk, {'hips': (0.0, -0.21, -0.04), 'hips_rot': (4, 0, 0), 'spine': (9, 0, 0), 'chest': (13, -3, -2), 'neck': (3, 0, 0), 'head': (8, -4, -4),
                           'jaw': (3, 0, 0),
                           **arms(L=(0.52, -0.88, 0.50), R=(0.46, -0.84, 0.54)), 'clavL': (0, 0, 0), 'clavR': (0, 0, 0), 'wind': (0.0, 0.0, -0.12), 'bell': (2, 3),
                           **face(mirth=0.0, round_=0.0), **hands(**SOFT)}, L=((-0.4, -0.7, 0.4), (0.5, -0.6, 0.6)), R=((0.4, -0.7, 0.4), (-0.5, -0.6, 0.6)))
    strung(c, [*led(3, (6, 'out', 0.3, back), (18, 'smooth', 0.4, bows))])
    x, _, z = c.base['printR']
    feet.stepped(c, 'R', [Step(1, 8, (x - 0.06, z - 0.42), -22.0, 0.11), Step(20, 30, (x, z), -14.0, 0.10)])
    feet.stepped(c, 'L', [])
    return aired(lived(c, mod), 1).mark(footR=[8, 30])


def stagger_fallen(sk, mod):
    """Swung back on the sky's hold by the blow, all its limbs left behind before it; it goes under where it hung, and is drawn up again."""
    c = _told('stagger', sk, mod, 34)
    back = palms(mod, sk, {'hips': (-0.02, 0.18, -0.36), 'hips_rot': (-16, -4, -3), 'spine': (-2, 2, 0), 'chest': (-6, 6, 4), 'neck': (-4, 0, 0),
                           'head': (-16, 9, 6), 'jaw': (14, 0, 0),
                           **arms(L=(0.60, 0.34, 0.76), R=(0.56, -0.10, 0.92)), **elbows(L=(0.8, -0.2, -0.4), R=(0.8, 0.1, -0.4)), 'clavL': (0, 0, -4), 'clavR': (0, 0, -4),
                           'wind': (0.0, 0.0, 0.85), 'bell': (4, 8), **face(stern=0.8, round_=0.7), **hands(**WIDE)},
                 L=((0.0, -0.3, 1.0), (0.3, 0.9, 0.2)), R=((0.0, -0.3, 1.0), (-0.4, 0.7, 0.4)))
    under = palms(mod, sk, {'hips': (0.0, -0.09, 0.03), 'hips_rot': (5, 0, 0), 'spine': (6, 0, 0), 'chest': (9, -3, -2), 'neck': (2, 0, 0), 'head': (6, -4, -4),
                            'jaw': (3, 0, 0),
                            **arms(L=(0.72, 0.52, 0.16), R=(0.66, -0.66, 0.56)), 'clavL': (0, 0, 2), 'clavR': (0, 0, 0), 'wind': (0.0, 0.2, -0.20), 'bell': (0, -2),
                            **face(stern=1.0, round_=0.0), **hands(**SOFT)}, L=((0.0, -0.6, 0.6), (0.2, 0.9, 0.2)), R=(DOWN, (-0.7, -0.2, 0.6)))
    strung(c, [*led(3, (7, 'out', 0.3, back), (21, 'smooth', 0.4, under))])
    feet.borne(c, 'L', [(9, (0.15, 0.36, 0.42), 10.0, 12.0, 'out'), (25, (0.12, 0.05, -0.10), 8.0, 40.0, 'smooth')])
    feet.borne(c, 'R', [(11, (-0.14, 0.46, 0.20), -10.0, 22.0, 'out'), (27, (-0.12, 0.18, -0.38), -8.0, 52.0, 'smooth')])
    return aired(lived(c, mod), 1)


# ---- its coming

SEEN, NAMED = 186, 336  # the frames its scene looks on it from behind, and says its name


def arrive(sk, mod):
    """It has been dancing since before there were men to see it. Under the gold it has its back half to you; it goes slowly round on its toes,
    seven small steps, its arms in the ring over its crown and then let open; its face finds you before the rest of it does; and on the last
    note it stops, and sinks out of the figure, and only breathes."""
    n = 440
    c = _told('arrive', sk, mod, n)
    way = turning((0, 0), (13, 0), (33, 130), (70, 148), (110, 184), (150, 214), (190, 246), (230, 276), (270, 306), (306, 336), (330, 360), (n, 360))
    ring = palms(mod, sk, {'hips': (0.02, 0.03, 0.0), 'hips_rot': (0, 4, -2), 'spine': (-3, 0, 0), 'chest': (-7, 0, 0), 'neck': (-4, 0, 0), 'head': (-9, 0, 5),
                           **arms(L=(0.10, 1.20, 0.16), R=(0.12, 1.21, 0.08)), **elbows(L=(1.0, 0.0, -0.15), R=(1.0, 0.0, -0.15)), 'clavL': (0, 0, 13), 'clavR': (0, 0, -13),
                           'bell': (3, 4), **face(mirth=0.9, lids=0.55), **hands(**SOFT)}, L=((-0.5, -0.8, 0.2), (-0.8, 0.5, 0.1)), R=((0.5, -0.8, 0.2), (0.8, 0.5, 0.1)))
    leans = {**ring, 'hips': (-0.03, 0.05, 0.0), 'hips_rot': (0, -5, 3), 'spine': (-3, -3, -3), 'chest': (-8, -7, -6), 'head': (-10, 0, -7),
             'hangL': ring['hangL'] + [0.08, 0.0, 0.03],
             'hangR': ring['hangR'] + [0.08, 0.0, 0.0]}
    opens = palms(mod, sk, {'hips': (0.0, 0.02, 0.0), 'hips_rot': (0, 4, -3), 'spine': (-2, 3, 2), 'chest': (-5, 5, 4), 'neck': (-3, 0, 0), 'head': (-7, 0, 5),
                            **arms(L=(0.52, 1.06, 0.14), R=(0.98, 0.14, 0.52)), **elbows(L=(0.8, -0.1, -0.5), R=(0.4, -0.5, -0.7)), 'clavL': (0, 0, 12), 'clavR': (0, 0, -4),
                            'bell': (3, 5), **face(mirth=1.0, lids=0.3), **hands(**SOFT)}, L=((0.1, -0.3, 0.9), (-0.1, 1.0, 0.1)), R=((0.1, -0.7, 0.6), (-0.9, 0.2, 0.4)))
    lowers = palms(mod, sk, {'hips': (0.02, 0.0, 0.0), 'hips_rot': (0, -4, 2), 'spine': (-1, -2, -2), 'chest': (-4, -5, -3), 'neck': (-1, 0, 0), 'head': (-4, 0, -4),
                             **arms(L=(1.00, 0.22, 0.44), R=(0.86, -0.46, 0.60)), **elbows(L=(0.4, -0.5, -0.7), R=(0.7, -0.2, -0.6)), 'clavL': (0, 0, 5), 'clavR': (0, 0, 0),
                             'bell': (3, 4), **face(mirth=0.8, lids=0.1), **hands(**SOFT)}, L=((0.0, -0.9, 0.4), (0.9, 0.1, 0.4)), R=((0.1, -0.9, 0.4), (-0.7, -0.2, 0.6)))
    stops = palms(mod, sk, {'hips': (0.0, -0.05, 0.0), 'hips_rot': (0, 2, 0), 'spine': (0, 0, 0), 'chest': (-3, 0, 0), 'neck': (-1, 0, 0), 'head': (-3, 0, 0),
                            **arms(L=(0.78, -0.40, 0.52), R=(0.62, -0.56, 0.78)), **elbows(L=(0.6, -0.2, -0.7), R=(0.8, 0.0, -0.4)), 'bell': (1, 2),
                            **face(mirth=0.45, lids=0.0),
                            **hands(**SOFT)}, L=((-0.1, -0.9, 0.4), (0.7, -0.3, 0.6)), R=((0.3, 0.6, 0.6), (-0.2, 0.1, 1.0)))
    sinks = {**stops, 'hips': (0.0, -0.13, 0.0), 'chest': (1, 0, 0), 'head': (4, 0, 0), 'bell': (1, 1), 'hangL': stops['hangL'] + [-0.05, -0.12, -0.02],
             'hangR': stops['hangR'] + [0.03, 0.03, -0.02], **face(mirth=0.3, lids=0.1)}
    strung(c, [*led(4, (34, 'smooth', 0.4, ring)), *led(5, (92, 'smooth', 1.0, leans)), *led(8, (158, 'smooth', 1.2, ring), side='R'),
               *led(9, (214, 'smooth', 1.4, opens), side='R'),
               *led(8, (276, 'smooth', 1.4, lowers)), *led(7, (NAMED, 'smooth', 1.2, stops)), (366, 'smooth', 1.0, sinks)])
    at = lambda s, f: feet.ringed(c, s, way(f))  # noqa: E731
    ls = [Step(12, 22, *at('L', 26), 0.10), Step(31, 45, *at('L', 62), 0.08), Step(84, 110, *at('L', 128), 0.10), Step(166, 192, *at('L', 210), 0.10),
          Step(246, 272, *at('L', 290), 0.10),
          Step(306, 328, *at('L', 330), 0.09)]
    rs = [Step(20, 31, *at('R', 36), 0.10), Step(46, 70, *at('R', 88), 0.09), Step(126, 152, *at('R', 170), 0.10), Step(206, 232, *at('R', 250), 0.10),
          Step(286, 308, *at('R', 330), 0.09)]
    feet.stepped(c, 'L', ls)
    feet.stepped(c, 'R', rs)
    for s, last in (('L', 328), ('R', 308)):  # (the whole turn made is none)
        c.layer(lambda f, ch, s=s, last=last: ch.__setitem__('yaw' + s, ch['yaw' + s] - 360.0 * (f >= last)))
    risen = lambda f: 13.0 * smooth(20, 40, f) * smooth(352, 326, f)  # noqa: E731  (high on its toes while it dances)
    c.layer(lambda f, ch: [ch.add('tip' + s, (risen(f),)) for s in 'LR'])

    def sways(f, ch):
        e = smooth(30, 60, f) * smooth(350, 310, f)
        a = f * 0.078
        ch.add('hips', (0.030 * e * sin(a), 0.014 * e * sin(2 * a), 0.0))
        ch.add('hips_rot', (0.0, 0.0, 1.8 * e * sin(a + 0.3)))
        ch.add('chest', (0.0, 0.0, -2.4 * e * sin(a - 0.7)))
        ch.add('head', (0.0, 0.0, 2.2 * e * sin(a - 1.4)))
    c.layer(sways)
    return aired(spotted(whirled(lived(c, mod), way), way, 0.9), 6).mark(footL=[22, 45, 110, 192, 272, 328], footR=[31, 70, 152, 232, 308])


# ---- its change

BREAK, SWAP = 62, 116  # torn off the ground; and hung where its later clips have it, which play under the act from here on (src/data/modelStages.ts)


def phase(sk, mod):
    c = _told('phase', sk, mod, 164)
    b1 = mod.base(sk, stage=1)
    listens = palms(mod, sk, {'hips': (0.02, -0.03, 0.0), 'hips_rot': (0, 3, -1), 'spine': (-1, 0, 0), 'chest': (-3, 0, 0), 'neck': (-3, 5, 0), 'head': (-9, 12, 7),
                              'jaw': (0, 0, 0),
                              **arms(L=(0.60, -0.78, 0.42), R=(0.54, -0.80, 0.56)), **face(mirth=0.05, lids=0.0), **hands(**SOFT)},
                    L=((-0.3, -0.7, 0.5), (0.6, -0.5, 0.5)), R=((0.4, -0.5, 0.6), (-0.4, -0.2, 0.9)))
    looks = palms(mod, sk, {'hips': (0.03, 0.03, 0.0), 'hips_rot': (-2, 3, 0), 'spine': (-4, 0, 0), 'chest': (-9, 0, 0), 'neck': (-13, 2, 0), 'head': (-26, 4, 3),
                            'jaw': (4, 0, 0),
                            **arms(L=(0.86, -0.06, 0.34), R=(0.80, -0.30, 0.46)), **elbows(L=(0.5, -0.4, -0.7), R=(0.5, -0.3, -0.7)), 'clavL': (0, 0, 10),
                            'clavR': (0, 0, -8),
                            'rise': (0.42,), 'bell': (3, 6), **face(mirth=0.0, lids=0.0, stern=0.1, round_=0.35), **hands(**WIDE)},
                  L=((0.0, 0.7, 0.6), (0.9, 0.3, 0.3)), R=((0.0, 0.6, 0.7), (-0.9, 0.2, 0.4)))
    holds = palms(mod, sk, {'hips': (0.03, 0.02, -0.02), 'hips_rot': (4, 0, 0), 'spine': (4, 0, 0), 'chest': (6, 0, 0), 'neck': (0, 0, 0), 'head': (2, 0, 0),
                            'jaw': (2, 0, 0),
                            **arms(L=(0.22, -1.23, 0.26), R=(0.18, -1.20, 0.34)), **elbows(L=(0.7, 0.1, -0.7), R=(0.7, 0.1, -0.7)), 'clavL': (0, 0, -4), 'clavR': (0, 0, 6),
                            'rise': (0.62,), 'bell': (5, 10), **face(mirth=0.0, lids=0.8, stern=0.5, round_=0.0), **hands(**CLENCHED)},
                  L=((-0.9, 0.0, -0.3), (0.0, -1.0, 0.2)), R=((0.9, 0.0, -0.3), (0.0, -1.0, 0.2)))  # (its own gown in both hands)
    taut = {**holds, 'hips': (0.03, 0.07, -0.03), 'spine': (1, 0, 0), 'chest': (1, 0, 0), 'neck': (-6, 0, 0), 'head': (-10, 0, 3), 'clavL': (0, 0, 4),
            'clavR': (0, 0, -2), 'rise': (0.80,),
            'bell': (7, 14), 'hangL': holds['hangL'] + [0.02, -0.02, 0.02], 'hangR': holds['hangR'] + [-0.02, 0.02, 0.02], **face(mirth=0.0, lids=1.0, stern=0.7, round_=0.0)}
    torn = palms(mod, sk, {'hips': (0.0, 0.52, -0.06), 'hips_rot': (-4, 0, 4), 'spine': (-8, 0, 2), 'chest': (-15, 3, 4), 'neck': (-14, 0, 0), 'head': (-27, 4, -4),
                           'jaw': (26, 0, 0),
                           **arms(L=(0.34, 1.18, 0.04), R=(0.80, 0.80, 0.22)), **elbows(L=(0.8, -0.1, -0.4), R=(0.8, -0.1, -0.5)), 'clavL': (0, 0, 16), 'clavR': (0, 0, -14),
                           'rise': (1.0,), 'bell': (12, 20), 'wind': (0.0, 0.5, 0.0), 'lift': (0.24,), **face(mirth=0.0, lids=0.0, stern=0.4, round_=0.95), **hands(**WIDE)},
                 L=((0.0, 0.2, 1.0), (0.1, 1.0, 0.0)), R=((0.0, 0.1, 1.0), (-0.7, 0.8, 0.1)))
    caught = {**torn, 'hips': (0.0, 0.46, -0.04), 'hips_rot': (4, 4, 4), 'spine': (-6, 0, 2), 'chest': (-17, 0, 5), 'neck': (-11, 0, 0), 'head': (-22, 0, -5),
              'jaw': (22, 0, 0),
              'hangL': torn['hangL'] + [0.04, 0.05, 0.0], 'hangR': torn['hangR'] + [-0.06, -0.24, 0.10], 'bell': (-2, -4), 'wind': (0.0, 0.0, 0.0), 'lift': (0.10,)}
    beats = [(16, 'smooth', 0.6, listens), *led(5, (36, 'smooth', 0.6, looks)), *led(3, (50, 'smooth', 0.3, holds)), (59, 'linear', 0.0, taut),
             *led(3, (BREAK + 9, 'out', 0.1, torn)),
             *led(4, (84, 'smooth', 0.3, caught)), (92, 'linear', 0.2, {**caught, 'head': (-20, 0, -5), 'jaw': (16, 0, 0)})]
    kept = {k for *_, pose in beats for k in pose}
    b0 = {k: np.atleast_1d(np.asarray(c.base.get(k, np.zeros(3)), float)) for k in kept}
    later = {k: np.zeros(3) if k in mod.CARRIED[0] else np.atleast_1d(np.asarray(b1[k], float)) for k in kept}
    hangs = {**later, 'hips': np.array([0.01, -0.05, 0.0]), 'chest': np.array([2.0, 0.0, 0.0]), 'head': np.array([3.0, 0.0, 0.0])}
    strung(c, [*beats, *led(6, (120, 'smooth', 0.6, hangs)), (140, 'smooth', 0.4, {**later, 'hips': np.array([0.0, 0.02, 0.0])})], start=b0, end=later)
    c.key(74, ease='linear', stage=(0.0,))
    c.key(118, ease='smooth', stage=(1.0,))
    c.key(0, wave=c.base['wave'])
    c.key(40, ease='linear', wave=c.base['wave'])
    c.key(72, ease='smooth', wave=b1['wave'])
    lived(c, mod, lambda f: 1.0 - smooth(16, 40, f) * smooth(126, 96, f))
    shaken(c, 36, 60, 1.2)
    shaken(c, 66, 92, 0.8)
    home = {s: (np.array(c.base['print' + s], float), float(c.base['yaw' + s][0]), float(c.base['tip' + s][0])) for s in 'LR'}
    there = {s: (np.array(b1['print' + s], float), float(b1['yaw' + s][0]), float(b1['tip' + s][0])) for s in 'LR'}
    down = lambda s, up: (home[s][0], home[s][1], home[s][2] + up)  # noqa: E731  (on its toes, and higher on them)
    for s, m, late in (('L', 1.0, 0), ('R', -1.0, 2)):
        x, _, z = home[s][0]
        feet.borne(c, s, [(0, *home[s], 'linear'), (18, *home[s], 'linear'), (40, *down(s, 16.0), 'smooth'), (BREAK - 2 + late, *down(s, 38.0), 'smooth'),
                          (74 + late, (0.8 * x, 0.42 + 0.10 * (s == 'R'), 0.5 * z - 0.10), 10.0 * m, 66.0, 'out'),
                          (90 + 2 * late, (0.11 * m, 0.36 + 0.12 * (s == 'R'), -0.16), 8.0 * m, 60.0, 'smooth'),
                          (122 + 2 * late, there[s][0] - [0.0, 0.03, -0.04], there[s][1], there[s][2] - 4.0, 'smooth'), (164, *there[s], 'smooth')])
        c.plant('ball' + s, 0, BREAK - 4)
    for s in 'LR':
        c.key(80, ease='linear', **{'bow' + s: c.base['bow' + s]})
        c.key(130, ease='smooth', **{'bow' + s: b1['bow' + s]})
    return aired(c, 3).mark(snd_gust=20, snd_howl=BREAK, swap=SWAP)


# ---- its end

def death(sk, mod):
    """Struck double; then the sky's hold on it is a gentle one. It is borne up by the breast, its head gone back and its eyes closing, the
    one arm fallen behind it lower than the other, and its feet after it: still from the forty-fourth frame."""
    c = _told('death', sk, mod, 80)
    folds = palms(mod, sk, {'hips': (0.0, -0.06, -0.20), 'hips_rot': (-6, 0, 0), 'spine': (15, 0, 0), 'chest': (20, -5, -3), 'neck': (2, 0, 0), 'head': (4, -5, -5),
                            'jaw': (16, 0, 0),
                            **arms(L=(0.38, -0.30, 0.72), R=(0.30, -0.46, 0.76)), **elbows(L=(0.9, 0.0, -0.2), R=(0.9, 0.0, -0.2)), 'clavL': (0, 0, -10), 'clavR': (0, 0, 0),
                            'wind': (0.0, 0.0, 0.7), 'bell': (3, 6), **face(stern=0.6, round_=0.7, lids=0.3), **hands(**WIDE)},
                  L=((-0.4, -0.3, -0.8), (-0.4, 0.4, 0.8)), R=((0.4, -0.3, -0.8), (0.4, 0.3, 0.8)))
    gives = palms(mod, sk, {'hips': (0.0, 0.16, -0.16), 'hips_rot': (0, 0, 0), 'spine': (-2, 0, 0), 'chest': (-4, 0, 0), 'neck': (-10, 0, 0), 'head': (-20, 0, 3),
                            'jaw': (6, 0, 0),
                            **arms(L=(0.84, 0.10, 0.18), R=(0.80, -0.36, 0.26)), **elbows(L=(0.5, -0.3, -0.8), R=(0.5, 0.0, -0.8)), 'clavL': (0, 0, -4), 'clavR': (0, 0, 0),
                            'wind': (0.0, 0.0, 0.1), 'bell': (2, 3), **face(stern=0.3, round_=0.2, lids=0.55), **hands(**SOFT)},
                  L=((0.0, 0.3, 0.9), (0.9, 0.2, -0.1)), R=((0.0, 0.2, 0.9), (-0.9, -0.3, 0.0)))
    borne_up = palms(mod, sk, {'hips': (0.0, 0.40, -0.10), 'hips_rot': (9, 0, 0), 'spine': (-11, 0, 0), 'chest': (-17, 0, 0), 'neck': (-20, 0, 0),
                               'head': (-38, 0, 5), 'jaw': (3, 0, 0),
                               **arms(L=(0.92, -0.34, -0.46), R=(0.66, -0.88, -0.44)), **elbows(L=(0.4, 0.2, -0.9), R=(0.5, 0.2, -0.8)), 'clavL': (0, 0, -8),
                               'clavR': (0, 0, 2),
                               'wind': (0.0, 0.0, 0.0), 'bell': (0, 0), **face(stern=0.0, round_=0.0, lids=1.0), **hands(fingers=(6, 14, 20, 26), thumb=8, spread=1)},
                     L=((0.2, 0.3, 0.9), (0.8, -0.5, -0.3)), R=((0.0, 0.2, 0.9), (-0.5, -0.8, -0.2)))
    strung(c, [*led(3, (7, 'out', 0.3, folds)), *led(3, (22, 'smooth', 0.4, gives)), *led(3, (40, 'smooth', 0.3, borne_up))], end=borne_up)
    feet.borne(c, 'L', [(9, (0.13, 0.34, 0.22), 8.0, 20.0, 'out'), (26, (0.12, 0.40, -0.14), 8.0, 56.0, 'smooth'), (43, (0.11, 0.46, -0.58), 8.0, 74.0, 'smooth'),
                        (80, (0.11, 0.46, -0.58), 8.0, 74.0, 'linear')])
    feet.borne(c, 'R', [(11, (-0.13, 0.46, 0.04), -8.0, 28.0, 'out'), (28, (-0.12, 0.56, -0.36), -8.0, 62.0, 'smooth'), (45, (-0.11, 0.72, -0.86), -8.0, 82.0, 'smooth'),
                        (80, (-0.11, 0.72, -0.86), -8.0, 82.0, 'linear')])
    still = lambda f: 1.0 - smooth(24, 44, f)  # noqa: E731
    carried = float(c.base['wave'][1])
    return aired(lived(c, mod, still), 1, lambda f: 0.35 + (carried - 0.35) * still(f))
