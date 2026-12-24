"""
The spells and the blow of Zkauba out of his costume, and how he takes one (docs/creature_models/zkauba.md, Phase 19a). The key is turned in his upper
right claw as in a lock, and the upper left is held out flat, palm first; what he does with all four at once is the fan, the turning rays and the
five suns, and those the man in the coat could not do. The clock comes for him as it came for the man. Struck, he folds and springs back; thrown off
his feet he comes down on his lower claws. Frames and windows are the game's.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

import zkauba_eldritch_life as life
import zkauba_eldritch_rig as rig_
from rig import qrot
from zkauba_eldritch_life import BALLS, META, MOVES, POINT, Bare, on_ball, sided
from zkauba_hold import Points, eased, puts, shivers, twitch, unit
from zkauba_kit import WITHIN, bump, goes, held, path, smooth, stands

KEY = (rig_.KEYWAY_, np.array([0.010, 0.172, 0.004]) + 0.085 * rig_.KEYWAY_)  # the way the key's bit lies in his claw, and where its end is from the wrist
LOOSED = np.array([0.0, 1.33, 0.87])  # where the game looses a bolt (systems/projectiles.ts)
LEVELLED = np.array([0.0, 1.36, 0.98])  # where the key's end is when he sends a ray down it
BEHIND, BESIDE = np.array([0.0, 0.0, -0.98]), np.array([0.0, 0.0, -0.31])  # where the clock comes for him, and where it has stood when he steps out
STANCE = {'L': (0.045, 0.060, 12.0), 'R': (0.045, -0.045, -14.0)}
BODY = ('hips', 'hips_rot', 'spine', 'waist', 'chest', 'neck', 'head', 'jaw')
ARM = ('hand', 'point', 'palm', 'elbow', 'crook', 'clav', 'open', 'spread', 'tie')
ARMS = [a + h for a in ARM for h in rig_.HANDS]
B = life.rest()


def clip(name, frames=None, starts=None, ends=True, **more):
    """A clip of his with everything it may move held at the carried pose from its first frame to its last (or begun from `starts`)."""
    c = Bare(name, frames or MOVES[name]['frames'], base=B, **more)
    for n in (*BODY, *ARMS):
        c.key(0, 'smooth', **{n: (starts or {}).get(n, B[n])})
        if ends:
            c.key(c.frames, 'smooth', **{n: B[n]})
    return c


def arm(h, hand=None, point=None, palm=None, elbow=None, crook=None, clav=None, open=None, spread=None, tie=None):
    """The channels of one arm, those that are said."""
    said = dict(hand=hand, point=point, palm=palm, elbow=elbow, crook=crook, clav=clav, open=open, spread=spread, tie=tie)
    return {k + h: (v if np.ndim(v) else (v,)) for k, v in said.items() if v is not None}


def bent(hips=None, turn=None, curl=0.0, yaw=0.0, roll=0.0, head=None, neck=None, jaw=None):
    """His trunk: `curl` more (or less) stoop than he is carried with, shared along it, turned `yaw` from the hips up."""
    out = {n: np.asarray(B[n], float) + np.array([curl * k, yaw * w, roll * w]) for n, k, w in (('spine', 0.28, 0.25), ('waist', 0.40, 0.35), ('chest', 0.32, 0.40))}
    if hips is not None:
        out['hips'] = np.asarray(B['hips'], float) + hips
    if turn is not None:
        out['hips_rot'] = np.asarray(B['hips_rot'], float) + turn
    for n, v in (('head', head), ('neck', neck), ('jaw', jaw)):
        if v is not None:
            out[n] = np.asarray(B[n], float) + v
    return out


def points(c, stance=None):
    return Points(c, on_ball, POINT, META, stance or STANCE)


def lives(c, much=1.0, seed=0.0, snout=1.0, sniffs=()):
    """What never rests in him: the snout, the rattle, the lower claws; let go at the clip's ends."""
    n = c.frames

    def goes_on(f, ch):
        e = eased(f, n)
        u = f / 170.0
        life.feels(ch, u, 6, 0.9 * snout * e, seed)
        life.rattles(ch, u, 7, 1.1 * much * e, seed)
        life.ticks(ch, u, 5, 0.7 * much * e, seed)
        for at in sniffs:
            life.sniffs(ch, f, at, e)
    return c.layer(goes_on)


def flung(c, *beats):
    """The snout thrown by what he does, tip last: each (frame, pitch, yaw), out in a few frames and slower back."""
    n = c.frames

    def thrown(f, ch):
        e = 1.0 - smooth(n - 9, n, f)
        for at, pitch, yaw in beats:
            for k in range(6):
                t = f - at - 1.4 * k
                much = (0.5 + 0.34 * k) * (bump(t, 0.0, 9.0) if t < 4.5 else bump(t, -13.0, 22.0) if t < 22.0 else 0.0)
                back = -0.35 * (0.5 + 0.34 * k) * bump(t, 18.0, 34.0)
                ch.add(f'snout{k}', (e * pitch * (much + back), e * yaw * (much + back), 0.0))
    return c.layer(thrown)


# -- the key ----------------------------------------------------------------------------------------------------------------------------------

LEVEL = {
    **bent((0.0, 0.045, 0.060), (-3, 0, 0), curl=-5, head=(-3, 0, -6), neck=(-2, 0, 0)),
    **arm('R', (-0.10, 1.30, 0.62), elbow=(-0.86, 0.10, -0.45), crook=0.30, clav=(0, 6, -4), open=(-9, -10), tie=0.0),
    **arm('L', (0.200, 1.355, 0.815), (-0.86, 0.02, 0.50), (-0.30, -0.80, -0.52), (0.90, 0.30, -0.20), 0.45, (0, -6, 5), (6, -16), 4.0, 0.0),
    **arm('LL', (0.430, 0.930, 0.330), (0.62, -0.10, 0.78), (0.10, -0.95, -0.12), (0.86, -0.10, -0.50), 0.55, (0, 0, 6), (18, 4), 8.0),
    **arm('LR', (-0.420, 0.890, 0.290), (-0.66, -0.16, 0.73), (-0.10, -0.95, -0.18), (-0.86, -0.12, -0.50), 0.55, (0, 0, -6), (16, 2), 8.0),
}


def drawn(c, tip, way, roll, much):
    return puts(c, 'R', KEY, tip, way, (0.55, 0.85, 0.0), roll, much)


