"""
The robed High Priest's blows (docs/creature_models/high_priest.md, docs/CREATURE_REVIEWS.md §63; Phase 16c, 2026-12-22), on the game's
frames for them. "Raising a disgustingly carven flute of ivory in silk-covered paws and blowing certain loathsome sounds from beneath its
flowing yellow mask": he pipes, and the note strikes (`priest_flute`, the whole of him swelling with the breath and leaning into it; two
more, quicker, swayed across him); he sinks into his silk like a heap let fall, is gone, and comes up out of a pool of it behind you, the
hem and the sleeves flung round (`priest_veil`, `priest_silk`); he pipes one-pawed and makes slow signs with the other (`summon`); the
piping stops, and the mask comes up and looks (`priest_mask`: three thrusts from within it, and nothing else of him moves); or one shrill
note goes up to the dome and is cut off (`priest_monastery`). What the tale does not have is invented to fit.
"""

from __future__ import annotations

from math import sin

import numpy as np

from high_priest_clips import GAME, bump, done, ends, new, stirred
from region_skin import smooth

MOVES = GAME['moves']
PLAYED = {  # the flute at the mouth, under the mask: both paws along it, his elbows out wide under the hanging sleeves
    'flute_at': (0.0, 1.17, 0.80), 'flute_way': (-0.03, 0.12, 1.0), 'flute_up': (0.0, 1.0, 0.0),
    'gripL': -0.16, 'gripL_way': (-0.75, 0.25, 0.35), 'gripL_back': (0.45, 0.85, 0.10),
    'gripR': 0.03, 'gripR_way': (0.75, 0.25, 0.35), 'gripR_back': (-0.45, 0.85, 0.10),
    'elbowL': (1.0, 0.25, -0.10), 'elbowR': (-1.0, 0.25, -0.10), 'armL_at': (-0.05, 0.04, 0.12), 'armR_at': (0.05, 0.04, 0.15),
}
AFTER = {**PLAYED, 'chest': (0.0, 12.0, -3.0), 'spine': (0.0, 5.0, 0.0), 'breath': 0.7, 'hips_at': (0.03, 0.0, 0.0), 'hips': (0.0, 0.0, -3.0),
         'neck': (1.0, 0.0, 0.0), 'head': (0.0, 0.0, 0.0)}  # the first note blown, swayed to his left for the next
POOLED = {  # let down altogether: a heap of silk, the mask on it, a sleeve to either side, the flute down the front of it
    'sink': 1.0, 'fallL': (1.0, 1.0, 1.0), 'fallR': (1.0, 1.0, 1.0), 'flute_on': 0.0, 'flute_at': (-0.36, 0.20, 0.50), 'flute_way': (-0.80, -0.30, 0.55),
    'hips': (0.0, 0.0, 0.0), 'chest': (0.0, 0.0, 0.0), 'neck': (0.0, 0.0, 0.0), 'head': (0.0, 0.0, 0.0), 'breath': 0.0, 'swirl': 0.0, 'flare': 0.0,
    'swF': -0.04,  # (the belly's silk goes down clear of the cape that lies on it)
}


def _to_mouth(c, start, over, lag=2):
    """The flute brought up under the mask: the paws first, then the elbows after them, and the shoulders."""
    c.key(start + over, 'smooth', **{k: PLAYED[k] for k in ('gripL', 'gripR', 'gripL_way', 'gripR_way', 'gripL_back', 'gripR_back', 'flute_up')})
    c.key(start + over + lag, 'smooth', elbowL=PLAYED['elbowL'], armL_at=PLAYED['armL_at'])
    c.key(start + over + lag + 3, 'smooth', elbowR=PLAYED['elbowR'], armR_at=PLAYED['armR_at'])


def _from_mouth(c, mod, start, over):
    """And down again to his belly, the right paw before the left."""
    b = mod.CARRIED
    c.key(start, 'smooth',
          **{k: PLAYED[k] for k in ('gripL', 'gripR', 'gripL_way', 'gripR_way', 'gripL_back', 'gripR_back', 'flute_up', 'elbowL', 'elbowR', 'armL_at',
                                    'armR_at')})
    c.key(start + over - 5, 'smooth', gripR=b['gripR'], gripR_way=b['gripR_way'], gripR_back=b['gripR_back'], elbowR=b['elbowR'], armR_at=b['armR_at'],
          flute_up=b['flute_up'])
    c.key(start + over, 'smooth', gripL=b['gripL'], gripL_way=b['gripL_way'], gripL_back=b['gripL_back'], elbowL=b['elbowL'], armL_at=b['armL_at'])


