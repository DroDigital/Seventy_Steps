"""
What the window does to you (docs/creature_models/zann_window_thing.md, Phase 19b; data/bossMovesLast.ts): its wind, its dark and the chord that is
in it, the shriek of the viol and the notes, in both halves of the fight; and what only he plays: the fan of nine, the frenzy, and the bow swung
out over the sill. The wind is always drawn in before it is blown: the curtains go out into the dark, and the leaves after them.
"""

from __future__ import annotations

from math import sin

import numpy as np

import zann_kit as kit
from zann_kit import MOVES, breathing, bump, held, path, rest, rung, shot, smooth
from zann_life import shutter


def _jolt(c, at, pitch, dy=0.0, roll=0.0, beat=26.0, decay=9.0):
    """The whole of it thrown by what has just gone out of it."""
    n = c.frames

    def layer(f, ch):
        r, later = (rung(f - at - d, beat, decay) * (1 - smooth(n - 12, n, f)) for d in (0, 3))
        ch.add('frame_rot', (pitch * r, 0.4 * roll * later, roll * r)).add('frame', (0.0, dy * abs(r), -0.012 * pitch * later))
    return c.layer(layer)


def _bow(c, *keys):
    """The bow led by hand: (frame, metres along it from its middle toward the frog, up the strings, off them[, ease])."""
    way = path(*((f, (x, y, z), *e) for f, x, y, z, *e in keys))
    return c.layer(lambda f, ch: ch.add('bow', way(f)))


def _bends(c, **keys):
    """His trunk and his head led by hand, over what his playing does: each a list of (frame, (pitch, yaw, roll)), from nought and back to it."""
    ways = {n: path((0, (0, 0, 0)), *k, (c.frames, (0, 0, 0))) for n, k in keys.items()}

    def layer(f, ch):
        for n, way in ways.items():
            ch.add(n, way(f))
    return c.layer(layer)


def gale(stage):
    m = MOVES['zann_gale']
    n, (on, off) = m['frames'], m['hit']['window']
    c = shot('zann_gale', n, stage, windL=[(10, 0.1), (on - 6, -1.15), (on, -0.7, 'in'), (on + 5, 2.3, 'out'), (off + 6, 1.7), (off + 18, 0.9), (n - 14, 0.62)],
             windR=[(8, -0.1), (on - 7, -1.25), (on - 1, -0.6, 'in'), (on + 5, 2.4, 'out'), (off + 7, 1.6), (off + 19, 0.75), (n - 14, 0.60)],
             caseL=[(on - 5, 58.0 + 14 * stage, 'smooth'), (on - 1, 50.0 + 18 * stage), (on + 5, 163.0, 'out'), (on + 13, 146.0), (n - 12, 140.0)], caseR=[(on - 7, 40.0 + 34 * stage, 'smooth'), (on - 1, 36.0 + 34 * stage), (on + 5, 160.0, 'out'), (on + 14, 141.0), (n - 12, 131.0)],
             music=[(on - 8, 0.12), (on, 1.0, 'snap'), (off + 4, 0.8), (n - 14, 0.1 if not stage else 0.4)], shake=[(on - 4, 0.0), (on + 1, 1.8, 'snap'), (off + 12, 0.4), (n - 12, 0.0)],
             over=[(on - 6, 0.0), (on + 4, 1.5, 'out'), (off + 14, 0.7), (n - 6, 0.35)], parted=[(on - 6, 0.5), (on + 4, 1.12), (off + 14, 1.0)], dark=[(on - 4, (0, 0, 0)), (on, (0, 0, 0.9), 'snap'), (off + 6, (0, 0, 0.1)), (off + 14, (0, 0, 0))])
    shutter(c, on + 2)
    lean = path((0, (0, 0, 0)), (on - 5, (-6.5, 1.0, 1.4)), (on + 3, (6.0, 0.0, -1.0), 'out'), (off + 4, (3.0, 0.0, 0.6)), (n - 8, (0, 0, 0)))
    c.layer(lambda f, ch: ch.add('frame_rot', lean(f)).add('frame', (0.0, 0.0, -0.007 * lean(f)[0])))
    _jolt(c, on + 1, 1.5, 0.012, 1.4)
    c.mark(hit0=on, hit1=off, snd_draw=4, snd_gust=on - 1, snd_shutter=on + 2, snd_paper=on + 3)
    if stage:  # (he draws one long stroke in with the wind, and flings it out)
        _bow(c, (0, 0, 0, 0), (on - 4, 0.13, 0.04, 0), (on + 4, -0.25, 0.0, 0, 'out'), (off + 8, -0.17, 0.0, 0.0), (n - 10, 0, 0, 0))
        _bends(c, hips_rot=[(on - 5, (-7, 0, 0)), (on + 4, (7, 0, 0), 'out'), (off + 12, (3, 0, 0))], spine=[(on - 4, (-9, -9, 2)), (on + 5, (5, 12, -3), 'out'), (off + 14, (2, 4, 0))],
               chest=[(on - 3, (-6, -8, 2)), (on + 6, (3, 10, -3), 'out'), (off + 15, (2, 3, 0))], head=[(on - 3, (-13, 6, -5)), (on + 7, (4, -10, 9), 'out'), (off + 14, (4, 0, 2))], elbowR=[(on - 4, (0, 0.2, 0)), (on + 4, (0, -0.2, 0))])
    return breathing(c, stage, 0.0, vigour=lambda f: 1.0 - held(f, 2, 12, off + 4, n - 6))