def rays():
    """The first ray: he folds small, and rises out of it with the key levelled in both upper claws and the lower pair spread to hold him; it goes
    off down the key and throws his face back."""
    n, go = MOVES['zkauba_rays']['frames'], MOVES['zkauba_rays']['shot']['frame']
    c = clip('zkauba_rays', ends=False)
    c.key(12, 'smooth', **bent((0.0, -0.075, -0.060), (4, -8, 0), curl=9, yaw=-10, head=(-4, 14, 8), neck=(-4, 4, 0)))
    c.key(13, 'smooth', **arm('R', (-0.240, 1.150, 0.360), elbow=(-0.85, 0.30, -0.42), clav=(0, -5, -5)))
    c.key(15, 'smooth', **arm('L', (0.215, 1.080, 0.430), (-0.55, 0.30, 0.78), (-0.55, -0.80, -0.10), clav=(0, 5, 9), open=(20, 6)))
    c.key(17, 'smooth', **arm('LL', (0.165, 0.840, 0.300), open=(-16, -20)), **arm('LR', (-0.150, 0.815, 0.290), open=(-14, -20)))
    c.key(31, 'out', **LEVEL)
    tense = {**LEVEL, 'hips': LEVEL['hips'] + [0.0, -0.012, -0.012]}
    c.key(go - 1, 'smooth', **tense)
    kick = {**LEVEL, **bent((0.0, 0.015, -0.045), (-7, 0, 0), curl=-22, head=(-16, -4, -10), neck=(-6, 0, 0), jaw=(12, 0, 0)),
            **arm('L', (0.195, 1.430, 0.690)), **arm('LL', (0.500, 1.010, 0.250), (0.80, 0.30, 0.52), open=(28, 10)), **arm('LR', (-0.490, 0.960, 0.200), (-0.84, 0.22, 0.50), open=(28, 8))}
    c.key(go + 3, 'out', **kick)
    c.key(n, 'smooth', **LEVEL, jaw=B['jaw'])
    points(c).step('R', 6, 16, 0.075, -0.150, -22.0).step('L', 18, 29, 0.060, 0.120, 6.0)
    way = path((0, (0.0, 0.5, 0.85)), (13, (0.10, 0.80, 0.60)), (31, (0, 0, 1)), (go, (0, 0, 1)), (go + 3, (0, 0.26, 0.96), 'out'), (n, (0, 0, 1)))
    tip = path((0, (-0.16, 1.24, 0.70)), (13, (-0.14, 1.30, 0.50), 'smooth'), (31, LEVELLED, 'out'), (go - 1, LEVELLED - [0, 0.006, 0.012], 'smooth'), (go + 3, LEVELLED + [0.0, 0.10, -0.14], 'out'), (n, LEVELLED, 'smooth'))
    drawn(c, tip, way, path((0, 0), (13, -26, 'smooth'), (31, 0, 'smooth'), (go - 3, 0), (go, 34, 'in'), (n, 0, 'smooth')), lambda f: smooth(2, 12, f))
    c.layer(lambda f, ch: strains(f, ch, 18, go - 1))
    return flung(lives(c, 0.8, 0.3, sniffs=(5,)), (go, -9.0, 2.0))


def strains(f, ch, start, end, much=1.0):
    """What builds in him before a thing goes off: the four arms shake, each on its own beat."""
    for k, h in enumerate(rig_.HANDS):
        s = much * shivers(f + 0.8 * k, start, end, 3.2 + 0.3 * k)
        ch.add('hand' + h, (0.002 * s, 0.005 * s, 0.002 * s))
    ch.add('head', (0.0, 0.0, 0.8 * much * shivers(f, start, end, 3.6)))


def rays_2():
    """The second is brought over his head like a sting: the left claw lets go and is held out flat, palm first, he drops, and the key comes down level
    and is turned."""
    n, go = MOVES['zkauba_rays_2']['frames'], MOVES['zkauba_rays_2']['shot']['frame']
    c = clip('zkauba_rays_2', starts=LEVEL)
    over = {**bent((0.030, -0.060, -0.045), (2, -14, 0), curl=-10, yaw=-20, head=(2, 24, 10), neck=(0, 8, 0)), **arm('R', (-0.33, 1.58, 0.42), elbow=(-0.96, 0.25, -0.05), clav=(0, -8, -8), tie=0.0),
            **arm('L', (0.440, 1.300, 0.640), (0.10, 0.94, 0.32), (0.10, -0.30, 0.95), (0.85, -0.30, -0.35), 0.40, (0, -4, 8), (12, 0), 14.0, 0.0),
            **arm('LL', (0.300, 0.800, 0.360), open=(4, -6)), **arm('LR', (-0.330, 0.780, 0.300), open=(2, -8))}
    c.key(13, 'smooth', **over)
    c.key(18, 'smooth', **over)
    stung = {**bent((-0.030, -0.120, 0.090), (5, 12, 0), curl=4, yaw=14, head=(-9, -14, -10), neck=(-6, 2, 0)), **arm('R', (-0.12, 1.32, 0.66), elbow=(-0.95, 0.25, -0.25), clav=(0, 10, 0), tie=0.0),
             **arm('L', (0.520, 1.230, 0.500), (0.26, 0.92, 0.22), (0.25, -0.15, 0.95), (0.80, -0.45, -0.35), 0.40, (0, 6, 6), (18, 2), 15.0, 0.0),
             **arm('LL', (0.400, 0.760, 0.420), (0.35, -0.25, 0.90), (-0.05, -0.96, -0.25), open=(18, 4), spread=8.0), **arm('LR', (-0.390, 0.740, 0.180), (-0.70, -0.20, 0.68), (0.0, -0.96, -0.25), open=(16, 2), spread=8.0)}
    c.key(go - 1, 'in', **stung)
    c.key(go + 4, 'out', **{**stung, **bent((-0.010, -0.050, 0.000), (0, 8, 0), curl=-14, yaw=8, head=(-14, -12, -14), neck=(-6, -4, 0), jaw=(10, 0, 0))}, )
    c.key(go + 15, 'smooth', **{**stung, **bent((-0.018, -0.070, 0.040), (2, 8, 0), curl=0, yaw=8, head=(-4, -14, 6), neck=(-2, -4, 0))})
    c.key(n - 16, 'smooth', **bent((0.0, -0.022, 0.0), (0, 3, 0), curl=3, yaw=2, head=(1, -4, 3)), **arm('L', (0.345, 1.020, 0.440), (0.10, 0.20, 0.97), (-0.35, -0.90, 0.10), tie=0.8, open=(8, -4)))
    feet = points(c, {'L': (0.060, 0.120, 6.0), 'R': (0.075, -0.150, -22.0)})
    feet.step('R', 4, 13, 0.095, -0.060, -26.0).step('L', 15, go - 1, 0.085, 0.215, 2.0, lift=0.16).step('L', n - 27, n - 16, *STANCE['L']).step('R', n - 17, n - 6, *STANCE['R'])
    way = path((0, (0, 0, 1)), (13, (0.10, -0.10, 0.99)), (18, (0.06, -0.24, 0.97)), (go - 1, (0, 0, 1), 'in'), (go + 4, (0, 0.22, 0.97), 'out'), (go + 15, (0, 0.04, 1)), (n, (0.0, 0.5, 0.85)))
    tip = path((0, LEVELLED), (13, (-0.27, 1.66, 0.66), 'smooth'), (18, (-0.29, 1.67, 0.62), 'smooth'), (go - 1, LEVELLED + [0.0, 0.0, 0.02], 'in'), (go + 4, LEVELLED + [0.0, 0.11, -0.13], 'out'), (go + 15, LEVELLED + [0.0, 0.01, -0.05], 'smooth'), (n - 12, (-0.12, 1.28, 0.80), 'smooth'))
    drawn(c, tip, way, path((0, 0), (18, -34, 'smooth'), (go - 3, -28), (go + 1, 40, 'in'), (go + 15, 30), (n - 14, 0, 'smooth')), lambda f: 1.0 - smooth(n - 22, n - 6, f))
    c.layer(lambda f, ch: strains(f, ch, 10, go - 1, 0.8))
    return flung(lives(c, 0.8, 1.3, sniffs=(n - 24,)), (6, 4.0, 7.0), (go, -10.0, -3.0))