def _piped(c, frames, size=1.0):
    """The breath of a note: on `frames` (from, to) the mask's hem is blown out over the flute, the silk hums, the paws work the holes."""
    a, b = frames

    def hum(f, ch):
        e = float(smooth(a - 2, a + 2, f) * smooth(b + 5, b, f)) * size
        ch.add('maskF4', (-7.0 * e * (0.6 + 0.4 * sin(1.9 * f)), 5.0 * e * sin(1.3 * f + 0.7), 0.0))
        ch.add('maskF3', (-3.0 * e * (0.6 + 0.4 * sin(1.9 * f - 0.9)), 0.0, 0.0))
        ch.add('curlL', 13.0 * e * sin(0.85 * f))
        ch.add('curlR', 13.0 * e * sin(0.73 * f + 1.9))
        ch.add('breath', 0.10 * e * sin(2.1 * f))
    c.layer(hum)


def flute(mod):
    """One note: the lump sinks and draws back off it, the flute goes up under the mask and on, past level, the elbows flung wide, all of him
    swelling with the breath; then he leans the whole heap into it, and the note leaves the bell."""
    m = MOVES['priest_flute']
    F, at = m['frames'], m['volley']['frame']
    c = new(mod, 'priest_flute', F)
    c.key(7, 'smooth', chest=(9, -4, 2), spine=(5, 0, 0), hips_at=(-0.02, -0.05, 0.0), breath=-0.7, flute_at=(-0.06, 0.88, 0.58),
          flute_way=(-0.88, -0.42, 0.14), head=(7, -4, 0), sink=0.05)
    _to_mouth(c, 8, 12)
    c.key(22, 'smooth', chest=(-9, 3, 0), spine=(-6, 0, 0), hips_at=(0.0, 0.01, -0.05), breath=1.9, flute_at=(0.0, 1.25, 0.74), flute_way=(-0.03, 0.56, 1.0),
          sink=0.0, hips=(-2, 0, 0))
    c.key(26, 'smooth', head=(-7, 0, 0), neck=(-4, 0, 0))
    c.key(34, 'smooth', chest=(-13, 0, 0), spine=(-9, 0, 0), hips_at=(0.0, 0.03, -0.08), breath=3.2, flare=0.05, flute_at=(0.0, 1.26, 0.74),
          flute_way=(-0.03, 0.66, 1.0), swF=0.07, swB=0.05, head=(-9, 0, 0), neck=(-5, 0, 0), hips=(-3, 0, 0))
    c.key(at, 'smooth', chest=(11, 0, 0), spine=(9, 0, 0), hips_at=(0.0, -0.02, 0.09), breath=1.0, flare=0.02, flute_at=(0.0, 1.36, 0.80),
          flute_way=(-0.02, 0.42, 1.0), swF=0.0, swB=0.0)
    c.key(at + 2, 'smooth', head=(6, 0, 0), neck=(5, 0, 0), hips=(3, 0, 0))
    c.key(at + 5, 'out', chest=(14, 2, 0), spine=(11, 0, 0), hips_at=(0.0, -0.04, 0.11), breath=-0.7, flare=0.0, flute_at=(0.0, 1.36, 0.79),
          flute_way=(-0.02, 0.40, 1.0))
    _piped(c, (at - 1, at + 8))
    stirred(c, 0.3, 0.8)

    def shaken(f, ch):
        e = smooth(24, 34, f) * smooth(at + 2, at - 2, f)
        ch['ripple'] = np.array([0.020 * smooth(20, 34, f) * smooth(at + 10, at, f) + 0.045 * bump(f, at + 4, 7), 60.0 * f])
        ch.add('swirl', 1.5 * e * sin(2.3 * f))
    c.layer(shaken)
    c.mark(loose=at)
    return done(mod, c, end=AFTER)