DARK = {'over': 2.2, 'parted': 1.0, 'caseL': 88.0, 'caseR': 77.0, 'windL': 0.05, 'windR': 0.0}  # how the window stands in the dark it has made


def blackout():
    """The light goes: the leaves swing to, the strings die, and the dark comes in over the sill and does not stop. The chord begins where it ends."""
    m = MOVES['zann_blackout']
    n, at = m['frames'], m['effect']['window'][0]
    c = shot('zann_blackout', n, 0, windL=[(14, 0.7), (34, 0.0), (at, -0.20), (n - 16, 0.05)], windR=[(12, 0.5), (32, -0.05), (at, -0.28), (n - 16, 0.0)], music=[(8, 0.7), (26, 0.18), (at - 4, 0.0)], shake=[(8, 0.8), (26, 0.0)],
             over=[(14, 0.35), (at - 6, 1.5), (at + 6, 2.3), (n - 1, 2.2)], parted=[(20, 0.62), (at, 1.05), (n - 1, 1.0)], caseL=[(18, 143.0), (at - 2, 86.0, 'smooth'), (at + 4, 92.0), (n - 1, 88.0)],
             caseR=[(22, 133.0), (at + 1, 74.0, 'smooth'), (at + 7, 80.0), (n - 1, 77.0)], dark=[(10, (0, 0, 0)), (16, (0, 0, 0.55), 'snap'), (28, (0, 0, 0))])
    for name, v in DARK.items():  # (it is left so)
        c.keys[name] = [k for k in c.keys[name] if k[0] < n - 1] + [(float(n), np.ravel(v).astype(float), 'cr')]
    lean = path((0, (0, 0, 0)), (30, (3.0, -1.0, 1.2)), (at + 2, (5.5, 0.5, -0.8)), (n, (4.0, 0.0, 0.0)))
    c.layer(lambda f, ch: ch.add('frame_rot', lean(f)))
    c.mark(snd_creak=14, snd_hush=at - 14, snd_shutter=at)
    shutter(c, at)
    return breathing(c, 0, 0.0)