# -- all four at once ----------------------------------------------------------------------------------------------------------------------------


def fan():
    """He folds over the key with all four claws on it, as a dead insect folds, and opens: the key put out at you and the other three flung wide."""
    n, go = MOVES['zkauba_fan']['frames'], MOVES['zkauba_fan']['volley']['frame']
    c = clip('zkauba_fan')
    c.key(10, 'smooth', **bent((0.0, 0.035, -0.040), (-3, 5, 0), curl=-10, yaw=8, head=(-5, -10, -8), neck=(-3, 0, 0)))
    c.key(9, 'smooth', **arm('L', (0.480, 1.090, 0.380), (0.50, 0.10, 0.86), (-0.30, -0.95, 0.0), open=(16, 2)))
    c.key(12, 'smooth', **arm('LL', (0.340, 0.900, 0.330), (0.35, 0.10, 0.93), (-0.4, -0.9, 0.0), open=(12, 0)), **arm('LR', (-0.330, 0.870, 0.300), (-0.35, 0.05, 0.93), (0.4, -0.9, 0.0), open=(10, 0)))
    shut = {**bent((0.0, -0.170, -0.040), (8, 0, 0), curl=24, head=(12, 0, 5), neck=(8, 0, 0)), **arm('R', (-0.150, 0.870, 0.330), elbow=(-0.95, 0.15, -0.20), clav=(0, 12, 2)),
            **arm('L', (0.150, 0.985, 0.400), (-0.66, 0.42, 0.60), (-0.55, -0.55, -0.60), (0.95, 0.20, -0.20), 0.6, (0, -12, -2), (-10, -18), 0.0),
            **arm('LL', (0.105, 0.830, 0.375), (-0.62, 0.72, 0.30), (-0.60, -0.55, -0.55), (0.95, -0.20, -0.15), 0.6, (0, -10, 0), (-16, -24), 0.0),
            **arm('LR', (-0.095, 0.800, 0.360), (0.62, 0.72, 0.30), (0.60, -0.55, -0.55), (-0.95, -0.20, -0.15), 0.6, (0, 10, 0), (-16, -24), 0.0)}
    c.key(29, 'smooth', **shut)
    c.key(go - 5, 'smooth', **{**shut, 'hips': shut['hips'] + [0.0, -0.022, -0.010]})
    wide = {**bent((0.0, 0.020, 0.085), (-2, 0, 0), curl=-16, head=(-9, 0, -4), neck=(-4, 0, 0), jaw=(14, 0, 0)), **arm('R', (-0.16, 1.28, 0.55), elbow=(-0.90, 0.10, -0.40), clav=(0, 10, -4)),
            **arm('L', (0.640, 1.360, 0.330), (0.72, 0.52, 0.46), (-0.20, -0.42, 0.88), (0.60, 0.10, -0.80), 0.35, (0, 8, 12), (30, 12), 16.0),
            **arm('LL', (0.560, 0.860, 0.360), (0.82, -0.12, 0.56), (-0.25, 0.55, 0.80), (0.60, -0.45, -0.66), 0.35, (0, 6, 6), (28, 12), 16.0),
            **arm('LR', (-0.560, 0.820, 0.300), (-0.85, -0.18, 0.50), (0.25, 0.50, 0.83), (-0.60, -0.45, -0.66), 0.35, (0, -6, -6), (28, 12), 16.0)}
    c.key(go, 'in', **wide)
    c.key(go + 5, 'out', **{**wide, **bent((0.0, 0.032, 0.040), (-4, 0, 0), curl=-24, head=(-14, 3, 7), neck=(-5, 0, 0), jaw=(9, 0, 0)), **arm('L', (0.700, 1.400, 0.240), open=(34, 14)), **arm('LL', (0.610, 0.900, 0.280)), **arm('LR', (-0.620, 0.850, 0.210))})
    c.key(go + 19, 'smooth', **{**wide, **bent((0.012, -0.020, 0.030), (0, 0, 0), curl=-6, head=(-3, -9, 9), neck=(-1, -3, 0)), **arm('L', (0.560, 1.190, 0.360), (0.52, 0.30, 0.80), (-0.30, -0.80, 0.50), open=(16, 2), spread=8.0),
                                **arm('LL', (0.400, 0.850, 0.360), (0.45, 0.10, 0.88), (-0.45, -0.60, 0.40), open=(12, 0), spread=6.0), **arm('LR', (-0.420, 0.800, 0.310), (-0.50, 0.0, 0.86), (0.40, -0.60, 0.40), open=(10, 0), spread=6.0)})
    points(c).step('L', 13, 24, 0.110, 0.030, 18.0).step('R', 18, 28, 0.110, -0.010, -20.0).step('R', go - 4, go + 1, 0.120, 0.020, -22.0, lift=0.05).step('L', n - 26, n - 15, *STANCE['L']).step('R', n - 17, n - 6, *STANCE['R'])
    tip = path((8, (-0.16, 1.30, 0.62)), (29, (-0.130, 0.860, 0.590), 'smooth'), (go - 5, (-0.125, 0.835, 0.575), 'smooth'), (go, LOOSED, 'in'), (go + 5, LOOSED + [0.0, 0.07, -0.05], 'out'), (go + 19, LOOSED + [-0.05, -0.02, -0.04], 'smooth'), (n - 12, (-0.16, 1.24, 0.74), 'smooth'))
    way = path((8, (0.1, 0.6, 0.8)), (29, (0.30, 0.52, 0.80)), (go - 5, (0.32, 0.56, 0.76)), (go, (0, 0.05, 1), 'in'), (go + 5, (0, 0.24, 0.97), 'out'), (go + 19, (0.05, 0.10, 0.99)), (n, (0.0, 0.5, 0.85)))
    drawn(c, tip, way, path((0, 0), (29, -20, 'smooth'), (go - 4, -20), (go, 30, 'in'), (n - 12, 0, 'smooth')), lambda f: held(f, 8, 24, n - 20, n - 6))
    c.layer(lambda f, ch: strains(f, ch, 20, go - 4, 1.1))
    return flung(lives(c, 0.8, 2.1, sniffs=(2,)), (go - 1, -12.0, 0.0)).mark(loose=go)