def flute_2(mod):
    """Two more, quicker, out of the middle of a sway from his left across to his right; then the flute comes down from the mask."""
    m = MOVES['priest_flute_2']
    F, at = m['frames'], m['volley']['frame']
    c = new(mod, 'priest_flute_2', F)
    c.key(8, 'smooth', chest=(-7, 22, -6), spine=(-5, 9, 0), hips_at=(0.06, 0.01, -0.05), hips=(-1, 4, -6), breath=2.5, flute_at=(0.0, 1.21, 0.78),
          flute_way=(-0.03, 0.42, 1.0), swL=0.06, neck=(-3, 5, 0), head=(-5, 3, 4))
    c.key(at, 'smooth', chest=(9, 0, 0), spine=(8, 0, 0), hips_at=(0.0, -0.02, 0.08), hips=(2, 0, 0), breath=0.8, flute_at=(0.0, 1.36, 0.80),
          flute_way=(-0.02, 0.41, 1.0), swL=0.0)
    c.key(at + 2, 'smooth', neck=(3, 0, 0), head=(4, 3, 0))
    c.key(at + 7, 'smooth', chest=(11, -20, 6), spine=(8, -8, 0), hips_at=(-0.06, -0.03, 0.06), hips=(2, -4, 6), breath=-0.7, flute_at=(0.0, 1.33, 0.78),
          flute_way=(-0.02, 0.34, 1.0), swR=0.05)
    c.key(at + 10, 'smooth', neck=(4, -5, 0), head=(5, -4, -4))
    c.key(at + 19, 'smooth', chest=(5, -9, 2), spine=(4, -3, 0), hips_at=(-0.03, -0.05, 0.02), hips=(1, -2, 3), breath=0.9, flute_at=(-0.02, 1.18, 0.74),
          flute_way=(-0.22, 0.12, 0.95), swR=0.0, sink=0.05)
    c.key(at + 30, 'smooth', chest=(6, 0, 0), spine=(3, 0, 0), hips_at=(0.01, -0.03, 0.0), hips=(0, 0, 0), breath=0.2, flute_at=(-0.05, 0.96, 0.62),
          flute_way=(-0.75, -0.30, 0.45), sink=0.03, neck=(5, 0, 0), head=(8, 0, 0))
    _from_mouth(c, mod, at + 13, 20)
    _piped(c, (at - 1, at + 9), 1.1)
    stirred(c, 0.8, 0.9)

    def shaken(f, ch):
        ch['ripple'] = np.array([(0.018 + 0.040 * bump(f, at + 5, 8)) * ends(f, F, 8), 55.0 * f])
        ch.add('swirl', (9.0 * bump(f, 6, 8) - 12.0 * bump(f, at + 9, 11)) * ends(f, F, 6))
    c.layer(shaken)
    c.mark(loose=at)
    return done(mod, c, begin=AFTER)


def veil(mod):
    """He sinks into his silk like a heap let fall: a breath's rise, then nothing holds it up from the hem to the mask, and it goes down in
    folds with the air puffing out of it; what was in it runs out under the edge, and is gone."""
    F = MOVES['priest_veil']['frames']
    c = new(mod, 'priest_veil', F)
    c.key(6, 'smooth', chest=(-5, 0, 0), spine=(-3, 0, 0), hips_at=(0.0, 0.035, 0.0), breath=1.9, flare=0.03, head=(-6, 0, 0), sink=0.0, swirl=8.0,
          flute_at=(-0.04, 1.02, 0.58))
    c.key(15, 'in', sink=0.30, breath=0.8, flare=0.07, swirl=-10.0, spine=(6, -6, 0), hips_at=(0.0, 0.0, 0.0))
    c.key(26, 'linear', sink=0.97, flare=0.03, breath=0.0)
    c.key(29, 'out', sink=1.0, flare=0.0, swirl=-22.0)
    c.key(17, 'smooth', chest=(13, -8, 5), head=(14, 6, 0), neck=(8, 0, 0))
    c.key(28, 'smooth', chest=(0, 0, 0), spine=(0, 0, 0), head=(0, 0, 0), neck=(0, 0, 0))
    c.key(10, 'smooth', fallL=(0, 0, 0), fallR=(0, 0, 0), flute_on=1.0, freeL=0.0, freeR=0.0)
    c.key(12, 'smooth', fallR=(0, 0, 0))
    c.key(21, 'in', flute_on=0.0, flute_at=(-0.24, 0.40, 0.52), flute_way=(-0.88, -0.36, 0.36))
    c.key(26, 'in', flute_at=POOLED['flute_at'], flute_way=POOLED['flute_way'])
    c.key(26, 'in', swF=POOLED['swF'])
    c.key(24, 'in', fallL=(0.84, 0.95, 1.0))
    c.key(27, 'in', fallR=(0.84, 0.95, 1.0))
    c.key(16, 'smooth', late_mask=0.0)
    c.key(23, 'smooth', late_mask=0.8)
    c.key(30, 'smooth', late_mask=0.0)
    c.key(19, 'smooth', ride=1.0, mask_at=(0.0, 0.0, 0.0))
    c.key(24, 'smooth', ride=0.75)  # (he falls faster than the mask can fold: it comes down with him, over the heap, and lies out after)
    c.key(26, 'smooth', mask_at=(0.0, 0.07, 0.0))
    c.key(31, 'smooth', ride=0.75)
    c.key(35, 'smooth', mask_at=(0.0, 0.0, 0.0))
    c.key(40, 'smooth', ride=1.0)
    c.key(31, 'out', fallL=(1, 1, 1), fallR=(1, 1, 1))
    c.key(F, 'smooth', swirl=0.0)

    def runs(f, ch):
        out = float(smooth(24, 38, f))
        ch['bulA'] = np.array([205.0, 0.50 - 0.42 * out, 0.13 * bump(f, 29, 11)])  # it runs out from under the pool behind him, and is gone
        ch['bulB'] = np.array([40.0, 0.35, 0.09 * bump(f, 23, 9)])
        ch['ripple'] = np.array([0.045 * smooth(4, 18, f) * smooth(48, 30, f), 34.0 * f])
        ch['stir'] = np.array([0.0, 0.0, 0.05 * bump(f, 12, 7)])
    c.layer(runs)
    return done(mod, c, end=POOLED)


