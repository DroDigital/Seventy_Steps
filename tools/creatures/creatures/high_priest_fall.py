"""
The robed High Priest reeling, felled, coming before you, and undone (docs/creature_models/high_priest.md; Phase 16c, 2026-12-22):

- `stagger`: he slumps, the flute dropped out of one paw, and is gathered up again from within;
- `death` (only if he is felled in one burst, before his silk ever slips): the piping breaks, what was inside runs out of the middle of
  it, and the silk comes down empty: sleeves, robe, cape, the mask on the heap, and the flute last, rolling to rest (the game keeps them);
- `arrive`: heaped low on his dais he raises the flute under the mask and pipes; the left sleeve is held up and turned, something in it
  opens and closes, and "the figured silk slipped a trifle from one of the greyish-white paws", and is drawn over it again; then he comes
  up to his height, for his name;
- `phase`: the first body's half of the change (high_priest_change.py has its beats): the piping breaks off, a shudder runs up him, what is
  under the silk thrusts it out three times, the left paw is bare, and nobody moves; then the silk goes all at once, down and off, from
  round what rears out of it. `stagger@1` is the heap it leaves. Nothing bleeds and nothing cries out.
"""

from __future__ import annotations

from math import pi, sin

import numpy as np

import high_priest_change as change
from high_priest_blows import PLAYED, _piped, _to_mouth
from high_priest_clips import GAME, bump, done, ends, new
from keykit import Clip
from region_skin import smooth


def stagger(mod):
    """Reeling, he goes down into himself: the bell of the flute drops out of his right paw, the mask swings, and what is inside takes hold
    of the silk again from the hem up."""
    F = GAME['moves']['stagger']['frames']
    b = mod.CARRIED
    c = new(mod, 'stagger', F)
    c.key(4, 'out', chest=(-9, 6, 3), spine=(-5, 0, 0), hips_at=(0.02, 0.0, -0.07), breath=-1.0)
    c.key(6, 'out', head=(-10, -6, 4), neck=(-5, 0, 0))
    c.key(12, 'smooth', chest=(15, 4, -6), spine=(10, 0, -3), hips_at=(0.02, -0.03, 0.01), sink=0.17, breath=-0.8, hips=(0, 0, -5))
    c.key(15, 'smooth', head=(17, 6, -6), neck=(9, 0, 0))
    c.key(5, 'smooth', freeR=0.0, flute_way=b['flute_way'])
    c.key(11, 'smooth', freeR=1.0, pawR_at=(-0.46, 0.72, 0.52), pawR_way=(0.0, -0.80, 0.55), pawR_back=(-0.95, 0.1, 0.0))
    c.key(14, 'smooth', flute_way=(-0.42, -0.90, 0.12), flute_at=(0.05, 0.80, 0.58))
    c.key(19, 'smooth', pawR_at=(-0.44, 0.68, 0.50), flute_way=(-0.55, -0.82, 0.16))
    c.key(24, 'smooth', chest=(5, 0, 1), spine=(2, 0, 0), hips_at=(-0.01, -0.01, 0.0), sink=0.03, breath=1.1, hips=(0, 0, 2))
    c.key(27, 'smooth', head=(8, 0, 1), neck=(5, 0, 0))
    c.key(29, 'smooth', freeR=0.0, pawR_at=(-0.40, 0.78, 0.56), flute_way=b['flute_way'], flute_at=b['flute_at'])

    def silk(f, ch):
        e = ends(f, F, 6)
        ch['ripple'] = np.array([0.045 * e, 30.0 * f])
        ch['bulA'] = np.array([20.0 + 9.0 * f, 0.35 + 0.018 * f, 0.11 * bump(f, 17, 11)])
        ch.add('swL', 0.11 * bump(f, 15, 8))
        ch.add('swR', 0.10 * bump(f, 20, 8))
        ch.add('swirl', 8.0 * bump(f, 9, 8) - 7.0 * bump(f, 21, 9))
        ch['stir'] = np.array([0.0, 0.06 * bump(f, 19, 7), 0.0])
    c.layer(silk)
    return done(mod, c)