def suns():
    """He sinks and looks up, and rises to his whole height: four claws and the key, one to each of Yaddith's five suns; they shut, and he pulls."""
    n, go = MOVES['zkauba_suns']['frames'], MOVES['zkauba_suns']['marks']['frame']
    c = clip('zkauba_suns')
    c.key(13, 'smooth', **bent((0.0, -0.130, -0.030), (3, -5, 0), curl=6, yaw=-6, head=(-16, 6, 7), neck=(-8, 0, 0)))
    c.key(14, 'smooth', **arm('L', (0.330, 0.880, 0.430), open=(-12, -16)), **arm('LL', (0.200, 0.780, 0.350), open=(-16, -20)), **arm('LR', (-0.210, 0.750, 0.340), open=(-16, -20)))
    up = {**bent((0.0, 0.085, 0.020), (-8, 0, 0), curl=-40, head=(-22, 0, 3), neck=(-14, 0, 0), jaw=(16, 0, 0)), **arm('R', (-0.26, 1.72, 0.20), elbow=(-0.90, -0.10, -0.40), clav=(0, 0, -16), tie=0.0),
          **arm('L', (0.420, 1.800, 0.210), (0.24, 0.94, 0.22), (-0.30, -0.15, 0.94), (0.85, -0.20, -0.45), 0.25, (0, 0, 18), (30, 12), 16.0, 0.0),
          **arm('LL', (0.620, 1.360, 0.260), (0.66, 0.70, 0.26), (-0.40, 0.10, 0.90), (0.60, -0.70, -0.35), 0.30, (0, 0, 14), (28, 12), 16.0, 0.0),
          **arm('LR', (-0.610, 1.300, 0.300), (-0.70, 0.66, 0.28), (0.40, 0.12, 0.90), (-0.60, -0.70, -0.35), 0.30, (0, 0, -14), (28, 12), 16.0, 0.0)}
    c.key(31, 'out', **{**up, **arm('LL', (0.560, 1.250, 0.300))})
    c.key(35, 'out', **arm('LL', (0.620, 1.360, 0.260)), )
    c.key(go - 2, 'smooth', **{**up, 'hips': up['hips'] + [0.0, 0.012, 0.0], **arm('L', (0.420, 1.825, 0.205), open=(33, 14)), **arm('LL', (0.622, 1.375, 0.255)), **arm('LR', (-0.612, 1.318, 0.292))})
    grip = {k + h: v for h in ('L', 'LL', 'LR') for k, v in (('open', (-20, -34)), ('spread', (0,)))}
    c.key(go + 1, 'in', **grip)
    down = {**bent((0.0, -0.165, 0.075), (8, 5, 0), curl=20, yaw=6, head=(-10, -8, -5), neck=(-5, -2, 0)), **arm('R', (-0.26, 0.92, 0.50), elbow=(-0.90, 0.30, -0.30), clav=(0, 6, 4), tie=0.0),
            **arm('L', (0.330, 0.860, 0.630), (-0.10, -0.62, 0.78), (-0.20, -0.75, -0.62), (0.90, 0.30, -0.30), 0.5, (0, -6, -4), tie=0.0),
            **arm('LL', (0.420, 0.560, 0.480), (0.20, -0.72, 0.66), (-0.20, -0.64, -0.74), (0.90, 0.10, -0.40), 0.5, (0, 0, -6), tie=0.0),
            **arm('LR', (-0.420, 0.540, 0.420), (-0.24, -0.74, 0.62), (0.20, -0.62, -0.75), (-0.90, 0.10, -0.40), 0.5, (0, 0, 6), tie=0.0)}
    c.key(go + 11, 'in', **down)
    c.key(go + 15, 'out', **{**down, 'hips': down['hips'] + [0.0, 0.030, -0.010], 'chest': down['chest'] - [5, 0, 0]})
    c.key(go + 26, 'smooth', **{**down, 'hips': down['hips'] + [0.012, 0.016, -0.020], 'head': np.asarray(down['head']) + [-3, -7, 12], **arm('L', open=(-4, -14)), **arm('LL', open=(0, -14)), **arm('LR', open=(2, -12))})
    c.key(n - 12, 'smooth', **{'tie' + h: (0.7,) for h in rig_.HANDS})
    points(c).step('L', 5, 15, 0.080, 0.020, 16.0).step('R', 10, 20, 0.085, -0.020, -18.0).step('L', go + 3, go + 11, 0.090, 0.150, 14.0).step('L', n - 23, n - 13, *STANCE['L']).step('R', n - 16, n - 6, *STANCE['R'])
    tip = path((4, (-0.16, 1.25, 0.70)), (14, (-0.18, 1.10, 0.62), 'smooth'), (31, (-0.17, 2.06, 0.26), 'out'), (go - 1, (-0.17, 2.09, 0.24), 'smooth'), (go + 6, (-0.36, 1.62, 0.88), 'in'), (go + 11, (-0.10, 0.80, 0.80), 'linear'), (go + 15, (-0.10, 0.84, 0.77), 'out'), (go + 26, (-0.11, 0.86, 0.76), 'smooth'), (n - 12, (-0.15, 1.16, 0.74), 'smooth'))
    way = path((4, (0.0, 0.5, 0.85)), (14, (0.05, 0.30, 0.95)), (31, (0.22, 0.97, 0.08), 'out'), (go - 1, (0.22, 0.97, 0.08)), (go + 11, (0.20, -0.58, 0.79), 'in'), (go + 26, (0.18, -0.40, 0.90)), (n, (0.0, 0.5, 0.85)))
    drawn(c, tip, way, path((0, -60), (31, -60), (go - 4, -60), (go + 3, -2, 'smooth'), (go + 26, -20), (n - 12, -60, 'smooth')), lambda f: held(f, 3, 14, n - 18, n - 5))
    c.layer(lambda f, ch: strains(f, ch, 26, go - 1, 1.2))
    return flung(lives(c, 0.8, 3.2, sniffs=(go + 28,)), (24, -7.0, 0.0), (go + 6, 9.0, 0.0))


# -- the turning rays ------------------------------------------------------------------------------------------------------------------------------


def toward(deg):
    """The way `deg` degrees round him, positive to his right, as the game tells its arcs."""
    a = np.radians(deg)
    return np.array([-np.sin(a), 0.0, np.cos(a)])