def silk(mod):
    """Out of the pool: something heaves in the middle of it, the sleeves fill, the right one on the flute where it lay, and he comes up wound
    tight in his silk; then the whole robe goes round, the hem and both sleeves flung out level, and the silk goes on turning when he has
    stopped."""
    m = MOVES['priest_silk']
    F, (h0, h1) = m['frames'], m['hit']['window']
    b = mod.CARRIED
    c = new(mod, 'priest_silk', F)
    c.key(4, 'smooth', sink=0.96, swirl=0.0, swF=POOLED['swF'])
    c.key(17, 'smooth', sink=0.38, breath=1.0, swirl=26.0, flare=-0.01, swF=0.0)
    c.key(25, 'smooth', sink=0.06, breath=2.0, swirl=46.0, flare=-0.03, hips_at=(0.0, 0.03, -0.02))
    c.key(4, 'smooth', fallR=(1, 1, 1), flute_on=0.0, flute_at=POOLED['flute_at'], flute_way=POOLED['flute_way'], gripR=-0.10)
    c.key(7, 'smooth', fallL=(1, 1, 1), freeL=1.0, pawL_at=(0.46, 0.62, 0.36), pawL_way=(0.1, -0.85, 0.5), pawL_back=(0.95, 0.1, 0.1))
    c.key(16, 'smooth', fallR=(0, 0, 0), flute_on=0.7, flute_at=(-0.42, 0.80, 0.54), flute_way=(-0.70, -0.30, 0.62), gripR_way=(0.10, -0.35, 0.92),
          gripR_back=(-0.75, 0.55, 0.30))
    c.key(18, 'smooth', fallL=(0, 0, 0))
    # wound to his left: the flute across his belly, the left sleeve behind his hip
    c.key(24, 'smooth', chest=(8, 24, 0), spine=(5, 12, 0), neck=(4, 0, 0), head=(8, 10, 0), root=(0, 34, 0), flute_on=1.0, hangL=(0, -1, 0),
          hangR=(0, -1, 0), flute_at=(-0.14, 1.00, 0.62), flute_way=(0.55, 0.10, 0.80), gripR=-0.20, gripR_way=(0.55, 0.05, 0.80),
          gripR_back=(-0.55, 0.75, 0.35), elbowR=(-0.9, -0.30, -0.10), pawL_at=(0.62, 0.92, 0.18), pawL_way=(0.30, -0.80, 0.45), pawL_back=(0.9, 0.35, 0.0),
          elbowL=(0.85, -0.2, -0.6))
    c.key(28, 'smooth', flute_at=(-0.80, 1.14, 0.70), flute_way=(-0.55, 0.10, 0.82), gripR_way=(-0.52, 0.05, 0.84), gripR_back=(-0.30, 0.94, 0.05),
          pawL_at=(0.98, 1.08, 0.34), pawL_way=(0.70, -0.25, 0.62), pawL_back=(0.45, 0.88, -0.10))
    c.key(h0, 'in', root=(0, -40, 0), sink=0.0, flare=0.34, swirl=20.0, chest=(4, -8, 0), spine=(2, -5, 0), breath=1.6)
    c.key(h0 + 1, 'smooth', flute_at=(-1.44, 1.29, 0.42), flute_way=(-0.93, 0.03, 0.34), gripR=-0.22, gripR_way=(-0.95, 0.0, 0.25),
          gripR_back=(0.0, 1.0, 0.1), elbowR=(-0.5, -0.80, -0.40), armR_at=(-0.07, 0.03, 0.03), pawL_at=(1.24, 1.29, 0.30), pawL_way=(0.95, 0.0, 0.24),
          pawL_back=(0.0, 1.0, 0.1), elbowL=(0.5, -0.80, -0.40), armL_at=(0.07, 0.03, 0.03), hangL=(0.55, -0.35, -0.75), hangR=(-0.55, -0.35, 0.75))
    c.key(h1, 'linear', root=(0, -232, 0), flare=0.46, swirl=-26.0)
    c.key(h1 + 1, 'smooth', flute_at=(-1.46, 1.26, 0.28), flute_way=(-0.95, 0.0, 0.22), gripR_way=(-0.96, 0.0, 0.14), pawL_at=(1.25, 1.25, 0.16),
          pawL_way=(0.96, -0.02, 0.10), hangL=(0.60, -0.45, -0.65), hangR=(-0.60, -0.45, 0.65))
    c.key(h1 + 10, 'out', root=(0, -352, 0), flare=0.16, swirl=-38.0, breath=0.4, hips_at=(0.0, -0.05, 0.0), sink=0.05)
    c.key(h1 + 12, 'smooth', chest=(9, -10, 0), spine=(6, -6, 0), head=(11, -10, 0), neck=(6, 0, 0), hangL=(0.2, -0.95, -0.15), hangR=(-0.2, -0.95, 0.15))
    c.key(h1 + 11, 'smooth', freeL=1.0, flute_at=(-0.98, 1.00, 0.54), flute_way=(-0.72, -0.25, 0.60), gripR_way=(-0.62, -0.30, 0.70),
          gripR_back=(-0.30, 0.93, 0.10), pawL_at=(0.98, 1.02, 0.42), pawL_way=(0.62, -0.42, 0.62), pawL_back=(0.35, 0.90, 0.12))
    c.key(h1 + 19, 'smooth', root=(0, -363, 0), flare=0.03, swirl=10.0, breath=1.2, sink=0.04, hips_at=(0.0, -0.02, 0.0))
    # (round before him, not through him)
    c.key(h1 + 18, 'smooth', freeL=1.0, pawL_at=(0.52, 0.94, 0.66), pawL_way=(-0.20, -0.35, 0.90), pawL_back=(0.62, 0.72, 0.25))
    c.key(h1 + 24, 'smooth', flute_at=(-0.12, 0.92, 0.58), flute_way=b['flute_way'], gripR=b['gripR'], gripR_way=b['gripR_way'], gripR_back=b['gripR_back'],
          armR_at=b['armR_at'], elbowR=b['elbowR'], hangL=(0, -1, 0), hangR=(0, -1, 0))
    c.key(h1 + 28, 'smooth', freeL=0.0, armL_at=b['armL_at'], elbowL=b['elbowL'], chest=(4, 3, 0), spine=(2, 0, 0), head=(6, 3, 0), neck=(4, 0, 0))
    c.key(h1 + 32, 'smooth', root=(0, -360, 0), flare=0.0, swirl=-4.0, sink=0.0, breath=0.3)
    c.key(F, 'smooth', root=(0, -360, 0), freeL=0.0, hangL=(0, -1, 0), hangR=(0, -1, 0))

    def heaves(f, ch):
        ch['bulA'] = np.array([20.0 - 90.0 * smooth(0, 24, f), 0.15 + 0.75 * smooth(4, 24, f), 0.16 * bump(f, 11, 11)])
        ch['ripple'] = np.array([0.040 * smooth(0, 8, f) * smooth(70, 44, f), 30.0 * f])
        ch['stir'] = np.array([0.05 * bump(f, 16, 7), 0.0, 0.05 * bump(f, 12, 6)])
        ch.add('hips', (0.0, 0.0, 4.0 * bump(f, h1 + 14, 12)))
    c.layer(heaves)
    c.mark(hit0=h0, hit1=h1)
    return done(mod, c, begin={**POOLED, 'hangL': (0.0, -1.0, 0.0), 'hangR': (0.0, -1.0, 0.0)})