def chord():
    """Out of that dark all six strings at once: the ring goes out from under the sill, and everything that hangs is thrown from it."""
    m = MOVES['zann_chord']
    n, at = m['frames'], m['wave']['frame']
    c = shot('zann_chord', n, 0, windL=[(at - 3, -0.75), (at + 5, 1.7, 'out'), (at + 18, 0.9), (n - 13, 0.62)], windR=[(at - 4, -0.8), (at + 4, 1.8, 'out'), (at + 19, 0.7), (n - 13, 0.62)],
             music=[(at - 4, 0.0), (at, 1.35, 'snap'), (at + 14, 0.8), (n - 8, 0.0)], shake=[(at - 1, 0.0), (at + 1, 2.4, 'snap'), (at + 20, 0.5), (n - 10, 0.0)],
             dark=[(at - 2, (0, 0, 0)), (at, (0, 0, 1.3), 'snap'), (at + 14, (0, 0, 0.1)), (n - 10, (0, 0, 0))], over=[(at - 2, 2.4), (at + 7, 0.5, 'out'), (n - 14, 0.35)], parted=[(at - 2, 0.9), (at + 5, 1.1), (n - 12, 0.62)],
             caseL=[(at - 2, 80.0), (at + 5, 161.0, 'out'), (at + 15, 143.0)], caseR=[(at - 1, 70.0), (at + 6, 156.0, 'out'), (at + 17, 134.0)])
    for name, v in DARK.items():
        c.keys[name] = [(0.0, np.ravel(v).astype(float), 'cr')] + [k for k in c.keys[name] if k[0] > 0]
    lean = path((0, (4.0, 0, 0)), (at - 2, (-4.5, 0, 0)), (at + 3, (2.0, 0, 0), 'out'), (n - 12, (0, 0, 0)))
    c.layer(lambda f, ch: ch.add('frame_rot', lean(f)))
    _jolt(c, at, 3.2, 0.02, 1.0, 20, 9)
    return breathing(c.mark(snd_string=at, snd_glass=at + 4), 0, 0.0)


def shriek(stage):
    """One note held past bearing: the strings stand white and will not be still, the panes ring in their bars, and all of it is drawn thin toward the dark."""
    m = MOVES['zann_shriek']
    n, (on, off) = m['frames'], m['sanity']['window']
    c = shot('zann_shriek', n, stage, windL=[(on, -0.55), (on + 14, -1.0), (off - 4, -1.15), (off + 8, 0.9), (n - 13, 0.62)], windR=[(on - 2, -0.6), (on + 12, -1.1), (off - 3, -1.05), (off + 9, 1.0), (n - 13, 0.62)],
             music=[(on - 6, 0.5), (on, 1.5, 'in'), (off, 1.6), (off + 9, 0.35), (n - 8, 0.05 if not stage else 0.42)], shake=[(on - 3, 0.4), (on + 2, 2.6), (off - 1, 3.0), (off + 8, 0.4), (n - 10, 0.0)],
             dark=[(on - 3, (0, 0, 0)), (on + 2, (0, 0, 0.55)), (on + 16, (0, 0, 0.35)), (off - 2, (0, 0, 0.8)), (off + 8, (0, 0, 0))], over=[(on, 0.1), (off, 0.0), (off + 14, 0.35)],
             caseL=[(on + 4, 118.0), (off, 108.0), (off + 10, 147.0)], caseR=[(on + 6, 106.0), (off, 98.0), (off + 11, 138.0)], parted=[(on + 4, 0.95), (off, 1.0)])
    lean = path((0, (0, 0, 0)), (on - 4, (2.5, 0, 0)), (on + 4, (-5.0, 0, 0)), (off, (-7.0, 0, 0)), (off + 9, (2.0, 0, 0)), (n - 8, (0, 0, 0)))

    def rings(f, ch):
        k = held(f, on - 3, on + 3, off - 2, off + 8)
        ch.add('frame_rot', lean(f) + k * np.array([0.5 * sin(1.9 * f), 0.35 * sin(2.3 * f + 1), 0.7 * sin(1.55 * f)]))
        ch.add('caseL', (k * 4.5 * sin(2.1 * f),)).add('caseR', (k * 4.0 * sin(1.8 * f + 2.0),)).add('shut', (k * 5.0 * sin(1.7 * f),))
    c.layer(rings).mark(snd_glass=on + 6, snd_west=off + 10)
    if stage:  # (high on the strings, the bow all but still and shaking, his head thrown back)
        def screams(f, ch):
            k = held(f, on - 6, on + 2, off - 2, off + 12)
            ch.add('bow', (k * 0.045 * sin(1.35 * f), 0.05 * k, 0.0)).add('handL', (0.0, -0.085 * k + 0.012 * k * sin(1.6 * f), 0.0)).add('elbowR', (0.0, 0.15 * k, 0.0)).add('pointL', (0.0, -0.55 * k, 0.0)).add('elbowL', (0.0, 0.35 * k, 0.0))
        c.layer(screams)
        _bends(c, hips_rot=[(on, (-3, 0, 0)), (off, (-4, 0, 0)), (off + 10, (5, 0, 0))], spine=[(on + 2, (-9, -4, 0)), (off, (-12, -6, 2)), (off + 11, (6, 2, 0))], chest=[(on + 3, (-9, -3, 0)), (off, (-11, -5, 2)), (off + 12, (5, 2, 0))],
               neck=[(on + 4, (-10, 0, 3)), (off, (-13, 2, 5)), (off + 13, (5, 0, 0))], head=[(on + 5, (-17, 5, 8)), (on + 15, (-20, 1, 4)), (off, (-22, 6, 9)), (off + 14, (12, 0, -3))])
    return breathing(c, stage, 0.0, vigour=lambda f: 1.0 - held(f, 1, on, off + 2, n - 6))