def around(s, deg):
    """A foot's place when he stands as he is carried but turned `deg` to his left: how far out, how far ahead, its yaw (Points.step)."""
    x, z, yaw = STANCE[s]
    p, a = BALLS[s] + sided(s, x + 0.050, 0.0, 0.0) + [0.0, 0.0, 1.3 * z], np.radians(deg)
    q = np.array([p[0] * np.cos(a) + p[2] * np.sin(a), 0.0, p[2] * np.cos(a) - p[0] * np.sin(a)])
    return (1.0 if s == 'L' else -1.0) * (q[0] - BALLS[s][0]), q[2] - BALLS[s][2], yaw + deg


def sweep():
    """The turning rays: one down the key and one out of the open claw behind it, his two upper arms put straight out in one line, low over the ground;
    he goes round under them on quick feet, and is a moment coming back."""
    m = MOVES['zkauba_sweep']
    n, (on, off), (a, b) = m['frames'], m['sweep']['window'], m['sweep']['arc']
    c = clip('zkauba_sweep')
    turned = path((0, 0), (12, -16, 'smooth'), (on - 6, 40, 'smooth'), (on, 38, 'smooth'), (off, 112, 'linear'), (off + 7, 120, 'out'), (n - 5, 0, 'smooth'), (n, 0))
    late = path((0, 0), (15, -10, 'smooth'), (on - 3, 34, 'smooth'), (on + 3, 36, 'smooth'), (off + 3, 104, 'linear'), (off + 11, 112, 'out'), (n - 2, 0, 'smooth'), (n, 0))
    bearing = path((14, 38), (on - 7, a + 8, 'smooth'), (on, a, 'smooth'), (off, b, 'linear'), (off + 7, b - 7, 'out'), (n - 14, -10, 'smooth'))
    c.key(13, 'smooth', **bent((0.0, -0.040, -0.030), curl=8, head=(-4, 12, 8)))
    low = {**bent((0.0, -0.215, 0.050), (4, 0, 0), curl=6, head=(-10, 0, 0), neck=(-6, 0, 0)), **arm('LL', (0.130, 0.850, 0.400), open=(-18, -26)), **arm('LR', (-0.110, 0.810, 0.370), open=(-18, -26))}
    c.key(on - 8, 'smooth', **low)
    c.key(on + 2, 'out', **{**low, 'hips': low['hips'] + [0.0, 0.022, -0.012], 'jaw': (10, 0, 0)})
    c.key(on + 12, 'smooth', **low)
    c.key(off, 'smooth', **low)
    c.key(off + 10, 'smooth', **{**bent((0.0, -0.090, 0.0), curl=2, head=(-2, -10, 9)), **arm('LL', (0.250, 0.830, 0.330), open=(8, -4)), **arm('LR', (-0.250, 0.800, 0.320), open=(6, -4))})
    c.key(16, 'smooth', **arm('L', (0.360, 1.000, 0.360), (0.40, 0.10, 0.90), (-0.40, -0.90, 0.0), open=(10, -4)))
    c.key(on - 8, 'smooth', openL=(26, 8), spreadL=(14,), clavL=(0, 6, 4), clavR=(0, -4, -4), crookL=(0.16,), crookR=(0.16,), elbowL=(0.2, 0.2, -1.0))
    c.key(off, 'smooth', openL=(26, 8), spreadL=(14,), clavL=(0, 6, 4), clavR=(0, 8, -4), crookL=(0.16,), crookR=(0.16,), elbowL=(0.2, 0.2, -1.0))
    feet = points(c)
    beat = (off - on) / 4.4
    feet.step('R', 15, 25, *around('R', 24)).step('L', 24, 35, *around('L', 36)).step('R', 33, on - 3, *around('R', 40))
    for k, (s, deg) in enumerate((('L', 62), ('R', 74), ('L', 96), ('R', 108))):
        feet.step(s, int(on + 3 + k * beat), int(on + 3 + (k + 0.92) * beat), *around(s, deg), lift=0.10)
    feet.step('L', off + 7, off + 15, *around('L', 60)).step('R', off + 12, off + 20, *around('R', 44)).step('L', off + 19, off + 28, *STANCE['L']).step('R', off + 23, n - 2, *STANCE['R'])

    home = path((off, (0.62, 1.02, -0.36)), (off + 14, (0.63, 1.03, 0.10), 'smooth'), (n - 4, B['handL'], 'smooth'))
    points_ = path((off, (0.80, 0.02, -0.60)), (off + 14, (0.88, 0.10, 0.40), 'smooth'), (n - 4, B['pointL'], 'smooth'))
    palms = path((off, (-0.60, 0.0, -0.80)), (off + 14, (-0.10, -0.90, -0.30), 'smooth'), (n - 4, B['palmL'], 'smooth'))

    def round_(f, ch):
        y, z = float(turned(f)[0]), float(late(f)[0])
        ch.add('hips_rot', (0.0, 0.62 * y, 0.0)).add('spine', (0.0, 0.10 * y, 0.0)).add('waist', (0.0, 0.14 * y, 0.0)).add('chest', (0.0, 0.14 * y, 0.0))
        ch.add('neck', (0.0, 0.35 * (z - y) - 0.12 * z, 0.0)).add('head', (0.0, 0.65 * (z - y) - 0.22 * z, 0.0))
        r = np.radians(0.62 * y)
        for s in 'LR':
            p = sided(s, 0.42, 0.0, 1.0)
            ch['knee' + s] = np.array([p[0] * np.cos(r) + p[2] * np.sin(r), 0.0, p[2] * np.cos(r) - p[0] * np.sin(r)])
        k = held(f, 16, on - 8, off + 4, off + 20)
        if k > 0.0:
            out = -toward(float(bearing(f)[0]))
            ahead = np.array([out[2], 0.0, -out[0]])  # (the way it is going round)
            wrist = out * 0.80 + [0.0, 1.02, 0.0]
            for name, to in (('handL', wrist), ('pointL', out + [0.0, 0.02, 0.0]), ('palmL', ahead), ('tieL', 0.0)):
                ch[name] = ch.v(name, (1.0,) if name == 'tieL' else (0, 0, 0)) * (1.0 - k) + np.asarray(to) * k
        if f > off:  # (the open claw comes home as his breast does, out at his own left side: never across his back)
            a, own = np.radians(y), smooth(off + 2, off + 14, f)
            for name, way in (('handL', home), ('pointL', points_), ('palmL', palms)):
                p = way(f)
                p = np.array([p[0] * np.cos(a) + p[2] * np.sin(a), p[1], p[2] * np.cos(a) - p[0] * np.sin(a)])
                out = -toward(float(bearing(f)[0]))
                held_ = {'handL': out * 0.80 + [0.0, 1.02, 0.0], 'pointL': out + [0.0, 0.02, 0.0], 'palmL': np.array([out[2], 0.0, -out[0]])}[name]
                ch[name] = held_ * (1.0 - own) + p * own
            ch['tieL'] = np.array([smooth(n - 14, n - 2, f)])
    c.layer(round_)
    drawn(c, lambda f: toward(float(bearing(f)[0])) * 1.245 + [0.0, 1.02, 0.0], lambda f: toward(float(bearing(f)[0])), path((0, 0), (on - 6, -40, 'smooth'), (on, 30, 'in'), (off, 60, 'linear'), (off + 20, 0, 'smooth')),
          lambda f: held(f, 14, on - 8, off + 4, off + 20))
    c.layer(lambda f, ch: strains(f, ch, 26, on - 1))
    c.layer(lambda f, ch: strains(f, ch, on + 4, off - 1, 0.7))
    return flung(lives(c, 0.8, 4.4), (on, -6.0, 8.0), (off + 6, 4.0, -12.0))