def summon(mod):
    """He pipes on with the flute in his left paw, and with the right makes slow signs: held up flat, drawn round before the mask, and on the
    frame put down toward the floor, and something comes."""
    m = MOVES['summon']
    F, at = m['frames'], m['effect']['window'][0]
    c = new(mod, 'summon', F)
    b = mod.CARRIED
    c.key(14, 'smooth', gripL=-0.08, gripL_way=(-0.70, 0.35, 0.40), gripL_back=(0.40, -0.45, 0.80), flute_at=(0.02, 1.08, 0.78),
          flute_way=(-0.06, -0.22, 1.0), flute_up=(0, 1, 0), breath=1.7, chest=(-3, 0, 0), head=(-2, 0, 0))
    c.key(17, 'smooth', elbowL=(1.0, 0.0, -0.10), armL_at=(-0.05, 0.02, 0.14))
    c.key(5, 'smooth', freeR=0.0)
    c.key(12, 'smooth', freeR=1.0, pawR_at=(-0.44, 0.92, 0.62), pawR_way=(-0.2, 0.3, 0.9), pawR_back=(-0.3, 0.9, -0.2))
    c.key(24, 'smooth', pawR_at=(-0.70, 1.42, 0.46), pawR_way=(-0.25, 0.95, 0.20), pawR_back=(-0.1, 0.15, -1.0), elbowR=(-0.9, -0.5, 0.1),
          armR_at=(-0.02, 0.06, 0.06), chest=(-6, -9, 4), spine=(-3, -4, 0), hips_at=(0.02, 0.01, -0.03), breath=2.4)
    c.key(33, 'smooth', pawR_at=(-0.36, 1.50, 0.62), pawR_way=(0.25, 0.94, 0.22), pawR_back=(0.1, 0.2, -1.0), chest=(-5, 6, -2), spine=(-3, 3, 0),
          head=(-4, 5, 0))
    c.key(at, 'in', pawR_at=(-0.40, 1.00, 0.86), pawR_way=(-0.05, -0.25, 0.97), pawR_back=(0.0, 0.97, 0.2), chest=(8, 3, 0), spine=(5, 0, 0),
          hips_at=(0.0, -0.03, 0.05), breath=0.7, armR_at=(0.02, 0.0, 0.14))
    c.key(at + 5, 'out', pawR_at=(-0.42, 0.90, 0.88), pawR_way=(-0.05, -0.35, 0.93), pawR_back=(0.0, 0.95, 0.3), chest=(10, 2, 0), head=(5, 0, 0), swF=0.05)
    c.key(at + 17, 'smooth', pawR_at=(-0.62, 0.98, 0.70), pawR_way=(-0.40, 0.05, 0.90), pawR_back=(-0.3, 0.92, 0.1), chest=(3, -5, 2), spine=(1, 0, 0),
          hips_at=(-0.02, -0.01, 0.0), breath=1.5, swF=0.0)
    c.key(at + 27, 'smooth', freeR=0.8, pawR_at=(-0.42, 0.92, 0.70), pawR_way=(0.3, -0.05, 0.9), pawR_back=(-0.4, 0.8, 0.3), chest=(4, 0, 0), breath=0.4)
    c.key(at + 25, 'smooth', gripL=-0.08, gripL_way=(-0.70, 0.35, 0.40), gripL_back=(0.40, -0.45, 0.80), flute_at=(0.02, 1.07, 0.77),
          flute_way=(-0.08, -0.24, 1.0), elbowL=(1.0, 0.0, -0.10), armL_at=(-0.05, 0.02, 0.14), flute_up=(0, 1, 0))
    c.key(F - 3, 'smooth', freeR=0.0, gripL=b['gripL'], gripL_way=b['gripL_way'], gripL_back=b['gripL_back'], flute_at=b['flute_at'],
          flute_way=b['flute_way'], flute_up=b['flute_up'], elbowL=b['elbowL'], armL_at=b['armL_at'], elbowR=b['elbowR'], armR_at=b['armR_at'])
    _piped(c, (16, at + 22), 0.6)
    stirred(c, 1.3, 1.0)

    def signs(f, ch):
        ch.add('curlR', -26.0 * smooth(8, 20, f) * smooth(F - 8, at + 24, f) + 16.0 * sin(0.21 * f) * ends(f, F, 12))
        ch['ripple'] = np.array([(0.012 + 0.035 * bump(f, at + 4, 9)) * ends(f, F, 8), 30.0 * f])
        ch['bulA'] = np.array([200.0 - 4.5 * f, 0.45 + 0.006 * f, 0.07 * ends(f, F, 18)])
        ch.add('swirl', -6.0 * bump(f, 26, 12) + 8.0 * bump(f, at + 6, 12))
    c.layer(signs)
    c.mark(cry=16)
    return done(mod, c)