def notes(stage):
    """Five notes struck out of the dark, one on the heels of another: it holds its breath, and they come."""
    m = MOVES['zann_notes']
    n, go = m['frames'], m['volley']['frame']
    c = shot('zann_notes', n, stage, windL=[(16, 0.2), (go - 6, -0.55), (go + 4, 1.35, 'out'), (go + 18, 0.7)], windR=[(18, 0.1), (go - 5, -0.65), (go + 4, 1.25, 'out'), (go + 20, 0.6)],
             music=[(go - 24, 0.15), (go - 12, 0.7), (go - 4, 0.25), (go, 1.4, 'snap'), (go + 16, 0.7), (n - 10, 0.0 if not stage else 0.42)], shake=[(go - 12, 0.5), (go - 3, 0.0), (go + 1, 2.0, 'snap'), (go + 18, 0.3), (n - 12, 0.0)],
             dark=[(go - 16, (0, 0, 0)), (go - 10, (0, 0, 0.4)), (go - 3, (0, 0, 0.1)), (go, (0, 0, 1.0), 'snap'), (go + 12, (0, 0, 0))], parted=[(go - 6, 0.7), (go + 3, 1.05), (go + 22, 0.7 if not stage else 1.0)],
             caseL=[(go - 6, 116.0), (go + 5, 152.0, 'out'), (go + 18, 139.0)], caseR=[(go - 8, 104.0), (go + 6, 146.0, 'out'), (go + 19, 130.0)])
    lean = path((0, (0, 0, 0)), (go - 5, (-4.0, 0, 1.0)), (go + 3, (3.6, 0, -0.6), 'out'), (go + 18, (0.5, 0, 0)), (n - 8, (0, 0, 0)))
    c.layer(lambda f, ch: ch.add('frame_rot', lean(f)))
    _jolt(c, go, 1.6, 0.006, 0.8, 16, 9)
    c.mark(loose=go, snd_string=[go - 14, go - 7, go], snd_paper=go + 5)
    if stage:  # (five short strokes that leave the strings)
        def struck(f, ch):
            k = held(f, go - 16, go - 10, go + 14, go + 24)
            hop = abs(sin(np.pi * (f - go) / 7.0))
            ch.add('bow', (0.075 * k * sin(np.pi * (f - go) / 7.0 + 1.57), 0.01 * k, 0.030 * k * hop)).add('head', (7.0 * k * (1.0 - hop), 0.0, 0.0)).add('chest', (2.5 * k * (1.0 - hop), 0.0, 0.0)).add('clavR', (0.0, 0.0, 4.0 * k * hop))
        c.layer(struck)
        _bends(c, hips_rot=[(go - 8, (-4, 0, 0)), (go + 4, (7, 0, 0), 'out'), (go + 22, (2, 0, 0))], spine=[(go - 7, (-6, -8, 0)), (go + 5, (7, 5, 0), 'out'), (go + 22, (2, 0, 0))], head=[(go - 6, (-8, 10, -6)), (go + 6, (9, -10, 5), 'out'), (go + 24, (0, 0, 0))])
    return breathing(c, stage, 0.0, vigour=lambda f: 1.0 - held(f, go - 22, go - 14, go + 16, n - 6))


