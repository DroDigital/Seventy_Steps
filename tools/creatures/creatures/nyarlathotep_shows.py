"""
What the Black Pharaoh shows people (docs/CREATURE_REVIEWS.md §82; docs/creature_models/nyarlathotep.md, Phase 20e). He touches nobody. His instrument is held
up, and turned; he is not there; he calls, and the moon-beasts come; he glances; sparks; a seal under your feet. And from three fifths of him the instrument is
another one, and opens; he looks at you, long, and likes you; his robe is a curtain, and there is a lit screen in it, and what is on it steps down.
"""

from __future__ import annotations

from math import sin

import numpy as np

import nyarlathotep_kit as kit
from nyarlathotep_kit import HOLDS, MOVES, OFFERED, RAISED, SHOWS, arms, bump, held, path, rest, rung, shot, smooth, way
from nyarlathotep_ways import idles

# ways of holding an arm, all written for his left
DRAWN = way((0.110, -0.330, 0.215), (0.85, -0.40, -0.35), (-0.50, 0.18, 0.80), (-0.85, 0.10, -0.50), **HOLDS)  # the instrument at his breast, looked into
AIMED = way((0.020, -0.060, 0.560), (0.75, -0.65, -0.10), (-0.10, -0.52, 0.85), (-0.98, 0.02, -0.12), **HOLDS)  # and held out, its rings toward you
ALOFT = way((0.130, 0.330, 0.330), (0.85, -0.10, 0.30), (0.05, 0.42, 0.90), (-0.98, 0.05, 0.05), **HOLDS)  # over his head
FAR = way((0.400, -0.110, 0.260), (0.55, -0.80, -0.20), (0.62, -0.10, 0.78), (-0.76, -0.05, 0.62), **HOLDS)  # out at his side, its palm round to you
LOW = way((0.165, -0.520, 0.110), (0.75, -0.10, -0.65), (0.10, -0.40, 0.90), (-0.98, 0.0, 0.10), **HOLDS)
TOUCHING = way((-0.150, -0.215, 0.360), (0.70, -0.70, 0.10), (-0.80, 0.42, 0.40), (0.30, -0.30, 0.90), 34.0, 20.0, (-14.0, 4.0, 16.0, 22.0), 2.0)  # the free hand at the rings
OPENED = way((0.300, -0.150, 0.370), (0.60, -0.75, -0.25), (0.52, 0.30, 0.80), (-0.10, 0.86, -0.20), 4.0, -4.0, (-6.0, 0.0, 4.0, 8.0), 12.0)  # flung open, palm up
CROSSED = way((-0.150, -0.130, 0.310), (0.80, -0.55, 0.10), (-0.74, 0.62, 0.22), (-0.25, -0.05, -0.95), 96.0, 46.0, spread=0.0)  # on his breast, as a dead king's is
PRESSED = way((0.105, -0.270, 0.440), (0.80, -0.35, -0.40), (0.04, 0.16, 0.98), (-0.08, -0.98, 0.14), 6.0, 6.0, (-6.0, 0.0, 2.0, 5.0), 9.0)  # palm down, on something flat
BECKONS = way((0.220, -0.080, 0.330), (0.70, -0.70, -0.20), (0.30, 0.62, 0.72), (-0.25, 0.68, -0.55), 6.0, 4.0, (-8.0, -2.0, 4.0, 8.0), 6.0)
WIDE = way((0.470, -0.215, 0.150), (0.40, -0.80, -0.40), (0.80, -0.14, 0.58), (-0.42, 0.18, 0.88), 16.0, 8.0, (-8.0, 0.0, 6.0, 10.0), 7.0)  # drawing a curtain aside, the palm to you
USHERS = way((0.330, -0.290, 0.320), (0.60, -0.70, -0.30), (0.42, -0.10, 0.88), (-0.60, 0.72, 0.18), 8.0, 2.0, (-6.0, 0.0, 6.0, 10.0), 8.0)
AT_KNEE = way((0.010, -0.500, 0.250), (0.85, -0.10, -0.40), (-0.20, -0.62, 0.75), (-0.92, 0.10, -0.30), 24.0, 8.0, (-8.0, 0.0, 6.0, 10.0), 4.0)  # where the curtain is parted
WIDE_ROD = {**FAR, 'hang': (0.440, -0.240, 0.130), 'point': (0.80, -0.20, 0.55), 'palm': (-0.50, -0.05, 0.86)}
KNEE_ROD = {**LOW, 'hang': (0.030, -0.480, 0.250), 'point': (-0.10, -0.45, 0.88), 'palm': (-0.98, 0.0, -0.10)}