EMPTY = {  # the heap a burst leaves, what `death` ends in
    'sink': 1.0, 'fallL': (1.0, 1.0, 1.0), 'fallR': (1.0, 1.0, 1.0), 'flute_on': 0.0, 'breath': 0.0, 'held': 1.0,
    'hips': (0.0, 0.0, 0.0), 'chest': (0.0, 0.0, 0.0), 'neck': (0.0, 0.0, 0.0), 'head': (0.0, 0.0, 0.0),
}


def death(mod):
    """Felled at one burst. The flute jerks from the mask, he swells once, and what held the silk up runs out of its middle: the waist goes in
    first, the sleeves drop, the robe comes down round nothing, the mask hangs a moment and settles on the heap, and the flute rolls."""
    F = GAME['moves']['death']['frames']
    b = mod.CARRIED
    c = new(mod, 'death', F)
    c.base = {**c.base, 'layL': np.array((0.62, 0.20, 58.0, 24.0)), 'layR': np.array((-0.60, 0.04, -80.0, -26.0)), 'held': np.array(1.0)}
    c.base.update(scale_bare=np.array(0.02), scale_bareTip=np.array(0.02))  # (not nothing: what cuts the dead is carried back through a bone's size)
    c.key(5, 'out', chest=(-10, 5, 3), spine=(-6, 0, 0), hips_at=(0.0, 0.02, -0.06), breath=2.2, flute_at=(0.02, 1.04, 0.62), flute_way=(-0.75, -0.05, 0.45))
    c.key(8, 'out', head=(-13, -8, 5), neck=(-6, 0, 0))
    c.key(15, 'smooth', chest=(4, -5, -4), spine=(3, 0, 0), hips_at=(0.02, -0.01, 0.0), breath=0.4, sink=0.02, flute_way=(-0.88, -0.45, 0.2),
          flute_at=(-0.05, 0.90, 0.59))
    c.key(26, 'in', breath=-3.4, chest=(15, 4, 5), spine=(9, 0, 3), sink=0.20, hips_at=(0.0, -0.03, 0.02))
    c.key(20, 'smooth', head=(10, 6, -5), neck=(5, 0, 0), flute_on=1.0, late_mask=0.0, head_at=(0, 0, 0))
    c.key(33, 'smooth', head=(20, 12, 8), neck=(11, 0, 0))
    c.key(36, 'linear', sink=0.50, breath=-1.6, chest=(12, 2, 3), spine=(7, 0, 2), hips_at=(0, 0, 0))
    c.key(55, 'linear', sink=0.95, breath=-0.3, chest=(2, 0, 0), spine=(1, 0, 0))
    c.key(61, 'out', sink=1.0, breath=0.0, chest=(0, 0, 0), spine=(0, 0, 0))
    # the mask comes down last, on the air under it
    c.key(40, 'smooth', late_mask=1.0, head_at=(0.02, 0.05, 0.03))
    c.key(54, 'smooth', late_mask=0.9, head_at=(0.03, 0.15, 0.05))
    c.key(61, 'smooth', head=(4, 14, 9), neck=(3, 0, 0))
    c.key(70, 'smooth', late_mask=0.0, head=(0, 16, 6), neck=(0, 0, 0), head_at=(0.02, 0.02, 0.03))
    # the sleeves drop out of what filled them: the left first, each from the paw up
    c.key(19, 'smooth', fallL=(0, 0, 0), freeL=0.0)
    c.key(25, 'smooth', fallR=(0, 0, 0), freeR=0.0)
    c.key(35, 'in', fallL=(0.18, 0.36, 0.58))
    c.key(43, 'in', fallR=(0.18, 0.38, 0.60))
    c.key(48, 'linear', fallL=(0.82, 0.95, 1.0))
    c.key(56, 'linear', fallR=(0.86, 0.96, 1.0))
    c.key(54, 'out', fallL=(1, 1, 1))
    c.key(61, 'out', fallR=(1, 1, 1))
    # the flute falls when the paws have gone from it, strikes the heap, turns over its bell and rolls off to rest
    c.key(27, 'smooth', flute_on=0.6, flute_at=(-0.05, 0.86, 0.60), flute_way=(-0.88, -0.50, 0.22), flute_up=b['flute_up'])
    c.key(43, 'in', flute_on=0.0, flute_at=(-0.26, 0.36, 0.80), flute_way=(-0.80, -0.34, 0.50), flute_up=(-0.3, 0.8, 0.4))
    c.key(50, 'out', flute_at=(-0.32, 0.42, 0.90), flute_way=(-0.88, 0.12, 0.50), flute_up=(0.1, 0.5, -0.85))
    c.key(59, 'in', flute_at=(-0.38, 0.09, 1.02), flute_way=(-0.90, -0.05, 0.42), flute_up=(0.35, -0.3, -0.88))
    c.key(68, 'smooth', flute_at=(-0.42, 0.045, 1.10), flute_way=(-0.93, 0.0, 0.36), flute_up=(0.1, -0.98, 0.25))
    c.key(78, 'smooth', flute_at=(-0.45, 0.04, 1.14), flute_way=(-0.94, 0.0, 0.33), flute_up=(-0.2, -0.45, 0.88))

    def silk(f, ch):
        ch['ripple'] = np.array([0.05 * smooth(0, 8, f) * smooth(72, 54, f), 28.0 * f])
        ch['bulA'] = np.array([170.0 + 2.0 * f, 0.62 - 0.52 * smooth(18, 40, f), 0.16 * bump(f, 32, 13)])  # what runs out, out under the hem behind him
        ch['bulB'] = np.array([-40.0 - 2.0 * f, 0.52 - 0.42 * smooth(20, 44, f), 0.13 * bump(f, 37, 12)])
        ch.add('swF', 0.14 * bump(f, 8, 7))
        ch.add('swL', 0.13 * bump(f, 12, 7))
        ch.add('swR', 0.12 * bump(f, 16, 7))
        ch.add('swirl', -6.0 * bump(f, 10, 9) - 16.0 * smooth(24, 58, f))
        ch['stir'] = np.array([0.05 * bump(f, 10, 7), 0.06 * bump(f, 15, 7), 0.0])
        ch.add('breath', 0.6 * bump(f, 68, 9))  # the last of the air goes out of it
        for s, at in (('L', 6), ('R', 9)):
            ch.add('curl' + s, 22.0 * bump(f, at, 7) - 30.0 * smooth(18, 30, f))
    c.layer(silk)
    return done(mod, c, end=EMPTY, stays=True)