def mask(mod):
    """The piping stops. The flute goes down, the mask turns up to you, and on its three beats something thrusts at it from within, higher
    each time; the lump under it is as still as a thing with nothing in it."""
    m = MOVES['priest_mask']
    F, (s0, s1) = m['frames'], m['sanity']['window']
    c = new(mod, 'priest_mask', F)
    c.key(9, 'smooth', flute_at=(-0.05, 0.99, 0.58), head=(9, -6, 0), chest=(6, 0, 0), breath=0.4)
    c.key(22, 'smooth', flute_at=(-0.05, 0.80, 0.56), flute_way=(-0.90, -0.42, 0.10), breath=1.5, chest=(-2, 0, 0), spine=(-2, 0, 0),
          hips_at=(0.0, 0.015, 0.02))
    c.key(26, 'smooth', neck=(-8, 3, 0), neck_at=(0.0, 0.01, 0.04), head_at=(0.0, 0.01, 0.06))
    # (the sleeves clear of the swelling robe)
    c.key(20, 'smooth', elbowL=(1.0, -0.12, 0.40), armL_at=(0.00, -0.04, 0.17), elbowR=(-1.0, -0.12, 0.40), armR_at=(0.00, -0.04, 0.15))
    c.key(s1 + 4, 'smooth', elbowL=(1.0, -0.12, 0.40), armL_at=(0.00, -0.04, 0.17), elbowR=(-1.0, -0.12, 0.40), armR_at=(0.00, -0.04, 0.15))
    c.key(s0, 'smooth', head=(-13, 0, 5), chest=(-5, 0, 0), spine=(-3, 0, 0), breath=1.7, hips_at=(0.0, 0.02, 0.03), flute_at=(-0.05, 0.79, 0.56))
    c.key(s1 + 2, 'smooth', head=(-15, 0, 7), neck=(-9, 3, 0), neck_at=(0.0, 0.012, 0.05), head_at=(0.0, 0.012, 0.07), chest=(-5.5, 0, 0), spine=(-3, 0, 0),
          breath=1.6, hips_at=(0.0, 0.02, 0.03), flute_at=(-0.05, 0.79, 0.56), flute_way=(-0.90, -0.42, 0.10))
    c.key(s1 + 13, 'smooth', head=(6, -5, -3), neck=(4, 0, 0), chest=(7, 0, 0), spine=(4, 0, 0), breath=-0.7, sink=0.07, hips_at=(0.0, -0.03, 0.0), swB=0.05)
    c.key(s1 + 15, 'smooth', neck_at=(0, 0, 0), head_at=(0, 0, 0), flute_at=(-0.05, 0.84, 0.57), flute_way=(-0.88, -0.42, 0.16))
    c.key(s1 + 27, 'smooth', head=(5, 2, 0), chest=(3, 0, 0), spine=(0, 0, 0), breath=0.7, sink=0.0, hips_at=(0.0, 0.0, 0.0), swB=0.0)

    def beneath(f, ch):
        beat = (s1 - s0) / 3.0
        t = [s0 + 3 + beat * i for i in range(3)]
        ch['stir'] = np.array([
            0.13 * bump(f, t[2] + 1, 8) + 0.03 * bump(f, t[1] + 4, 8),
            0.12 * bump(f, t[1], 8) + 0.04 * bump(f, t[2] + 5, 9),
            0.115 * bump(f, t[0], 8) + 0.03 * bump(f, 20, 6),
        ])
        one, two, three = (bump(f, v + 1, 7) for v in t)
        nod = one + two + three
        ch.add('stir3_at', (0.06 * bump(f, t[0], 8), 0.0, 0.0))  # from his left, from his right, and from the middle, up
        ch.add('stir2_at', (-0.07 * bump(f, t[1], 8), 0.01, 0.0))
        ch.add('stir1_at', (0.02 * bump(f, t[2], 8), 0.05 * bump(f, t[2] + 1, 8), 0.0))
        ch.add('head', (-3.0 * one - 4.5 * two - 7.0 * three, 5.0 * one - 6.0 * two, -4.0 * one + 5.0 * two))
        ch.add('maskF2', (-3.0 * nod, 0.0, 5.0 * one - 6.0 * two))
        ch.add('maskF3', (-7.0 * nod, 0.0, 4.0 * one - 5.0 * two))
        ch.add('maskF4', (-6.0 * sum(bump(f, v + 4, 8) for v in t), 0.0, 0.0))
        before, after = smooth(2, 10, f) * smooth(24, 16, f), smooth(s1 + 4, s1 + 14, f) * smooth(F, F - 10, f)
        ch['bulA'] = np.array([140.0 - 5.0 * f, 0.55 + 0.02 * f, 0.07 * before]) if f < 30 else np.array([160.0 + 2.5 * (f - 60), 0.7, 0.06 * after])
        ch['ripple'] = np.array([0.016 * before + 0.022 * after, 26.0 * f])
        ch.add('curlL', 12.0 * bump(f, 12, 9))
        ch.add('curlR', 10.0 * bump(f, 15, 9))
        ch.add('hips', (0.0, 0.0, 2.0 * before - 2.5 * after))
    c.layer(beneath)
    return done(mod, c)