def swings(c, f0, x, z, much=1.0, beat=30.0):
    """The linen, and the sleeves, a moment behind a quick thing done at `f0` toward (x, z)."""
    n = c.frames

    def layer(f, ch):
        end = much * (1.0 - smooth(n - 12, n, f))
        a, b = end * rung(f - f0, beat, 11.0), end * rung(f - f0 - 4, beat * 0.9, 11.0)
        ch.add('sweep', (5.0 * x * a, 5.0 * z * a)).add('bell', (1.8 * abs(b),)).add('hips_rot', (0.0, 0.0, -0.8 * x * a))
        ch.add('flapL', (-9.0 * x * b, -9.0 * z * b)).add('flapR', (-9.0 * x * b, -9.0 * z * b))
    return c.layer(layer)


def _head(stage, x=0.0, y=0.0, z=0.0):
    return tuple(np.asarray(rest(stage)['head']) + (x, y, z))


def instruments():
    """He looks into it, and gives a ring of it a turn, and holds it out to you."""
    m = MOVES['nyar_instruments']
    n, on = m['frames'], m['volley']['frame']
    c = shot('nyar_instruments', n, 0, head=[(14, _head(0, 13, -13, 6)), (27, _head(0, 11, -10, 3)), (on, _head(0, -3, 0, -2), 'out'), (on + 14, _head(0, -1, 3, 5)), (n - 10, _head(0, 2, 0, 0))],
             chest=[(20, (0, -7, 0)), (on, (1, 13, 0), 'in'), (on + 9, (-3, 10, 0)), (n - 10, (-3, 1, 0))], spine=[(22, (-2, -4, 0)), (on + 1, (4, 6, 0)), (n - 14, (0, 0, 0))],
             hips=[(22, (0, 0, -0.030)), (on, (0, -0.010, 0.050)), (n - 12, (0, 0, 0))], morph_smile=[(16, 0.15), (on, 0.9), (n - 10, 0.4)], morph_brow=[(on - 4, 0.0), (on + 4, 0.8), (n - 12, 0.0)])
    arms(c, 'R', (15, DRAWN), (29, {**DRAWN, 'hang': (0.115, -0.300, 0.190)}), (on, AIMED, 'in'), (on + 5, {**AIMED, 'hang': (0.040, -0.030, 0.510)}, 'out'), (on + 20, {**AIMED, 'hang': (0.045, -0.090, 0.500)}))
    arms(c, 'L', (17, TOUCHING), (24, {**TOUCHING, 'hang': (-0.110, -0.190, 0.375), 'point': (-0.66, 0.60, 0.45)}), (30, {**TOUCHING, 'hang': (-0.080, -0.245, 0.340)}), (on + 4, OPENED, 'out'), (on + 22, {**OPENED, 'hang': (0.240, -0.260, 0.340)}))
    c.key(0, rod=(0, 0, 0)).key(20, rod=(0, 0, 0)).key(29, rod=(-7, 0, 14)).key(on, rod=(3, 0, -10)).key(on + 12, rod=(0, 0, 5)).key(n, rod=(0, 0, 0))
    swings(c, on, 0.0, -1.0)
    return idles(c.mark(loose=on, snd_glass=[17, 24], snd_spark=on - 1), much=lambda f: 1.0 - held(f, 4, 12, on + 16, n - 4))