LOW = 0.33  # how far down in his silk he sits as he is found


def arrive(mod):
    """He is found heaped low on the dais. The flute comes up under the mask's hem and he pipes, swaying; he stops, and the left sleeve is
    held up and turned to the light with something opening and closing in it; the silk slips a hand's breadth from the paw, and is drawn
    over it again; then the heap comes up to his height for his name."""
    F = 330
    b = mod.CARRIED
    c = new(mod, 'arrive', F)
    c.key(12, 'smooth', sink=LOW, chest=(9, 0, 0), spine=(4, 0, 0), head=(10, 0, 0), neck=(6, 0, 0), breath=0.0, flute_at=(-0.05, 0.98, 0.58))
    c.key(26, 'linear', sink=LOW, flute_at=(-0.05, 0.98, 0.58))
    _to_mouth(c, 26, 28, 4)
    c.key(40, 'smooth', chest=(0, 4, 0), breath=1.4, head=(2, 0, 0), flute_way=(-0.55, -0.10, 0.80))
    c.key(43, 'smooth', flute_at=(-0.02, 1.09, 0.73))  # (out over the lap before it is up)
    c.key(58, 'smooth', flute_at=(0.0, 1.18, 0.79), flute_way=(-0.03, 0.10, 1.0), chest=(-4, 0, 0), spine=(-2, 0, 0), head=(-3, 0, 0), neck=(-1, 0, 0),
          breath=2.4, sink=LOW - 0.04)
    c.key(66, 'smooth', chest=(5, 4, 0), breath=1.2)
    # he sways as he pipes: two long notes, a breath, and one that dies
    for f, side, air in ((88, 1, 0.3), (104, 0.4, 2.0), (112, 0, 1.2), (136, -1, 0.1), (152, -0.3, 1.9), (160, 0, 1.2), (178, 0.6, 0.0)):
        c.key(f, 'smooth', chest=(5 - 2.2 * air, 11 * side, -4 * side), breath=air, hips_at=(0.035 * side, -0.01 + 0.01 * air, 0.0))
        c.key(f + 5, 'smooth', head=(1 - 1.5 * air, 6 * side, 4 * side), hips=(0, 3 * side, -4 * side))
    c.key(178, 'smooth', sink=LOW - 0.03, flute_at=(0.0, 1.17, 0.79), flute_way=(-0.03, 0.08, 1.0), spine=(0, 0, 0), neck=(1, 0, 0))
    # the flute goes down in the right paw, and the left sleeve comes off it, up and round
    c.key(180, 'smooth', gripL=PLAYED['gripL'], freeL=0.0, elbowL=PLAYED['elbowL'], armL_at=PLAYED['armL_at'], gripR=PLAYED['gripR'],
          gripR_way=PLAYED['gripR_way'], gripR_back=PLAYED['gripR_back'], elbowR=PLAYED['elbowR'], armR_at=PLAYED['armR_at'], flute_up=PLAYED['flute_up'])
    c.key(196, 'smooth', flute_at=(-0.17, 0.94, 0.68), flute_way=(-0.45, -0.62, 0.64), gripR=-0.05, gripR_way=(0.50, 0.10, 0.75),
          gripR_back=(-0.55, 0.50, 0.45), elbowR=b['elbowR'], armR_at=b['armR_at'], breath=0.6)
    c.key(204, 'smooth', freeL=1.0, pawL_at=(0.36, 1.12, 0.74), pawL_way=(-0.25, 0.40, 0.88), pawL_back=(0.85, 0.45, -0.05), elbowL=(0.9, -0.45, -0.1),
          armL_at=(-0.05, 0.02, 0.12), chest=(2, -7, 2), spine=(1, -3, 0))
    c.key(209, 'smooth', head=(7, 13, -4), neck=(4, 6, 0))
    c.key(187, 'smooth', behindL=0.0)  # (the mask's fall hangs behind what is held up before it)
    c.key(198, 'smooth', behindL=1.0)
    c.key(266, 'smooth', behindL=1.0)
    c.key(284, 'smooth', behindL=0.0)
    c.key(222, 'smooth', pawL_at=(0.34, 1.16, 0.76), pawL_way=(-0.30, 0.45, 0.84), pawL_back=(0.35, 0.80, -0.30), slipL=0.0, bare_out=-0.04)
    c.key(234, 'smooth', slipL=0.15, bare_out=0.0, pawL_at=(0.33, 1.17, 0.77), pawL_way=(-0.32, 0.42, 0.85), pawL_back=(0.10, 0.88, -0.40), chest=(1, -5, 1),
          breath=1.2)
    c.key(250, 'smooth', flute_at=(-0.14, 1.01, 0.70), armR_at=(0.04, -0.02, 0.13))
    c.key(284, 'smooth', armR_at=b['armR_at'])
    c.key(249, 'smooth', slipL=0.15, bare_out=0.0, pawL_at=(0.33, 1.16, 0.77), pawL_way=(-0.30, 0.36, 0.88), pawL_back=(0.12, 0.88, -0.36), head=(9, 15, -5),
          neck=(5, 7, 0))
    c.key(264, 'smooth', slipL=0.0, bare_out=-0.05, pawL_at=(0.30, 1.06, 0.72), pawL_way=(-0.45, 0.10, 0.85), pawL_back=(0.55, 0.65, 0.20), chest=(6, 0, 0),
          breath=0.2, sink=LOW)
    c.key(270, 'smooth', head=(9, 2, 0), neck=(6, 0, 0))
    c.key(284, 'smooth', freeL=0.0, flute_at=(-0.04, 1.06, 0.64), flute_way=(-0.90, -0.18, 0.22), gripR=b['gripR'], gripR_way=b['gripR_way'],
          gripR_back=b['gripR_back'], flute_up=b['flute_up'], gripL=b['gripL'], gripL_way=b['gripL_way'], gripL_back=b['gripL_back'], elbowL=b['elbowL'],
          armL_at=b['armL_at'], pawL_at=(0.24, 1.00, 0.68), chest=(11, 0, 0), spine=(6, 0, 0), hips_at=(0, -0.02, 0), sink=LOW - 0.02)
    c.key(308, 'smooth', sink=0.03, breath=2.2, chest=(1, 0, 0), spine=(0, 0, 0), hips_at=(0.0, 0.01, 0.0))
    c.key(320, 'smooth', sink=0.0, breath=1.6, chest=(-3, 0, 0), spine=(-2, 0, 0), hips_at=(0.0, 0.03, 0.0), head=(-2, 0, 0), neck=(-1, 0, 0),
          flute_at=(-0.05, 0.99, 0.60))
    _piped(c, (62, 98), 0.8)
    _piped(c, (108, 146), 0.8)
    _piped(c, (157, 176), 0.5)

    def silk(f, ch):
        e = ends(f, F, 14)
        ch['ripple'] = np.array([(0.010 + 0.022 * bump(f, 300, 22) + 0.02 * bump(f, 8, 8)) * smooth(0, 6, f) * smooth(F, F - 6, f), 14.0 * f])
        ch['bulA'] = np.array([(200.0 - 1.7 * f) % 360.0, 0.42 + 0.10 * sin(0.03 * f), 0.055 * e])
        ch['bulB'] = np.array([(40.0 + 1.1 * f) % 360.0, 0.30 + 0.10 * sin(0.041 * f + 1.0), 0.045 * e])
        ch.add('swL', 0.04 * e * sin(0.045 * f))
        ch.add('swR', 0.04 * e * sin(0.053 * f + 2.0))
        ch.add('breath', 0.25 * e * sin(0.075 * f))
        ch.add('chest', (0.8 * e * sin(0.075 * f + 0.5), 0.9 * e * sin(0.031 * f), 0.0))
        ch['stir'] = np.array([0.035 * bump(f, 128, 12), 0.05 * bump(f, 120, 12) + 0.05 * bump(f, 243, 14), 0.045 * bump(f, 112, 12)])
        # what is in the sleeve opens and closes, twice, before the silk slips
        ch.add('curlL', smooth(194, 200, f) * smooth(284, 268, f) * (-38.0 + 34.0 * sin(2 * pi * (f - 200) / 15.0) * smooth(236, 224, f)))
        ch['bare_curl'] = np.array(14.0 * sin(2 * pi * (f - 226) / 26.0) * smooth(224, 232, f) * smooth(262, 250, f))
        out = float(smooth(216, 228, f) * smooth(266, 256, f))
        ch['scale_bare'] = ch['scale_bareTip'] = np.full(3, out)
    c.layer(silk)
    c.mark(cry=62)
    return done(mod, c)