# -- the clock ----------------------------------------------------------------------------------------------------------------------------------


def made(p):
    """A place told of him upright, as he was made, given as he is carried."""
    q, at = rig_.carried_breast()
    return at + qrot(q, np.asarray(p, float) - rig_.HEADS['chest'])


def _way(v):
    return qrot(rig_.carried_breast()[0], np.asarray(v, float))


def folded():
    """His arms as they are laid in the clock: the upper pair crossed over the lower."""
    out = {}
    for h, hand, point, palm, elbow in (('R', (0.055, 1.275, 0.300), (0.62, 0.74, 0.16), (0.25, 0.0, -0.97), (-0.95, -0.30, 0.05)), ('L', (-0.050, 1.205, 0.350), (-0.62, 0.74, 0.16), (-0.25, 0.0, -0.97), (0.95, -0.30, 0.05)),
                                        ('LL', (-0.035, 1.020, 0.262), (-0.72, 0.62, 0.20), (-0.20, 0.0, -0.98), (0.92, -0.40, 0.0)), ('LR', (0.050, 0.960, 0.292), (0.72, 0.62, 0.20), (0.20, 0.0, -0.98), (-0.92, -0.40, 0.0))):
        out.update(arm(h, made(hand), _way(point), _way(palm), _way(elbow), 0.5, (0, 0, 0), (-14, -22), 0.0))
    return out


UPRIGHT = bent((0.0, 0.035, 0.0), (-6, 0, 0), curl=-20, head=(13, 0, 0), neck=(5, 0, 0))
IN = MOVES['zkauba_clock']['effect']['window'][0]


def shut_in(z):
    return {**UPRIGHT, 'hips': np.asarray(UPRIGHT['hips']) + [0.0, 0.0, z], **folded()}


def standing(s, z):
    """A foot side by side with the other, `z` further back."""
    return (-0.020, z, 5.0 if s == 'L' else -5.0)


def into():
    """The clock stands up out of a slit behind him; he goes in backward, folding all four arms, and it shuts; on the frame it carries him it is beside
    you, shut, and something in it scratches."""
    n = MOVES['zkauba_clock']['frames']
    c = clip('zkauba_clock', ends=False)
    there, here = float(BEHIND[2] + WITHIN[2]), float(BESIDE[2] + WITHIN[2])
    c.key(7, 'smooth', **bent((0.0, -0.060, 0.030), (3, 0, 0), curl=7, head=(-6, 9, 6)))
    c.key(15, 'smooth', **bent((0.0, -0.090, there * 0.38), (-2, -5, 0), curl=-6, yaw=-6, head=(4, 14, 0)))
    c.key(11, 'smooth', **arm('L', (0.420, 1.050, 0.480), (0.20, 0.25, 0.95), (-0.30, -0.92, 0.20), open=(18, 2)))
    c.key(25, 'smooth', **shut_in(there))
    c.key(IN - 1, 'linear', **shut_in(there))
    c.key(IN, 'linear', **shut_in(here))
    c.key(n, 'linear', **shut_in(here))
    points(c).step('R', 3, 13, 0.010, there * 0.50, -8.0).step('L', 7, 25, *standing('L', there), lift=0.15).step('R', 15, 26, *standing('R', there), lift=0.17)
    for s in 'LR':
        x, z, yaw = standing(s, there)
        c.key(IN - 1, 'linear', **{'foot' + s: on_ball(s, POINT, x, z, yaw)})
        c.key(IN, 'linear', **{'foot' + s: on_ball(s, POINT, x, here, yaw)})
        high = sided(s, 0.42, 1.0, 0.8)  # (the knee goes up as he hops backward, or it would fold the other way under him)
        c.key(3, 'smooth', **{'knee' + s: sided(s, 0.42, 0.0, 1.0)})
        for f in (11, 25):
            c.key(f, 'smooth', **{'knee' + s: high})
        c.key(36, 'smooth', **{'knee' + s: sided(s, 0.42, 0.0, 1.0)})

    def comes(f, ch):
        before = f < IN - 0.5
        door = 112.0 * (smooth(6, 14, f) - smooth(22, IN - 2, f)) if before else 3.5 * twitch(f, (IN + 7, 3, 1.0), (IN + 14, 3, 1.4))
        stands(ch, f, BEHIND if before else BESIDE, 0.0, opens=(0, 9), door=max(0.0, door), turned=goes(f + 40.0 * smooth(24, 50, f)))
        k = twitch(f, (IN + 7, 4, 1.0), (IN + 14, 4, -1.0))
        ch.add('clock_rot', (0.0, 0.0, 0.9 * k)).add('chest', (4.0 * k, 3.0 * k, 0.0))
    c.layer(comes)

    def stirs(f, ch):
        e = smooth(0, 8, f)
        life.feels(ch, f / 170.0, 6, 0.8 * e * (1.0 - smooth(n - 9, n, f)), 5.0)
        life.rattles(ch, f / 170.0, 7, e * (1.0 - smooth(IN + 14, n, f)), 5.0)
    return c.layer(stirs)