def music():
    """One stroke with all of the bow, and all of him behind it, from one side of the window to the other: nine notes, one to each breadth of it."""
    m = MOVES['zann_music']
    n, go = m['frames'], m['volley']['frame']
    c = shot('zann_music', n, 1, only=True, windL=[(go - 10, -0.2), (go + 6, 1.5, 'out'), (go + 22, 0.7)], windR=[(go - 8, -0.4), (go + 7, 1.4, 'out'), (go + 22, 0.6)], music=[(go - 20, 0.8), (go - 6, 0.5), (go, 1.4, 'snap'), (go + 20, 0.9), (n - 10, 0.42)],
             shake=[(go - 8, 0.4), (go + 1, 2.2, 'snap'), (go + 22, 0.6), (n - 10, 0.0)], dark=[(go - 4, (0, 0, 0)), (go, (0, 0, 0.8), 'snap'), (go + 14, (0, 0, 0))], caseL=[(go - 4, 126.0), (go + 7, 156.0, 'out'), (go + 22, 140.0)], caseR=[(go - 6, 114.0), (go + 5, 150.0, 'out'), (go + 20, 131.0)])
    _bow(c, (0, 0, 0, 0), (16, -0.20, 0.02, 0), (go - 6, 0.130, 0.045, 0), (go - 1, 0.135, 0.045, 0), (go + 10, -0.235, 0.0, 0, 'out'), (go + 18, -0.250, 0.01, 0.05), (go + 28, -0.10, 0.03, 0.03), (n - 8, 0, 0, 0))
    _bends(c, hips_rot=[(go - 8, (1, -4, -5)), (go + 9, (6, 6, 6), 'out'), (go + 24, (1, 1, 1))], spine=[(go - 7, (0, -10, -5)), (go + 10, (7, 15, 5), 'out'), (go + 25, (2, 3, 1))], chest=[(go - 6, (-1, -9, -5)), (go + 11, (5, 15, 4), 'out'), (go + 26, (1, 3, 1))],
           neck=[(go - 5, (-3, 8, -4)), (go + 12, (2, -7, 3), 'out')], head=[(go - 5, (-9, 14, -8)), (go + 5, (6, 2, 0)), (go + 13, (5, -16, 9), 'out'), (go + 28, (0, 0, 0))], viol_rot=[(go - 6, (0, -5, 3)), (go + 10, (1, 5, -3), 'out')])
    lean = path((0, (0, 0, 0)), (go - 6, (-2.0, -2.0, -2.2)), (go + 7, (2.4, 2.2, 2.4), 'out'), (n - 10, (0, 0, 0)))
    c.layer(lambda f, ch: ch.add('frame_rot', lean(f)))
    return breathing(_jolt(c, go + 1, 1.0, 0.005, -1.0).mark(loose=go, snd_string=[14, go - 1], snd_paper=go + 8), 1, 0.0, vigour=lambda f: 1.0 - held(f, 2, 14, go + 24, n - 5))