def phase(mod):
    """The husk's: high_priest_change.py, beat by beat. On SWAP the mask, the flute and the bare paw are the second body's; from ROBE the
    robe is (each goes from this one a frame after it is there on the other: no frame between has neither); the cape and the sleeves lie
    where they fell to the last frame, and after it."""
    F = change.FRAMES
    swap, robe = change.SWAP, change.ROBE
    c = new(mod, 'phase', F)
    put = change.CAPE[2]
    (lx, _, lz), (rx, _, rz) = change.SLEEVES[2]
    c.base = {**c.base, 'layL': np.array([lx, lz, 52.0, 26.0]), 'layR': np.array([rx, rz, -66.0, -30.0]), 'held': np.array(1.0),
              'bed_cape': np.array([put[0], put[2], 12.0]), 'floor': np.array(1.0)}
    rest = {n: (0.0, 0.0, 0.0) for n in ('hips', 'spine', 'chest', 'neck', 'head', 'hips_at')}
    hanging = {'flute_at': change.FLUTE[0], 'flute_way': change.FLUTE[1], 'flute_up': (0.0, 1.0, 0.0), 'gripR': -0.20, 'gripR_way': (0.10, -0.62, 0.78),
               'gripR_back': (-0.90, 0.10, 0.35)}
    bared = {'pawL_at': change.BARE[0], 'pawL_way': change.BARE[1], 'pawL_back': (0.0, 1.0, 0.1), 'armL_at': (-0.02, -0.02, 0.10),
             'elbowL': (0.9, -0.45, -0.35)}
    # the piping breaks off: the flute sinks from the mask, and hangs in the right paw
    c.key(change.HUSH, 'out', chest=(-4, 0, 0), spine=(-2, 0, 0), head=(-6, 0, 0), breath=1.2, hips_at=(0, 0.01, -0.02))
    c.key(16, 'smooth', flute_at=(-0.24, 0.90, 0.62), flute_way=(-0.75, -0.62, 0.30))
    c.key(30, 'smooth', flute_on=0.0, **hanging)
    # the shudder, and the three thrusts from within: each bows him away from it
    low, flank, back = change.SWELLS
    c.key(low, 'out', chest=(6, 0, 9), spine=(3, 0, 6), hips_at=(0.05, -0.02, 0.0), head=(8, 0, 6), hips=(0, 0, 5))
    c.key(flank, 'out', chest=(5, 0, -11), spine=(3, 0, -6), hips_at=(-0.05, -0.01, 0.0), head=(9, 0, -8), hips=(0, 0, -5), neck=(4, 0, -3))
    c.key(back, 'out', chest=(17, 0, 0), spine=(9, 0, 0), hips_at=(0.0, -0.03, 0.05), head=(12, 0, 3), hips=(2, 0, 0), neck=(8, 0, 0))
    c.key(back + 9, 'smooth', chest=(5, 0, 0), spine=(2, 0, 0), hips_at=(0, 0, 0), head=(9, 4, 0), hips=(0, 0, 0), neck=(4, 0, 0), breath=0.6)
    # the left sleeve comes off the flute, out before him, and slips back from the paw
    c.key(10, 'smooth', freeL=0.0, pawL_at=(0.10, 0.96, 0.62), pawL_way=(-0.55, -0.15, 0.70), pawL_back=(0.40, 0.60, 0.65))
    c.key(24, 'smooth', freeL=1.0, pawL_at=(0.22, 0.90, 0.60), pawL_way=(-0.40, -0.35, 0.80), pawL_back=(0.60, 0.70, 0.30))
    c.key(43, 'smooth', freeL=1.0, pawL_at=(0.46, 0.98, 0.52), pawL_way=(-0.05, -0.30, 0.95), pawL_back=(0.6, 0.8, 0.0), armL_at=bared['armL_at'],
          elbowL=bared['elbowL'])
    c.key(52, 'smooth', wristL=1.0, **bared)
    c.key(44, 'smooth', slipL=0.0, bare_out=-0.05, wristL=0.0)
    c.key(change.PAW[1] - 3, 'smooth', slipL=0.20, bare_out=0.0)
    # nobody moves: the mask is bent to the paw, and lifted again
    c.key(58, 'smooth', head=(15, 24, -6), neck=(8, 10, 0), chest=(3, 4, 0))
    c.key(66, 'linear', head=(15, 25, -6), neck=(8, 10, 0), chest=(3, 4, 0), spine=(1, 0, 0), breath=0.3)
    c.key(swap - 14, 'smooth', ride=1.0)
    c.key(swap - 1, 'smooth', breath=0.0, ride=0.0, **rest)
    c.key(F, 'linear', ride=0.0, breath=0.0, slipL=0.20, bare_out=0.0, wristL=1.0, **rest, **hanging, **bared, flute_on=0.0, freeL=1.0, freeR=0.0)
    # all the silk goes at once
    a, d = change.SLIP
    c.key(a, 'smooth', slide=0.0, cape_off=0.0, flat_cape=0.0)
    c.key(d - 6, 'smooth', slide=1.0)
    cape0, cape1 = change.CAPE[:2]
    c.key(cape0 + 13, 'in', cape_off=0.42, flat_cape=0.0)
    c.key(cape1 - 6, 'linear', cape_off=0.97, flat_cape=0.75)
    c.key(cape1 + 5, 'out', cape_off=1.0, flat_cape=1.0)
    s0, s1 = change.SLEEVES[:2]
    c.key(s0 - 1, 'smooth', fallL=(0, 0, 0), fallR=(0, 0, 0))
    c.key(s0 + 9, 'in', fallL=(0.46, 0.40, 0.46), fallR=(0.36, 0.30, 0.34))
    c.key(s0 + 18, 'linear', fallL=(0.94, 0.93, 1.0), fallR=(0.88, 0.86, 0.94))
    c.key(s1 - 3, 'out', fallL=(1, 1, 1))
    c.key(s1 + 2, 'out', fallR=(1, 1, 1))

    def silk(f, ch):
        t0, t1 = change.SHUDDER
        up = smooth(t0, t1, f) * smooth(change.HOLD[0], t1, f)  # it builds, runs up him, and stops
        ch.add('breath', 0.5 * up * sin(1.7 * f))
        ch['ripple'] = np.array([0.012 * smooth(t0 - 2, t0 + 4, f) * smooth(60, 44, f) + 0.022 * up, 70.0 * f])
        ch.add('swirl', 2.4 * up * sin(1.55 * f))
        for i, (bone, size) in enumerate((('hips', 0.6), ('spine', 0.6), ('chest', 0.8), ('neck', 0.6), ('head', 0.9))):
            late = smooth(t0 + 6 * i, t1, f) * smooth(change.HOLD[0], t1, f)
            ch.add(bone, (size * late * sin(1.7 * f - 0.9 * i), 0.0, 0.8 * size * late * sin(1.45 * f - 0.9 * i)))
        for name, at, size in (('swR', low, 0.19), ('swL', flank, 0.20), ('swB', back, 0.19)):
            ch.add(name, size * (bump(f, at + 1, 6) if f < at + 1 else bump(f, at + 1, 15)))
        ch['bulA'] = np.array([
            -95.0 if f < 20 else 95.0 if f < 31 else 180.0,
            0.50 if f < 20 else 0.66 if f < 31 else 1.2,
            0.09 * max(bump(f, low + 2, 6), bump(f, flank + 2, 6), bump(f, back + 3, 7)),
        ])
        ch['stir'] = np.array([0.05 * bump(f, 47, 7), 0.05 * bump(f, 42, 7), 0.05 * bump(f, 37, 7)])
        ch.add('curlL', -34.0 * smooth(36, 44, f) - 14.0 * smooth(44, 58, f))
        ch['bare_curl'] = np.array(16.0 * bump(f, 53, 7) * smooth(62, 58, f))
        ch['scale_bare'] = ch['scale_bareTip'] = np.full(3, float(smooth(44, 57, f)))
        if f > swap:
            for part in ('mask', 'flute', 'bare'):
                ch['away_' + part] = np.array(1.0)
        if f > robe:
            ch['away_robe'] = np.array(1.0)
    c.layer(silk)
    return done(mod, c, stays=True)


def heaped(mod, whole):
    """What the husk is at the end of the change, held (its `stagger@1`): the cape behind, the sleeves to either side."""
    c = Clip('stagger@1', GAME['moves']['stagger']['frames'], base=whole.at(whole.frames))
    c.layer(mod.swollen)
    return c


def clips(mod):
    whole = phase(mod)
    return [stagger(mod), death(mod), arrive(mod), whole, heaped(mod, whole)]