def vanish(stage):
    """He turns on his heel, and there is only the edge of him, as of a picture; and he is here, and has been standing here."""
    m = MOVES['nyar_vanish']
    n, gone = m['frames'], m['effect']['window'][0]
    c = shot('nyar_vanish', n, stage, head=[(9, _head(stage, 3, 14, 5)), (gone, _head(stage, 0, -30, 0)), (gone + 1, _head(stage, 0, 34, 0), 'hold'), (gone + 12, _head(stage, 2, -3, -4)), (n - 4, _head(stage, 0, 0, 0))],
             morph_smile=[(10, 0.8), (gone + 10, 0.7), (n - 3, 0.35)])
    c.key(0, size=(1.0, 1.0)).key(9, size=(1.02, 0.995)).key(gone - 6, 'in', size=(0.62, 1.01)).key(gone, 'in', size=(0.012, 1.05)).key(gone + 1, 'hold', size=(0.012, 1.05)).key(gone + 9, 'out', size=(1.05, 0.99)).key(gone + 14, size=(1.0, 1.0)).key(n, size=(1.0, 1.0))
    arms(c, 'L', (10, {**OPENED, 'hang': (0.330, -0.220, 0.240)}), (gone - 2, CROSSED), (gone + 1, CROSSED), (gone + 12, {**kit.CARRY[stage]['L'], 'hang': (0.230, -0.240, 0.330), **({'point': (0.10, 0.76, 0.62)} if stage else {})}))
    turn = path((0, 0.0), (8, -14.0), (gone, 176.0, 'in'), (gone + 1, -120.0, 'hold'), (gone + 13, 7.0, 'out'), (n, 0.0))

    def layer(f, ch):
        y, was = float(turn(f)[0]), float(turn(max(0, f - 3))[0])
        ch.add('root_rot', (0.0, y, 0.0)).add('twirl', (np.clip((was - y) * 0.55, -24.0, 24.0) * (1 - smooth(n - 14, n - 1, f)) if abs(was - y) < 120 else 0.0,)).add('bell', (8.0 * bump(f, 10, gone + 14),))
        late = rung(f - gone - 9, 26, 9) * (1 - smooth(n - 8, n, f))
        ch.add('twirl', (12.0 * late,)).add('flapL', (0.0, -10.0 * late)).add('flapR', (0.0, 10.0 * late))
    return c.layer(layer).mark(snd_linen=9, snd_step=gone - 5)


def calls():
    """One hand is held out to the side, palm up, and the fingers of it close one after another: he does not look round to see who comes."""
    m = MOVES['summon']
    n, on = m['frames'], m['effect']['window'][0]
    c = shot('summon', n, 0, head=[(14, _head(0, -3, 16, 5)), (on - 6, _head(0, 2, 6, -5)), (on + 8, _head(0, 3, -4, -6)), (n - 10, _head(0, 1, 0, 0))], chest=[(18, (-4, 9, 0)), (on, (-3, 5, 0)), (n - 12, (-3, 2, 0))],
             morph_smile=[(on, 0.8), (n - 10, 0.35)], morph_brow=[(16, 0.5), (on + 8, 0.0)])
    arms(c, 'L', (18, {**BECKONS, 'hang': (0.300, -0.120, 0.300), 'spread': (11.0,)}), (on - 8, BECKONS), (on + 10, {**BECKONS, 'hang': (0.190, -0.110, 0.300), 'point': (0.18, 0.80, 0.56)}))
    arms(c, 'R', (20, {**SHOWS, 'hang': (0.120, -0.340, 0.320)}), (on + 6, {**SHOWS, 'hang': (0.100, -0.260, 0.345)}))

    def layer(f, ch):
        for k in range(2):  # (twice: the little finger leads)
            for i in range(4):
                a = bump(f, on - 14 + 17 * k + 3 * (3 - i), on + 9 + 17 * k + 3 * (3 - i))
                ch['fingersL'] = np.asarray(ch['fingersL'], float) + np.eye(4)[i] * 96.0 * a
        ch.add('thumbL', (18.0 * bump(f, on - 4, on + 26),))
    c.layer(layer)
    swings(c, 12, 1.0, 0.0, 0.5)
    return idles(c.mark(snd_call=on - 8), much=lambda f: 1.0 - held(f, 4, 14, on + 26, n - 4))