def hands():
    """The door is flung back and he comes out of it low, with his upper right arm straightened to its whole length, and lays the claw round in front of
    him from his right to his left; then he draws in his arm, and the clock goes as it came."""
    m = MOVES['zkauba_hands']
    n, (on, off) = m['frames'], m['hit']['window']
    here = float(BESIDE[2] + WITHIN[2])
    c = clip('zkauba_hands', starts=shut_in(here))
    c.key(10, 'smooth', **bent((-0.010, -0.050, -0.270), (0, -14, 0), curl=0, yaw=-26, head=(-2, 32, 4), neck=(-3, 8, 0)))
    c.key(12, 'smooth', **arm('R', (-0.370, 1.060, 0.340), (-0.45, 0.15, 0.88), (0.35, -0.90, 0.20), (-0.80, 0.10, -0.55), 0.4, (0, -6, -5), (0, -8), 0.0, 1.0))
    c.key(on - 10, 'smooth', tieR=(0.0,))
    wound = {**bent((-0.100, -0.150, 0.110), (2, -26, -3), curl=6, yaw=-46, roll=-6, head=(-6, 46, 6), neck=(-3, 14, 0)), **arm('L', (0.350, 1.030, 0.440), (0.15, 0.10, 0.98), (-0.40, -0.90, 0.10), clav=(0, 0, 8), open=(14, 0)),
             **arm('LL', (0.200, 0.820, 0.350), open=(-6, -12)), **arm('LR', (-0.260, 0.800, 0.260), open=(-6, -14))}
    c.key(on - 7, 'smooth', **wound)
    c.key(on, 'in', **{**wound, 'hips': wound['hips'] + [0.012, -0.020, 0.100], 'hips_rot': wound['hips_rot'] + [2, 6, 0]})
    mid = 0.5 * (on + off)
    c.key(mid, 'linear', **bent((0.030, -0.190, 0.360), (8, 8, 0), curl=12, yaw=10, head=(-14, -8, -4), neck=(-8, -4, 0), jaw=(8, 0, 0)))
    c.key(off, 'linear', **bent((0.130, -0.170, 0.290), (6, 42, 4), curl=8, yaw=62, roll=8, head=(-15, -40, -15), neck=(-12, -14, -6)))
    c.key(off + 6, 'out', **bent((0.145, -0.150, 0.240), (4, 47, 4), curl=4, yaw=68, roll=8, head=(-18, -40, -18), neck=(-15, -14, -8)))
    c.key(off + 12, 'smooth', head=(-19, -28, -17), neck=(-15, -10, -8))
    c.key(off + 17, 'smooth', **bent((0.060, -0.080, 0.110), (2, 20, 2), curl=4, yaw=24, head=(2, -18, 9), neck=(-1, -6, 0)))
    c.key(off, 'smooth', **arm('L', (0.470, 1.080, 0.060), (0.74, 0.15, -0.60), (-0.30, -0.88, -0.35), (0.40, 0.20, -0.90), 0.4, (0, 14, 6), (26, 8), 12.0), **arm('LL', (0.330, 0.850, 0.200), (0.45, 0.30, 0.80), open=(14, 0)), **arm('LR', (-0.190, 0.780, 0.390), open=(-14, -22)))
    c.key(on - 4, 'smooth', clavR=(0, -14, -3), crookR=(0.22,), openR=(4, -6))
    c.key(mid, 'smooth', clavR=(0, 10, -3), crookR=(0.18,), openR=(12, 0), spreadR=(8,))
    c.key(off + 5, 'smooth', clavR=(0, 20, 0), crookR=(0.18,), openR=(8, -4), spreadR=(6,), tieR=(0.0,))
    c.key(off + 22, 'smooth', **arm('R', (-0.170, 1.120, 0.600), (0.30, 0.30, 0.90), (0.55, -0.75, -0.30), (-0.90, 0.10, -0.35), 0.5, (0, 4, 0), (-6, -10), 0.0, 1.0))
    feet = points(c, {s: standing(s, here) for s in 'LR'})
    feet.step('L', 6, 17, 0.090, 0.260, 6.0, lift=0.17).step('R', 14, on - 3, 0.130, 0.060, -30.0, lift=0.15)
    feet.step('R', on + 2, off - 2, 0.080, 0.330, 6.0, lift=0.08).step('L', off - 4, off + 5, 0.150, 0.170, 34.0, lift=0.08)
    feet.step('R', off + 9, off + 18, *STANCE['R']).step('L', off + 16, off + 26, *STANCE['L'])
    bearing = path((on - 9, 98), (on - 2, 92, 'smooth'), (on, 84, 'in'), (off, -78, 'linear'), (off + 6, -100, 'out'), (off + 19, -14, 'smooth'))

    def comes(f, ch):
        k = held(f, on - 11, on - 2, off + 8, off + 21)
        if k > 0.0:  # (the claw's own way round: told in his own frame, whatever his breast does)
            deg = float(bearing(f)[0])
            ahead = max(0.0, np.cos(np.radians(deg)))
            p = toward(deg) * (1.00 + 0.10 * ahead - 0.03 * smooth(50.0, 80.0, -deg) - 0.42 * smooth(off + 1, off + 19, f)) + [0.0, 1.29 - 0.02 * ahead - 0.20 * smooth(off, off + 10, f), 0.05 + 0.10 * smooth(20.0, 90.0, -deg)]
            out_ = np.array([-toward(deg)[2], -0.35, toward(deg)[0]])  # (the elbow on the outer side of the arm, wherever it points: never up in his jaw)
            out, along = toward(deg - 12.0), np.array([np.cos(np.radians(deg - 12.0)), -0.14, np.sin(np.radians(deg - 12.0))])
            for name, to in (('handR', p), ('pointR', out), ('palmR', along), ('elbowR', out_)):
                ch[name] = ch.v(name) * (1.0 - k) + np.asarray(to) * k
        door = 164.0 * smooth(1, 11, f) - 6.0 * bump(f, 9, 17) - 164.0 * smooth(off + 16, n - 2, f)
        stands(ch, f, BESIDE, 0.0, opens=(-9, 0), shuts=(off + 4, off + 15), door=door, turned=goes(93.0 + f, smooth(0, n, f), 93.0 + n))
    c.layer(comes)
    return flung(lives(c, 0.8, 6.0), (on + 2, 2.0, -12.0), (off + 4, 0.0, 10.0)).mark(hit0=on, hit1=off)


# -- struck ----------------------------------------------------------------------------------------------------------------------------------------


def hurt(way):
    """He gives at every joint at once, away from it, all four claws flying open; and is still again, at another angle."""
    n = 28
    c = clip('hurt_' + way, n)
    go = {'front': dict(hips=(0.010, 0.010, -0.085), turn=(-6, 4, 0), curl=-30, yaw=6, head=(20, -8, 9), neck=(9, 0, 0)), 'back': dict(hips=(-0.010, -0.070, 0.095), turn=(7, -4, 0), curl=16, yaw=-6, head=(-22, 8, -8), neck=(-12, 0, 0)),
          'left': dict(hips=(-0.090, -0.040, 0.0), turn=(0, -9, -7), curl=-4, yaw=-22, roll=-20, head=(-2, 20, -18), neck=(0, 8, -7)), 'right': dict(hips=(0.090, -0.042, 0.0), turn=(0, 9, 7), curl=-4, yaw=22, roll=20, head=(-3, -20, 18), neck=(0, -8, 7))}[way]
    late = {k: go.pop(k) for k in ('head', 'neck')}
    c.key(4, 'out', **bent(**go))
    c.key(6, 'out', **{k: np.asarray(B[k]) + v for k, v in late.items()})
    back = bent(hips=-0.30 * np.asarray(go['hips']), turn=-0.25 * np.asarray(go['turn'], float), curl=-0.3 * go['curl'], yaw=-0.3 * go['yaw'], roll=-0.3 * go.get('roll', 0.0))
    c.key(14, 'smooth', **back)
    c.key(17, 'smooth', head=np.asarray(B['head']) - 0.35 * np.asarray(late['head'], float), neck=np.asarray(B['neck']) - 0.3 * np.asarray(late['neck'], float))
    x, z = {'front': (0.0, 0.04), 'back': (0.0, -0.05), 'left': (0.05, 0.0), 'right': (-0.05, 0.0)}[way]
    for k, (h, y, wide) in enumerate((('L', 0.10, 0.10), ('LR', -0.03, 0.15), ('R', 0.06, 0.05), ('LL', -0.02, 0.15))):
        at = np.asarray(B['hand' + h], float) + [rig_.side(h) * wide + x, y, z]
        c.key(5 + k, 'out', **{'hand' + h: at, 'open' + h: ((24, 10) if h != 'R' else (-2, -8)), 'spread' + h: ((12,) if h != 'R' else (0,)), 'clav' + h: (0, 0, rig_.side(h) * 9)})
        c.key(16 + k, 'smooth', **{'hand' + h: np.asarray(B['hand' + h], float) - 0.18 * (at - B['hand' + h]), 'open' + h: np.asarray(B['open' + h], float) - [6, 6], 'spread' + h: (0,)})
    pace = points(c)
    s, dx, dz = {'front': ('R', 0.0, -0.13), 'back': ('L', 0.0, 0.13), 'left': ('R', 0.13, 0.0), 'right': ('L', 0.13, 0.0)}[way]
    x0, z0, yaw = STANCE[s]
    pace.step(s, 1, 8, x0 + dx, z0 + dz, yaw, lift=0.09).step(s, 15, 23, x0, z0, yaw, lift=0.09)
    pitch, turn = {'front': (-11, 3), 'back': (12, -3), 'left': (-3, -14), 'right': (-3, 14)}[way]
    return flung(lives(c, 0.8, 1.7 + len(way)), (2, pitch, turn))