def frenzy():
    """"Louder and louder, wilder and wilder": the playing "had become a blind, mechanical, unrecognizable orgy". The notes go out with the strokes, and the window rocks with them."""
    m = MOVES['zann_frenzy']
    n, (on, off) = m['frames'], m['barrage']['window']
    every = m['barrage']['every']
    c = shot('zann_frenzy', n, 1, only=True, windL=[(on - 10, -0.4), (on + 6, 1.3), (on + 24, 0.5), (on + 40, 1.6), (off - 8, 0.7), (off + 8, 1.4), (off + 26, 0.5)], windR=[(on - 8, -0.6), (on + 10, 1.5), (on + 28, 0.4), (on + 48, 1.4), (off, 0.6), (off + 12, 1.2), (off + 28, 0.62)],
             music=[(on - 16, 0.7), (on, 1.4), (off, 1.6), (off + 12, 0.5), (n - 12, 0.42)], shake=[(on - 10, 0.8), (on, 2.2), (off, 2.8), (off + 14, 0.5), (n - 12, 0.0)], dark=[(on - 6, (0, 0, 0)), (on, (0, 0, 0.8)), (on + 18, (0, 0, 0.25)), (on + 36, (0, 0, 0.9)), (on + 54, (0, 0, 0.3)), (off, (0, 0, 1.0)), (off + 12, (0, 0, 0))],
             over=[(on, 0.8), (off, 1.1), (off + 24, 0.35)], parted=[(on, 1.12), (off, 1.12)])
    strike = np.pi / every  # (a stroke to each volley of notes)

    def wild(f, ch):
        k = held(f, on - 20, on - 4, off, off + 16)
        p = strike * (f - on)
        s, late, later = np.arcsin(0.95 * np.cos(p)) / 1.2532, np.cos(p - 0.5), np.cos(p - 1.0)
        beat = 1.0 - abs(np.cos(p - 0.3))
        slow = sin(0.061 * (f - on))
        ch.add('bow', (k * (0.165 * s - 0.045), 0.03 * k * slow, 0.0)).add('bow_rot', (0.0, 5.0 * k * late, 9.0 * k * sin(0.19 * f)))
        ch.add('hips_rot', (k * (4.5 * beat - 3.0), 3.0 * k * late, 5.0 * k * slow)).add('spine', (k * (5.5 * beat - 5.0), 7.0 * k * late, -4.0 * k * late + 3.0 * k * slow)).add('chest', (k * (4.5 * beat - 4.0), 8.0 * k * late, -5.0 * k * late))
        ch.add('neck', (6.0 * k * later, -5.0 * k * later, 4.0 * k * later)).add('head', (k * (14.0 * np.cos(p - 1.2) - 5.0), -10.0 * k * later, 12.0 * k * np.cos(p - 1.6)))
        ch.add('clavR', (0.0, 9.0 * k * s, 6.0 * k * late)).add('elbowR', (-0.25 * k, 0.35 * k * s, 0.0)).add('elbowL', (-0.30 * k, -0.55 * k, -0.30 * k)).add('handL', (0.0, 0.035 * k * np.tanh(3.0 * sin(0.22 * f)), 0.0)).add('viol_rot', (1.5 * k * beat, 3.5 * k * late, 2.0 * k * late - 3.0 * k))
        ch.add('knees', (3.0 * k * later,)).add('footL', (0.0, 0.022 * k * max(0.0, np.cos(p)), 0.0)).add('footR', (0.0, 0.0, 0.0))
        ch.add('frame', (0.02 * k * late, 0.010 * k * abs(late), 0.0)).add('frame_rot', (1.4 * k * np.cos(2 * p), 1.8 * k * later, 3.4 * k * np.cos(p - 0.7)))
        ch.add('caseL', (k * (16.0 * np.cos(p - 1.1) - 9.0),)).add('caseR', (k * (17.0 * np.cos(p + 0.8) - 10.0),))
    c.layer(wild)
    shutter(c, on + 1, off - 16).mark(snd_shutter=[on + 1, off - 16], snd_glass=[on + 20, off - 4], snd_paper=[on + 8, on + 44], snd_string=on - 14)
    _bends(c, hips_rot=[(on - 14, (-5, 0, 0)), (on, (0, 0, 0)), (off + 10, (7, 0, 2)), (off + 26, (3, 0, 0))], spine=[(on - 14, (-7, 0, 0)), (on, (0, 0, 0)), (off + 12, (8, 0, 2)), (off + 28, (3, 0, 0))], head=[(on - 12, (-12, 0, 6)), (on, (0, 0, 0)), (off + 14, (16, 0, -4)), (off + 32, (4, 0, 0))])
    return breathing(c, 1, 0.0, vigour=lambda f: 1.0 - held(f, 6, on - 14, off + 6, n - 8))