def glare(stage):
    """He is looking at something else, that amuses him; and he looks at you."""
    m = MOVES['nyar_glare']
    n, on = m['frames'], m['shot']['frame']
    c = shot('nyar_glare', n, stage, head=[(16, _head(stage, 7, 27, 9)), (on - 9, _head(stage, 11, 33, 11)), (on, (2, 0, 0), 'in'), (on + 6, (4, -1, -1)), (on + 18, (3, 1, 2)), (n - 12, _head(stage, 0, 0, 0))],
             neck=[(on - 9, (2, 8, 2)), (on, (4, 0, 0), 'in'), (on + 14, (2, 0, 0)), (n - 12, (0, 0, 0))], chest=[(on - 9, (-4, 8, 0)), (on + 1, (1, -3, 0), 'in'), (on + 14, (0, 0, 0)), (n - 12, (-3, 2, 0))],
             spine=[(on - 8, (-1, 3, 0)), (on + 1, (4, -1, 0), 'in'), (n - 14, (0, 0, 0))], hips=[(on, (0, -0.004, 0.030)), (n - 14, (0, 0, 0))],
             morph_brow=[(on - 10, 0.2), (on, 1.0, 'in'), (on + 16, 0.6), (n - 10, 0.0)], morph_smile=[(on - 10, 0.8), (on, 0.1), (on + 20, 0.6), (n - 8, 0.35)])
    lifted = {**RAISED, 'hang': (0.215, -0.060, 0.330)}
    arms(c, 'L', (22, lifted), (on - 8, {**lifted, 'hang': (0.225, -0.035, 0.300)}), (on + 2, {**PRESSED, 'hang': (0.250, -0.300, 0.380), 'point': (0.30, 0.10, 0.95)}, 'in'), (on + 20, {**OFFERED, 'hang': (0.200, -0.360, 0.330)}))
    arms(c, 'R', (24, {**SHOWS, 'hang': (0.130, -0.330, 0.300)}), (on + 2, {**LOW, 'hang': (0.180, -0.450, 0.200)}), (on + 18, {**LOW, 'hang': (0.170, -0.430, 0.220)}))
    swings(c, on, 0.0, -1.2)
    return idles(c.mark(snd_linen=on - 2), much=lambda f: 1.0 - held(f, 8, 30, on + 12, n - 6))


def sparks():
    """It is held over his head, and with a turn of his wrist it throws them; and his other hand is opened to let you see where they go."""
    m = MOVES['nyar_sparks']
    n, on = m['frames'], m['marks']['frame']
    c = shot('nyar_sparks', n, 0, head=[(18, _head(0, 6, -12, 2)), (on - 8, _head(0, -17, -15, 3)), (on + 3, _head(0, -12, -9, 0)), (on + 18, _head(0, 5, 6, 3)), (n - 10, _head(0, 1, 0, 0))], neck=[(on - 6, (-5, -3, 0)), (n - 16, (0, 0, 0))],
             chest=[(16, (3, 6, 0)), (on, (-9, -8, 2)), (on + 16, (-5, -4, 0)), (n - 12, (-3, 2, 0))], clavR=[(16, (0, 0, 2)), (on - 4, (0, 0, -13)), (on + 16, (0, 0, -9)), (n - 12, (0, 0, 0))], hips=[(16, (0, -0.020, 0)), (on, (0, 0.012, 0)), (n - 14, (0, 0, 0))],
             morph_smile=[(on, 1.0), (on + 22, 0.6), (n - 8, 0.3)])
    arms(c, 'R', (15, {**LOW, 'hang': (0.150, -0.440, 0.230)}), (on - 9, ALOFT), (on, {**ALOFT, 'hang': (0.150, 0.390, 0.260)}), (on + 14, {**ALOFT, 'hang': (0.140, 0.350, 0.290)}), (n - 18, {**SHOWS, 'hang': (0.110, -0.180, 0.370)}))
    arms(c, 'L', (17, {**CROSSED, 'hang': (-0.020, -0.260, 0.310), 'curl': (60.0,)}), (on - 5, {**CROSSED, 'hang': (0.040, -0.200, 0.330), 'curl': (84.0,)}), (on + 4, OPENED, 'out'), (on + 20, {**OPENED, 'hang': (0.320, -0.190, 0.340)}))
    c.key(0, rod=(0, 0, 0)).key(on - 8, rod=(9, 0, 13)).key(on, 'in', rod=(-15, 0, -26)).key(on + 9, rod=(9, 0, 12)).key(on + 20, rod=(-3, 0, -4)).key(n, rod=(0, 0, 0))
    swings(c, on - 10, 0.0, 0.8)
    return idles(c.mark(snd_glass=20, snd_spark=[on - 6, on + 3]), much=lambda f: 1.0 - held(f, 4, 16, on + 18, n - 4))