def stagger():
    """Thrown off his feet he comes down on his lower claws, four-footed, hangs there with his snout swinging, and is up again all at once."""
    n = MOVES['stagger']['frames']
    c = clip('stagger')
    c.key(5, 'out', **bent((0.0, -0.030, -0.080), (-9, 6, 0), curl=-26, yaw=8, head=(16, -12, 12), neck=(6, 0, 0)), **arm('L', (0.470, 1.120, 0.360), (0.40, 0.55, 0.72), open=(28, 12), spread=14.0), **arm('LL', (0.340, 0.860, 0.350), (0.40, 0.20, 0.89), open=(24, 8), spread=12.0), **arm('LR', (-0.350, 0.830, 0.320), (-0.45, 0.10, 0.88), open=(24, 8), spread=12.0))
    drop = {**bent((0.0, -0.385, 0.035), (22, -6, 0), curl=24, yaw=-8, head=(14, 6, -10), neck=(10, 0, 0)), **arm('R', (-0.330, 0.880, 0.520), elbow=(-0.90, 0.30, -0.20), clav=(0, 0, -4)), **arm('L', (0.400, 1.010, 0.560), (0.05, 0.25, 0.97), (-0.30, -0.93, 0.20), open=(10, -6), spread=4.0),
            **arm('LL', (0.290, 0.155, 0.540), (0.18, -0.62, 0.76), (0.0, -0.78, -0.62), (0.92, 0.35, 0.0), 0.5, (0, 0, -6), (30, 4), 16.0, 0.0), **arm('LR', (-0.290, 0.150, 0.540), (-0.20, -0.62, 0.75), (0.0, -0.78, -0.62), (-0.92, 0.35, 0.0), 0.5, (0, 0, 6), (30, 4), 16.0, 0.0)}
    c.key(13, 'in', **drop)
    c.key(16, 'out', **{**drop, 'hips': drop['hips'] + [0.0, -0.030, 0.010], 'chest': drop['chest'] + [5, 0, 0], 'head': drop['head'] + np.array([6, 0, 0])})
    c.key(22, 'smooth', **{**drop, 'hips': drop['hips'] + [0.014, -0.050, 0.0], 'head': drop['head'] + np.array([-9, -15, 15]), 'neck': drop['neck'] + np.array([-5, -5, 0])})
    c.key(21, 'smooth', **{k: v for k, v in drop.items() if k.endswith(('LL', 'LR'))})
    c.key(27, 'smooth', **arm('LL', (0.330, 0.620, 0.470), (0.20, -0.20, 0.96), open=(16, 0), tie=0.5), **arm('LR', (-0.320, 0.600, 0.440), (-0.20, -0.20, 0.96), open=(16, 0), tie=0.5))
    c.key(23, 'smooth', handL=(0.360, 0.960, 0.520), pointL=(0.10, 0.20, 0.97))
    points(c).step('R', 2, 9, 0.090, -0.190, -26.0).step('L', 6, 13, 0.095, -0.060, 22.0).step('L', 21, 31, *STANCE['L']).step('R', 24, 33, *STANCE['R'])
    return flung(lives(c, 0.9, 2.9), (3, -9.0, 4.0), (12, 13.0, -4.0))


def evade():
    """A skitter: folded low in two frames, all feet off the ground at once, and there."""
    n = MOVES['evade']['frames']
    c = clip('evade')
    c.key(4, 'out', **bent((0.0, -0.175, 0.040), (9, 8, 0), curl=14, yaw=12, head=(-10, -12, -8), neck=(-6, 0, 0)), **arm('R', (-0.270, 0.990, 0.400), clav=(0, 0, -5)), **arm('L', (0.360, 0.880, 0.340), (0.20, -0.30, 0.93), open=(-6, -12)))
    c.key(3, 'out', handLL=np.asarray(B['handLL']) + [0.030, 0.090, 0.060])  # (his thigh comes up under it)
    c.key(8, 'smooth', **arm('LL', (0.270, 0.840, 0.330), (0.20, 0.10, 0.97), open=(16, 2)), **arm('LR', (-0.270, 0.780, 0.270), (-0.20, 0.0, 0.98), open=(14, 0)))
    c.key(13, 'smooth', **bent((0.0, -0.135, 0.020), (4, -5, 0), curl=8, yaw=-8, head=(-6, 10, 6), neck=(-3, 0, 0)))
    c.key(18, 'smooth', **bent((0.0, 0.020, -0.020), (-2, -3, 0), curl=-8, yaw=-3, head=(3, 6, 8), neck=(1, 0, 0)), **arm('L', (0.330, 1.000, 0.450), open=(12, 0)))
    points(c).step('L', 0, 9, 0.105, 0.110, 18.0, lift=0.13).step('R', 2, 12, 0.110, -0.090, -20.0, lift=0.13).step('L', 14, 20, *STANCE['L'], lift=0.08).step('R', 17, 23, *STANCE['R'], lift=0.08)
    return flung(lives(c, 0.8, 3.7), (3, 7.0, 6.0))


def clips(sk, mod):
    return [rays(), rays_2(), fan(), into(), hands(), sweep(), suns(), *(hurt(w) for w in ('front', 'back', 'left', 'right')), stagger(), evade()]