def monastery(mod):
    """One shrill note held up to the dome: he gathers, and goes up after the flute as high as he will go, the head laid back; the silk
    trembles all down him from the mask to the hem; and it is cut off, and he comes down into his folds."""
    m = MOVES['priest_monastery']
    F, at = m['frames'], m['marks']['frame']
    c = new(mod, 'priest_monastery', F)
    c.key(12, 'smooth', chest=(13, 0, 0), spine=(8, 0, 0), sink=0.13, hips_at=(0.0, -0.05, 0.02), breath=-0.7, flute_at=(-0.05, 0.92, 0.60),
          flute_way=(-0.70, -0.40, 0.35), head=(12, 0, 0), neck=(6, 0, 0))
    _to_mouth(c, 10, 14)
    c.key(28, 'smooth', chest=(-7, 0, 0), spine=(-5, 0, 0), sink=0.0, hips_at=(0.0, 0.03, -0.03), breath=2.6, flute_at=(0.0, 1.27, 0.76),
          flute_way=(-0.03, 0.70, 1.0))
    c.key(at - 4, 'smooth', chest=(-15, 0, 0), spine=(-9, 0, 0), hips_at=(0.0, 0.07, -0.02), breath=3.4, flute_at=(0.0, 1.40, 0.70),
          flute_way=(-0.02, 1.15, 0.95), flare=-0.02)
    c.key(at, 'smooth', head=(-20, 0, 0), neck=(-10, 0, 0), neck_at=(0.0, 0.02, 0.0))
    c.key(70, 'smooth', chest=(-17, 0, 0), spine=(-10, 0, 0), hips_at=(0.0, 0.085, -0.02), breath=1.4, flute_at=(0.0, 1.42, 0.70),
          flute_way=(-0.02, 1.22, 0.92), flare=0.0, head=(-23, 0, 0), neck=(-11, 0, 0), neck_at=(0.0, 0.03, 0.0), sink=0.0)
    c.key(81, 'smooth', chest=(12, 3, 2), spine=(8, 0, 0), hips_at=(0.0, -0.05, 0.02), breath=-1.0, sink=0.10, flute_at=(-0.02, 1.02, 0.70),
          flute_way=(-0.35, 0.05, 0.90))
    c.key(84, 'smooth', head=(13, 4, 0), neck=(7, 0, 0), neck_at=(0, 0, 0))
    c.key(93, 'smooth', chest=(2, 0, 0), spine=(-1, 0, 0), hips_at=(0.0, 0.005, 0.0), breath=0.9, sink=0.0, head=(3, 0, 0))
    _from_mouth(c, mod, 71, 22)
    _piped(c, (34, 70), 1.0)

    def trembles(f, ch):
        e = smooth(30, at, f) * smooth(74, 70, f)
        ch.add('breath', 0.28 * e * sin(2.4 * f))
        ch['ripple'] = np.array([0.016 * e + 0.05 * bump(f, 80, 9), 75.0 * f])
        ch.add('swirl', 1.8 * e * sin(2.0 * f + 0.5))
        for i, (bone, size) in enumerate((('head', 0.8), ('neck', 0.5), ('chest', 0.6), ('spine', 0.4))):
            ch.add(bone, (size * e * sin(2.4 * f - 0.8 * i), 0.0, 0.6 * size * e * sin(1.9 * f - 0.8 * i)))
        ch.add('flute_way', (0.02 * e * sin(2.4 * f), 0.02 * e * sin(2.0 * f), 0.0))
        ch['bulA'] = np.array([20.0, 0.3 + 0.022 * max(f - 16, 0.0), 0.10 * bump(f, 30, 15)])  # the breath goes up through him
        ch['stir'] = np.array([0.03 * e * (1.0 + sin(1.1 * f)), 0.0, 0.03 * e * (1.0 + sin(1.4 * f + 1.0))])
        ch.add('swF', 0.07 * bump(f, 84, 10))
    c.layer(trembles)
    c.mark(cry=at - 8)
    return done(mod, c)


def clips(mod):
    return [flute(mod), flute_2(mod), veil(mod), silk(mod), summon(mod), mask(mod), monastery(mod)]