def pharaoh(stage):
    """His arms are crossed on his breast, as a dead king's are; and his brow is bent, with the crown on it, and one hand is laid flat on the air: and it is sealed."""
    m = MOVES['nyar_pharaoh']
    n, on = m['frames'], m['marks']['frame']
    c = shot('nyar_pharaoh', n, stage, head=[(12, _head(stage, -6, 0, 0)), (on - 8, (-11, 0, 0)), (on + 1, (17, 0, 0), 'in'), (on + 14, (13, 0, 0)), (n - 14, _head(stage, -3, 0, 0))], neck=[(on - 8, (-4, 0, 0)), (on + 1, (6, 0, 0), 'in'), (n - 16, (0, 0, 0))],
             chest=[(on - 9, (-10, 0, 0)), (on + 2, (4, 0, 0), 'in'), (on + 16, (2, 0, 0)), (n - 12, (-3, 2, 0))], spine=[(on - 8, (-3, 0, 0)), (on + 2, (6, 0, 0), 'in'), (n - 14, (0, 0, 0))], hips=[(on - 8, (0, 0.014, -0.010)), (on + 2, (0, -0.030, 0.010), 'in'), (n - 14, (0, 0, 0))],
             morph_smile=[(on - 8, 0.0), (on + 14, 0.2), (n - 8, 0.35)])
    arms(c, 'R', (19, {**CROSSED, 'hang': (-0.135, -0.215, 0.330), 'point': (-0.72, 0.60, 0.36), **{k: (v,) for k, v in HOLDS.items()}}), (on - 3, {**CROSSED, 'hang': (-0.130, -0.190, 0.325), 'point': (-0.72, 0.60, 0.36), **{k: (v,) for k, v in HOLDS.items()}}),
         (on + 12, {**CROSSED, 'hang': (-0.110, -0.250, 0.330), 'point': (-0.66, 0.60, 0.46), **{k: (v,) for k, v in HOLDS.items()}}))
    arms(c, 'L', (17, CROSSED), (on - 8, {**CROSSED, 'hang': (-0.130, -0.080, 0.330)}), (on, PRESSED, 'in'), (on + 5, {**PRESSED, 'hang': (0.110, -0.330, 0.430)}, 'out'), (on + 17, {**PRESSED, 'hang': (0.110, -0.310, 0.430)}))
    swings(c, on, 0.0, 0.7)
    return idles(c.mark(snd_linen=8, snd_seal=on - 2), much=lambda f: 1.0 - held(f, 4, 14, on + 20, n - 4))


