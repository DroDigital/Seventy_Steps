"""
The Black Pharaoh come, and changed (docs/creature_models/nyarlathotep.md, Phase 20e). Down the lane between the giants comes somebody who is lit from above by
his own crown, and he is glad you came. At three fifths of him he puts out the lamps, and his robe is a curtain, and what is on the screen in it is this hall. At
three tenths he takes off his face, courteously, as one takes off a hat; behind it there is no head. The rest of that is nyarlathotep_eldritch's.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

import nyarlathotep_beats as beat
import nyarlathotep_kit as kit
from nyarlathotep_kit import MOVES, OFFERED, RAISED, SHOWS, arms, bump, held, path, rest, rung, shot, smooth
from nyarlathotep_pose import FACE
from nyarlathotep_shows import ALOFT, AT_KNEE, CROSSED, DRAWN, KNEE_ROD, OPENED, TOUCHING, USHERS, WIDE, WIDE_ROD, _head, curtain, swings
from nyarlathotep_ways import idles


def arrive():
    """He comes on, as at the head of a procession, and stops; and has something to show you."""
    n, STOPS = 480, 188
    z = path((0, -3.7), (150, -0.42, 'linear'), (STOPS, 0.0, 'out'), (n, 0.0))
    c = shot('arrive', n, 0, head=[(0, (6, 0, 0)), (120, (5, 0, 0)), (STOPS, (1, 0, 0)), (STOPS + 26, (4, 6, 9)), (232, _head(0, 13, -14, 6)), (290, _head(0, 11, -11, 3)), (318, (0, 0, -2)), (352, (13, 0, 3)), (380, (11, 2, 5)), (420, (0, 0, -3))],
             chest=[(150, (-4, 0, 0)), (240, (0, -7, 0)), (300, (-1, -5, 0)), (326, (-4, 5, 0)), (354, (6, 5, 0)), (384, (5, 4, 0)), (430, (-3, 2, 0))], spine=[(320, (0, 0, 0)), (354, (7, 0, 0)), (384, (5, 0, 0)), (430, (0, 0, 0))],
             morph_smile=[(140, 0.1), (STOPS + 20, 0.9), (260, 0.4), (330, 1.0), (430, 0.4)], morph_brow=[(STOPS, 0.0), (STOPS + 18, 0.9), (250, 0.1), (322, 0.8), (380, 0.0)])
    arms(c, 'R', (150, {**SHOWS, 'hang': (0.110, -0.320, 0.330)}), (226, DRAWN), (276, {**DRAWN, 'hang': (0.105, -0.260, 0.250)}), (316, {**SHOWS, 'hang': (0.080, -0.170, 0.400)}), (356, {**SHOWS, 'hang': (0.130, -0.320, 0.310)}))
    arms(c, 'L', (150, {**OFFERED, 'hang': (0.140, -0.440, 0.240)}), (232, TOUCHING), (256, {**TOUCHING, 'hang': (-0.110, -0.170, 0.375), 'point': (-0.66, 0.60, 0.45)}), (280, {**TOUCHING, 'hang': (-0.090, -0.240, 0.340)}),
         (300, {**TOUCHING, 'hang': (-0.100, -0.180, 0.360)}), (326, OPENED), (358, {**CROSSED, 'hang': (-0.090, -0.230, 0.310), 'curl': (20.0,), 'point': (-0.80, 0.42, 0.40)}), (390, {**CROSSED, 'hang': (-0.070, -0.250, 0.310), 'curl': (24.0,), 'point': (-0.80, 0.42, 0.40)}))
    c.key(0, rod=(0, 0, 0)).key(230, rod=(0, 0, 0)).key(262, rod=(-9, 0, 20)).key(292, rod=(6, 0, -14)).key(322, rod=(0, 0, 4)).key(n, rod=(0, 0, 0))
    spun = path((0, 0.0), (228, 0.0), (300, 520.0, 'smooth'), (n, 720.0, 'out'))

    def layer(f, ch):
        at, was = float(z(f)[0]), float(z(max(0, f - 6))[0])
        much = min(1.0, (at - was) / 0.13)
        p = tau * (at + 3.7) / 1.46
        ch['stand'] = np.array([0.0, at])
        ch.add('hips', (0.016 * much * sin(p), 0.012 * much * sin(2 * p + 0.9), 0.0)).add('hips_rot', (1.0 * much, 5.0 * much * sin(p + 1.5), 1.8 * much * sin(p)))
        ch.add('spine', (0.8 * much, -2.6 * much * sin(p + 1.2), -1.0 * much * sin(p - 0.2))).add('chest', (-1.0 * much, -4.0 * much * sin(p + 1.0), -1.2 * much * sin(p - 0.5))).add('head', (0.6 * much * sin(2 * p), 1.6 * much * sin(p + 0.7), 0.7 * much * sin(p - 0.9)))
        late = rung(f - STOPS + 8, 40, 16)
        ch.add('sweep', (2.2 * much * sin(p - 0.9), -8.0 * much - 1.6 * much * sin(2 * p - 0.5) + 6.0 * late)).add('bell', (0.8 * much * sin(2 * p + 0.3),)).add('flapL', (0.0, -7.0 * much + 7.0 * late)).add('flapR', (0.0, -7.0 * much + 7.0 * late))
        for s, d in (('L', 0.0), ('R', np.pi)):
            ch.add('foot' + s, (0.0, 0.055 * much * max(0.0, sin(p + d + 1.57)), 0.20 * much * sin(p + d)))
        ch['works'] = np.array([0.0, 0.0, float(spun(f)[0]) % 360.0])
        ch['scale_works'] = np.ones(3) * (1.0 + 0.16 * bump(f, 240, 330))
    c.layer(layer)
    swings(c, 322, 1.0, 0.0, 0.5)
    return idles(c.mark(whole=10, snd_step=[20, 52, 84, 118, 156], snd_glass=[232, 256, 282], snd_spark=314, snd_linen=350), much=lambda f: smooth(STOPS, STOPS + 30, f) * (1.0 - 0.7 * held(f, 220, 236, 390, 440)))


def pictures():
    """He puts out the lamps with a gesture, and draws the curtain, and stands aside a little from what is on it, as a lecturer does."""
    n, OUT, LIT, SHUT = 262, 50, 108, 220
    c = shot('phase@1', n, 0, head=[(12, _head(0, 13, 12, 4)), (26, (0, 0, -4)), (OUT - 8, (-9, 9, 5)), (OUT + 2, (-1, 3, 0)), (84, (17, 0, 0)), (LIT + 4, (-3, 0, 0)), (LIT + 34, (19, 6, 6)), (LIT + 66, (3, -2, -6)), (SHUT - 8, (2, 3, 4)), (SHUT + 16, (12, 0, 0)), (n - 22, _head(1))],
             chest=[(28, (-5, 4, 0)), (OUT - 6, (-9, 10, -3)), (OUT + 6, (-2, 5, 0)), (84, (8, 0, 0)), (LIT + 4, (-9, 0, 0)), (LIT + 40, (-4, 7, 0)), (SHUT - 6, (-6, 4, 0)), (SHUT + 16, (5, 0, 0)), (n - 22, (-3, 2, 0))],
             spine=[(OUT, (-2, 2, 0)), (86, (7, 0, 0)), (LIT + 6, (-4, 0, 0)), (LIT + 40, (1, 3, 0)), (SHUT + 14, (5, 0, 0)), (n - 22, (0, 0, 0))], hips=[(OUT, (0, 0.012, 0)), (86, (0, -0.02, -0.03)), (LIT + 4, (0, 0, -0.05)), (SHUT, (0, 0, -0.05)), (n - 22, (0, 0, 0))],
             morph_smile=[(14, 0.1), (28, 0.8), (OUT, 0.5), (LIT + 6, 1.0), (LIT + 60, 0.8), (n - 22, 0.35)], morph_brow=[(26, 0.7), (OUT + 6, 0.0), (LIT + 4, 0.9), (LIT + 44, 0.2), (LIT + 70, 0.8), (SHUT, 0.0)])
    high = {**ALOFT, 'hang': (0.215, 0.255, 0.270), 'point': (0.18, 0.90, 0.38), 'palm': (-0.20, -0.36, 0.90), 'curl': (4.0,), 'thumb': (0.0,), 'spread': (13.0,), 'fingers': (-6.0, 0.0, 4.0, 8.0)}
    arms(c, 'L', (20, {**OFFERED, 'hang': (0.180, -0.420, 0.260)}), (OUT - 8, high), (OUT + 1, {**high, 'hang': (0.200, 0.215, 0.290), 'curl': (128.0,), 'thumb': (56.0,), 'spread': (0.0,)}, 'in'), (OUT + 9, {**high, 'hang': (0.215, 0.100, 0.330), 'curl': (120.0,), 'thumb': (50.0,), 'spread': (0.0,)}),
         (84, AT_KNEE), (LIT + 2, WIDE), (LIT + 34, {**USHERS, 'hang': (0.250, -0.430, 0.260), 'point': (-0.10, -0.55, 0.83), 'palm': (-0.80, 0.48, 0.30)}), (LIT + 66, {**USHERS, 'hang': (0.340, -0.250, 0.320)}), (SHUT, {**WIDE, 'hang': (0.420, -0.300, 0.210)}), (SHUT + 18, {**AT_KNEE, 'hang': (0.100, -0.480, 0.260)}), (n - 24, OFFERED), end=False)
    arms(c, 'R', (24, {**SHOWS, 'hang': (0.130, -0.350, 0.300)}), (84, KNEE_ROD), (LIT + 4, WIDE_ROD), (LIT + 60, {**WIDE_ROD, 'hang': (0.420, -0.290, 0.170)}), (SHUT, WIDE_ROD), (SHUT + 18, {**KNEE_ROD, 'hang': (0.110, -0.470, 0.250)}), (n - 24, SHOWS), end=False)
    end = rest(1)
    for name in ('head', 'morph_smile', *(k for s in 'LR' for k in kit.put(s, OFFERED))):  # (and he stands as he does for the rest of it)
        c.keys[name] = [k for k in c.keys.get(name, []) if k[0] != n]
        c.key(n - 16, 'smooth', **{name: np.ravel(np.asarray(end[name], float))}).key(n, **{name: np.ravel(np.asarray(end[name], float))})
    curtain(c, 86, LIT, SHUT, SHUT + 22)
    swings(c, OUT, 0.0, -0.8)
    return idles(c.mark(whole=10, swap=n - 26, snd_dark=OUT, snd_linen=[88, SHUT + 4], snd_screen=LIT - 8), much=lambda f: 1.0 - held(f, 4, 20, SHUT, n - 10))


def doffs():
    """He looks at the place, and lets go of what he holds, and it stays where it was; and takes his face off, and there is no head."""
    b = beat
    n = b.FRAMES
    c = shot('phase', n, 1, only=True, head=[(b.STOPS, _head(1, 14, -8, 0)), (b.LETS - 2, (1, 0, -6)), (b.TAKES - 6, (0, 0, 0)), (n, (0, 0, 0))], neck=[(b.TAKES, (0, 0, 0))], chest=[(b.STOPS, (2, 0, 0)), (b.LETS, (-4, 0, 0)), (b.TAKES - 4, (0, 0, 0)), (b.DOWN, (0, 0, 0))],
             morph_smile=[(b.STOPS, 0.2), (b.LETS, 1.0), (b.DARK, 1.0)], morph_brow=[(b.LETS, 0.6), (b.TAKES, 0.0)])
    for name in ('head', 'chest', 'morph_smile', 'spine'):
        c.keys[name] = [k for k in c.keys.get(name, []) if k[0] != n]
    c.key(b.TAKES - 4, spine=(0, 0, 0)).key(n, spine=(0, 0, 0), chest=(0, 0, 0), head=(0, 0, 0), morph_smile=(1.0,))
    arms(c, 'L', (b.LETS, RAISED), end=False)
    open_ = {**SHOWS, 'curl': (24.0,), 'thumb': (4.0,), 'spread': (8.0,)}
    arms(c, 'R', (b.LETS - 6, {**SHOWS, 'hang': (0.170, -0.230, 0.350)}), (b.LETS + 3, {**open_, 'hang': (0.190, -0.260, 0.310)}), end=False)
    for s in 'LR':
        c.key(b.TAKES, 'smooth', **{'curl' + s: (12.0,), 'thumb' + s: (16.0,), 'spread' + s: (5.0,), 'fingers' + s: (0.0, 0.0, 2.0, 4.0)})
        c.key(b.TAKES, 'smooth', **{'elbow' + s: (0.80 if s == 'L' else -0.80, -0.55, 0.0)}).key(b.DOWN, 'smooth', **{'elbow' + s: (0.90 if s == 'L' else -0.90, -0.40, -0.2)})
        late = 0 if s == 'L' else 3
        c.key(0, **{'grasp' + s: (0.0,)}).key(b.LETS + late, **{'grasp' + s: (0.0,)}).key(b.TAKES - 3 + late, 'smooth', **{'grasp' + s: (1.0,)}).key(n, **{'grasp' + s: (1.0,)})
    up = np.array(FACE)
    c.key(0, face=up).key(b.TAKES + 4, face=up).key(b.OFF, 'in', face=up + [0, 0.055, 0.020]).key(b.OFF + 13, face=up + [0, 0.135, 0.150]).key(b.DOWN - 16, face=(0.0, 1.84, 0.40)).key(b.DOWN, 'out', face=b.HELD).key(n, face=b.HELD)
    c.key(0, face_rot=(0, 0, 0)).key(b.TAKES + 4, face_rot=(0, 0, 0)).key(b.OFF + 13, face_rot=(9, 0, 0)).key(b.DOWN - 16, face_rot=(13, 0, 3)).key(b.DOWN, face_rot=b.HELD_ROT).key(n, face_rot=b.HELD_ROT)
    c.key(0, tip=(0.0,)).key(b.OFF + 6, tip=(0.0,)).key(b.DOWN, 'smooth', tip=(72.0,)).key(n, tip=(72.0,))
    c.key(0, off=(0.0,)).key(b.TAKES, off=(0.0,)).key(b.TAKES + 6, 'smooth', off=(1.0,)).key(n, off=(1.0,))
    c.key(0, **{'let': (0.0,)}).key(b.LETS - 7, **{'let': (0.0,)}).key(b.LETS, 'smooth', **{'let': (1.0,)}).key(n, **{'let': (1.0,)})
    hung = np.array([-0.40, 1.50, 0.34])
    c.key(0, hung=hung).key(b.LETS, hung=hung).key(b.DARK, hung=hung + [-0.06, 0.10, 0.05]).key(n, hung=hung + [-0.07, 0.12, 0.05])
    c.key(0, hung_rot=(-86, 0, 0)).key(b.LETS, hung_rot=(-86, 0, 0)).key(b.DARK, hung_rot=(-92, 0, 40)).key(n, hung_rot=(-92, 0, 50))
    gone = lambda f, a, b_: max(1.0 - smooth(a, b_, f), kit.GONE)  # noqa: E731

    def layer(f, ch):
        ch['scale_nape'] = ch['scale_neck'] = np.full(3, gone(f, b.OFF - 4, b.OFF + 6))
        k = gone(f, b.DARK - 14, b.DARK + 2)  # (what he let go of goes out, and is drawn in on itself)
        ch['scale_instrument'] = ch['scale_works'] = np.array([k, k, k])
        ch['works'] = np.array([0.0, 0.0, 360.0 * 4 * f / n])
        t = 1.0 if f < b.DARK else kit.GONE  # (from here on it is in another hand)
        ch['scale_mask'] = ch['scale_pshent'] = np.full(3, t)
        a = held(f, b.FILLS - 24, b.FILLS, b.COVERS, b.COVERS + 6)  # and there is something in the robe
        for k_, (at, x, z) in enumerate(((b.FILLS - 20, 1.0, 0.2), (b.FILLS - 8, -1.0, -0.3), (b.FILLS + 4, 0.4, 0.9), (b.FILLS + 13, -0.6, 0.6))):
            r = rung(f - at, 24, 10)
            ch.add('sweep', (7.0 * x * r, 7.0 * z * r)).add('hips', (0.010 * x * r, 0.0, 0.008 * z * r))
        ch.add('bell', (9.0 * a + 2.0 * a * sin(0.8 * f),)).add('twirl', (5.0 * a * sin(0.33 * f),))
        ch.add('flapL', (9.0 * a * sin(0.5 * f), 8.0 * a * sin(0.41 * f + 1))).add('flapR', (9.0 * a * sin(0.46 * f + 2), 8.0 * a * sin(0.5 * f)))
        k = gone(f, b.COVERS - 4, b.COVERS + 9)  # the white linen gone under the grey, and his arms drawn in after it
        ch['size'] = np.array([k * (1.0 + 0.07 * a), k])
    end, unseen = rest(1), b.DARK + 6  # (there is nothing of him to see by now: he is brought back to how he stands, as a clip must be)
    for name in list(c.keys):
        keys = [k for k in c.keys[name] if k[0] < unseen]
        c.keys[name] = keys
        last = np.asarray(keys[-1][1], float)
        c.key(unseen, **{name: last}).key(n - 4, 'smooth', **{name: np.ravel(np.asarray(end.get(name, last if name in ('hung', 'hung_rot', 'face', 'face_rot') else np.zeros_like(last)), float))})
    return c.layer(layer)


def death():
    """Slain before he is anything else: he bows, and there is only the edge of him, and then not that."""
    n = MOVES['death']['frames']
    c = shot('death', n, 0, head=[(8, (-9, 0, 5)), (20, (14, -9, 3)), (34, (2, 0, -4)), (52, (24, 0, 0)), (n, (20, 0, 0))], chest=[(8, (-9, 4, 0)), (34, (0, 0, 0)), (54, (15, 0, 0))], spine=[(36, (0, 0, 0)), (54, (16, 0, 0))], hips=[(54, (0, -0.02, -0.07))],
             morph_smile=[(8, 0.0), (32, 1.0)])
    for name in ('head', 'chest', 'spine', 'hips', 'morph_smile'):
        c.keys[name] = c.keys[name][:-1]
    arms(c, 'L', (12, {**OPENED, 'hang': (0.310, -0.240, 0.250)}), (50, {**CROSSED, 'hang': (-0.080, -0.240, 0.310), 'curl': (18.0,), 'point': (-0.80, 0.42, 0.40)}), end=False)
    arms(c, 'R', (12, {**SHOWS, 'hang': (0.150, -0.220, 0.330)}), (52, {**WIDE_ROD, 'hang': (0.400, -0.280, 0.160)}), end=False)
    c.key(0, size=(1.0, 1.0)).key(56, size=(1.0, 1.0)).key(n - 5, 'in', size=(0.01, 1.04)).key(n, size=(0.001, 0.02))
    turn = path((0, 0.0), (50, 0.0), (n - 5, 130.0, 'in'), (n, 150.0))
    c.layer(lambda f, ch: ch.add('root_rot', (0.0, float(turn(f)[0]), 0.0)).add('twirl', (-16.0 * bump(f, 50, n),)))
    swings(c, 3, 0.0, 1.4)
    return c.mark(snd_linen=[2, 50], snd_step=n - 12)


def clips(sk, mod):
    return [arrive(), pictures(), doffs(), death()]