def bow():
    """He takes the bow off the strings and swings it out over the sill, from his right hand across to his left, and what goes out along it goes across the room."""
    m = MOVES['zann_bow']
    n, (on, off) = m['frames'], m['sweep']['window']
    c = shot('zann_bow', n, 1, only=True, windL=[(on - 12, 0.0), (on + 6, 0.9), (off, 1.6), (off + 16, 0.6)], windR=[(on - 12, -0.2), (on + 4, 1.6), (off, 0.7), (off + 14, 0.6)], music=[(on - 18, 0.2), (on - 2, 0.2), (on + 3, 1.3), (off, 1.2), (off + 12, 0.42)], shake=[(on - 6, 0.0), (on + 3, 1.8), (off, 1.5), (off + 12, 0.0)],
             dark=[(on - 4, (0, 0, 0)), (on + 2, (0, 0, 0.6)), (off - 4, (0, 0, 0.4)), (off + 8, (0, 0, 0))], tieR=[(on - 32, 1.0), (on - 24, 0.0, 'smooth'), (off + 14, 0.0), (off + 24, 1.0, 'smooth')])
    # the wrist's place from his chair, and the way the bow's tip points: the hand goes as the bow asks of it, held as he holds it when he plays;
    # drawn back beside his head and no farther, or the curtain is before it
    hand = path((0, (-0.40, 0.56, 0.24)), (on - 18, (-0.38, 0.72, 0.26)), (on - 5, (-0.33, 0.95, 0.19)), (on + 2, (-0.36, 0.86, 0.26), 'in'), (on + 14, (-0.17, 0.78, 0.40)), (off, (0.12, 0.78, 0.36)), (off + 6, (0.15, 0.78, 0.32), 'out'), (off + 16, (-0.12, 0.70, 0.34)), (n, (-0.40, 0.56, 0.24)))
    tip = path((0, (1.0, 0.0, 0.0)), (on - 26, (0.96, 0.25, 0.10)), (on - 16, (0.45, 0.80, 0.40)), (on - 5, (-0.55, 0.72, 0.42)), (on + 2, (-0.72, 0.14, 0.68), 'in'), (on + 18, (0.05, 0.02, 1.0)), (off, (0.86, 0.03, 0.51)), (off + 6, (0.94, 0.10, 0.32), 'out'), (off + 18, (0.97, 0.16, 0.10)), (n, (1.0, 0.0, 0.0)))

    def swings(f, ch):
        ch['freeR'], ch['tip'] = hand(f), kit.unit(tip(f))
        ch['swung'] = np.array([held(f, on - 32, on - 24, off + 14, off + 24)])
    c.layer(swings)
    _bends(c, hips_rot=[(on - 6, (-4, -8, -6)), (on + 14, (5, 0, 0)), (off, (6, 9, 7)), (off + 18, (1, 1, 0))], spine=[(on - 5, (-6, -17, -6)), (on + 14, (6, -2, 0)), (off + 1, (7, 17, 6)), (off + 20, (1, 2, 0))], chest=[(on - 4, (-5, -18, -5)), (on + 15, (5, -3, 0)), (off + 2, (6, 17, 5)), (off + 21, (1, 2, 0))],
           neck=[(on - 4, (0, -8, 0)), (off + 2, (0, 7, 0))], head=[(on - 4, (2, -20, -6)), (on + 14, (8, -2, 0)), (off + 2, (3, 18, 8)), (off + 20, (2, 0, 0))], clavR=[(on - 5, (0, 12, 10)), (on + 14, (0, -10, 4)), (off, (0, -22, 0)), (off + 18, (0, 0, 0))], handL=[(on, (0, -0.05, 0)), (off, (0, -0.02, 0))])
    lean = path((0, (0, 0, 0)), (on - 4, (-1.5, -2.6, -2.4)), (on + 16, (3.0, 0, 0)), (off, (2.0, 3.0, 2.6)), (n - 10, (0, 0, 0)))
    c.layer(lambda f, ch: ch.add('frame_rot', lean(f)))
    return breathing(c.mark(snd_string=[on - 26, on], snd_glass=on + 20), 1, 0.0, vigour=lambda f: 1.0 - held(f, on - 38, on - 32, off + 24, n - 3))


def clips(sk, mod):
    return [gale(0), blackout(), chord(), shriek(0), notes(0), gale(1), shriek(1), notes(1), music(), frenzy(), bow()]