def fan():
    """It is not the instrument it was: it opens, as a flower would, and is swung round from his side."""
    m = MOVES['nyar_fan']
    n, on = m['frames'], m['volley']['frame']
    c = shot('nyar_fan', n, 1, only=True, head=[(20, _head(1, 3, -25, -2)), (on - 8, _head(1, 1, -20, 0)), (on, _head(1, 0, 4, 0), 'in'), (n - 4, _head(1, 1, 3, 1))],
             chest=[(22, (-4, -23, 0)), (on - 7, (-4, -26, 0)), (on, (1, 14, 0), 'in'), (n - 3, (-3, 6, 0))], spine=[(on - 8, (-2, -9, 0)), (on, (2, 6, 0), 'in'), (n - 3, (0, 2, 0))], hips_rot=[(on - 9, (0, -8, 0)), (on + 1, (0, 4, 0)), (n - 2, (0, 1, 0))],
             morph_smile=[(on, 0.9), (n - 2, 0.5)])
    arms(c, 'R', (20, FAR), (on - 7, {**FAR, 'hang': (0.430, -0.060, 0.180), 'point': (0.80, 0.0, 0.60), 'palm': (-0.58, -0.05, 0.80)}), (on - 1, {**AIMED, 'hang': (0.120, -0.080, 0.560), 'point': (0.10, -0.40, 0.91)}, 'in'), (on + 5, {**AIMED, 'hang': (-0.080, -0.130, 0.530), 'point': (-0.42, -0.38, 0.82)}, 'out'))
    arms(c, 'L', (18, {**RAISED, 'hang': (0.240, -0.060, 0.330)}), (on - 4, {**RAISED, 'hang': (0.280, -0.140, 0.290)}), (on + 6, {**WIDE, 'hang': (0.400, -0.160, 0.260)}))
    opens = path((0, 1.0), (10, 0.88), (28, 1.30), (on - 4, 1.36), (on, 1.62, 'snap'), (on + 6, 1.25), (n, 1.0))

    def layer(f, ch):
        k = float(opens(f)[0])
        ch['scale_works'] = np.array([k, k, 1.0 + 0.45 * (k - 1.0)])
        ch['works'] = np.array([0.0, 0.0, 200.0 * smooth(6, n, f) + 160.0 * smooth(on - 8, on + 8, f)])
    c.layer(layer)
    swings(c, on - 2, 1.0, 0.0, 1.0, 22.0)
    return c.mark(loose=on, snd_glass=[8, 22], snd_spark=on - 1)


def fan_2():
    """And from his other hand, that had nothing in it, another: palm first, across."""
    m = MOVES['nyar_fan_2']
    n, on = m['frames'], m['volley']['frame']
    c = shot('nyar_fan_2', n, 1, only=True, head=[(9, _head(1, 1, 22, 0)), (on + 1, _head(1, 0, -4, 0)), (on + 14, _head(1, 2, 2, -3)), (n - 8, _head(1, 0, 0, 0))],
             chest=[(10, (-4, 22, 0)), (on + 1, (1, -14, 0), 'in'), (on + 14, (-3, -8, 0)), (n - 10, (-3, 2, 0))], spine=[(10, (-2, 8, 0)), (on + 1, (3, -6, 0), 'in'), (n - 12, (0, 0, 0))], hips_rot=[(10, (0, 7, 0)), (on + 2, (0, -5, 0)), (n - 12, (0, 0, 0))],
             morph_smile=[(on + 4, 1.0), (n - 10, 0.5)])
    out = {**WIDE, 'hang': (0.470, -0.050, 0.190), 'point': (0.70, 0.36, 0.60), 'palm': (-0.66, -0.05, 0.75)}
    arms(c, 'L', (10, out), (on, way((0.140, -0.090, 0.570), (0.80, -0.60, 0.0), (0.10, 0.34, 0.93), (-0.95, -0.05, 0.12), 2.0, 0.0, (-6, 0, 4, 8), 13.0), 'in'),
         (on + 6, way((-0.120, -0.180, 0.480), (0.80, -0.60, 0.1), (-0.62, 0.22, 0.75), (-0.78, 0.0, -0.62), 14.0, 8.0, (-6, 0, 6, 12), 9.0), 'out'), (on + 20, {**OFFERED, 'hang': (0.060, -0.300, 0.400)}))
    arms(c, 'R', (10, {**SHOWS, 'hang': (0.150, -0.250, 0.340)}), (on + 4, {**WIDE_ROD, 'hang': (0.330, -0.200, 0.250)}), (on + 20, {**SHOWS, 'hang': (0.150, -0.260, 0.330)}))
    swings(c, on, -1.0, 0.0, 1.0, 26.0)
    return idles(c.mark(loose=on, snd_glass=7, snd_spark=on - 1), much=lambda f: smooth(on + 18, n, f))


def eye():
    """"The languid sparkle of capricious humour": he bends a little, to see you better, and goes on looking. He likes you."""
    m = MOVES['nyar_eye']
    n, (on, off) = m['frames'], m['effect']['window']
    c = shot('nyar_eye', n, 1, only=True, head=[(12, _head(1, 3, 10, 7)), (on, (3, 0, 0)), (on + 14, (5, 5, 8)), (off - 6, (4, -4, -7)), (off + 8, (0, 0, -2)), (n - 10, _head(1, 0, 0, 0))], neck=[(on, (6, 0, 0)), (off, (8, 0, 0)), (n - 14, (0, 0, 0))],
             chest=[(on, (6, 0, 0)), (off, (9, 0, 0)), (n - 14, (-4, 1, 0))], spine=[(on, (7, 0, 0)), (off, (9, 0, 0)), (n - 14, (0, 0, 0))], hips=[(on, (0, -0.010, -0.040)), (off, (0, -0.014, -0.050)), (n - 14, (0, 0, 0))],
             morph_smile=[(on, 0.5), (on + 16, 1.0), (off, 1.0), (n - 8, 0.4)], morph_brow=[(on, 0.7), (on + 14, 0.2), (off - 4, 0.9), (n - 14, 0.0)])
    arms(c, 'L', (on, {**OFFERED, 'hang': (0.200, -0.420, 0.260)}), (off - 8, {**OFFERED, 'hang': (0.150, -0.360, 0.320)}), (off + 8, {**OFFERED, 'hang': (0.180, -0.330, 0.320)}))
    arms(c, 'R', (on, {**LOW, 'hang': (0.180, -0.460, 0.180)}), (off, {**LOW, 'hang': (0.170, -0.440, 0.200)}))

    def layer(f, ch):
        k = held(f, on - 6, on + 8, off - 4, off + 8)
        ch.add('fingersL', [24.0 * k * max(0.0, sin(0.20 * (f - on) - 0.75 * i)) for i in range(4)])
        ch.add('hips', (0.008 * k * sin(0.09 * (f - on)), 0.0, 0.0)).add('hips_rot', (0.0, 2.5 * k * sin(0.09 * (f - on) - 0.5), 0.0)).add('sweep', (1.6 * k * sin(0.09 * (f - on) - 1.0), 2.4 * k))
    return idles(c.layer(layer).mark(snd_laugh=on + 10), much=lambda f: 1.0 - held(f, 6, on, off + 10, n - 4))


def curtain(c, opens, lit, shuts, dark, hands_at=6):
    """The curtain of his robe is drawn from `opens` to `lit`, with the screen behind it, and drawn to from `shuts` to `dark`; and the light on it is never steady."""
    n = c.frames

    def layer(f, ch):
        knee = held(f, opens, lit, shuts + 4, dark)
        hem = held(f, opens + 5, lit + 7, shuts, dark - 4)
        beat = sin(0.9 * f) * sin(0.37 * f + 1.0)
        ch['open'] = np.array([knee + 0.02 * knee * beat, hem])
        k = smooth(opens + 6, lit + 2, f) * (1 - smooth(shuts + 2, dark - 2, f))
        ch['scale_screen'] = np.array([max(k, kit.GONE), max(min(1.0, 1.6 * k), kit.GONE), 1.0 if k > 0 else kit.GONE])
        ch.add('bell', (5.0 * knee,)).add('sweep', (0.0, 2.0 * knee))
    return c.layer(layer)


def screen():
    """His robe is a curtain; it is drawn; and the light comes out of it, and goes round the hall."""
    m = MOVES['nyar_screen']
    n, (on, off) = m['frames'], m['sweep']['window']
    c = shot('nyar_screen', n, 1, only=True, head=[(16, _head(1, 17, 0, 0)), (on - 6, _head(1, -5, 0, 0)), (on + 4, (-6, 9, -3)), (off, (-4, -13, 3)), (n - 16, _head(1, 4, 0, 0))],
             chest=[(18, (7, 0, 0)), (on, (-9, 3, 0)), (off, (-8, -5, 0)), (n - 14, (-1, 1, 0))], spine=[(18, (6, 0, 0)), (on, (-4, 2, 0)), (off, (-3, -3, 0)), (n - 14, (0, 0, 0))], hips=[(18, (0, -0.02, -0.02)), (on, (0, 0.0, -0.05)), (off, (0, 0, -0.05)), (n - 12, (0, 0, 0))],
             morph_smile=[(on, 1.0), (off, 0.8), (n - 8, 0.4)], morph_brow=[(on, 0.6), (off, 0.2), (n - 20, 0.0)])
    arms(c, 'L', (20, AT_KNEE), (on - 8, {**WIDE, 'hang': (0.400, -0.360, 0.220)}), (on + 4, WIDE), (off, {**WIDE, 'hang': (0.480, -0.130, 0.130), 'point': (0.84, 0.06, 0.52)}), (off + 16, {**AT_KNEE, 'hang': (0.120, -0.480, 0.250)}))
    arms(c, 'R', (20, KNEE_ROD), (on - 8, {**WIDE_ROD, 'hang': (0.390, -0.340, 0.200)}), (on + 6, WIDE_ROD), (off, {**WIDE_ROD, 'hang': (0.450, -0.170, 0.120)}), (off + 16, {**KNEE_ROD, 'hang': (0.120, -0.460, 0.250)}))
    curtain(c, 22, on - 4, off + 2, off + 22)

    def layer(f, ch):
        k = held(f, on - 6, on + 4, off - 4, off + 8)
        ch.add('hangL', (0.0, 0.010 * k * sin(0.21 * f), 0.0)).add('hangR', (0.0, 0.010 * k * sin(0.19 * f + 1), 0.0)).add('fingersL', [9.0 * k * sin(0.21 * f - 0.7 * i) for i in range(4)]).add('sweep', (3.0 * k * sin(0.10 * (f - on)), 0.0))
    return idles(c.layer(layer).mark(snd_linen=[14, off + 4], snd_screen=on - 14), much=lambda f: 1.0 - smooth(4, 16, f) + smooth(n - 14, n, f))


def dream():
    """He opens it again for them, and shows them down with his hand, as one shows down somebody from a carriage."""
    m = MOVES['nyar_dream']
    n, on = m['frames'], m['cloud']['frame']
    c = shot('nyar_dream', n, 1, only=True, head=[(16, _head(1, 17, 4, 0)), (on - 6, _head(1, 15, 8, 4)), (on + 6, _head(1, -2, 5, -6)), (on + 20, _head(1, 0, -4, -4)), (n - 10, _head(1, 0, 0, 0))],
             chest=[(18, (8, 3, 0)), (on - 4, (4, -6, 0)), (on + 6, (-3, 9, 0)), (n - 14, (-3, 2, 0))], spine=[(18, (6, 0, 0)), (on + 6, (-1, 3, 0)), (n - 14, (0, 0, 0))], hips=[(18, (0, -0.02, -0.03)), (on + 8, (0, 0, -0.03)), (n - 14, (0, 0, 0))], morph_smile=[(on + 6, 1.0), (n - 10, 0.4)])
    arms(c, 'L', (18, AT_KNEE), (on - 10, {**AT_KNEE, 'hang': (0.140, -0.470, 0.290), 'palm': (-0.70, 0.62, 0.10)}), (on + 4, USHERS), (on + 14, {**USHERS, 'hang': (0.370, -0.220, 0.320)}), (on + 26, {**USHERS, 'hang': (0.300, -0.250, 0.330)}))
    arms(c, 'R', (18, KNEE_ROD), (on - 8, {**WIDE_ROD, 'hang': (0.390, -0.330, 0.200)}), (on + 12, WIDE_ROD), (on + 26, {**WIDE_ROD, 'hang': (0.330, -0.300, 0.220)}))
    curtain(c, 20, on - 8, on + 12, on + 32)
    swings(c, on, 1.0, 0.0, 0.5)
    return idles(c.mark(snd_linen=[14, on + 14], snd_screen=on - 16), much=lambda f: 1.0 - smooth(4, 16, f) + smooth(n - 14, n, f))


def clips(sk, mod):
    return [instruments(), calls(), sparks(), *(make(k) for make in (vanish, glare, pharaoh) for k in range(2)), fan(), fan_2(), eye(), screen(), dream()]
