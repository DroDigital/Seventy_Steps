"""
The robed High Priest's life (docs/creature_models/high_priest.md; Phase 16c, 2026-12-22): how he stands, goes and turns, and is struck.
"The stealthy padding of shapeless paws on the stones" is all that is told of how he moves. He is a lump under silk, and never still:
standing, something goes round slowly beneath the robe, comes up under the breast and moves the mask from within; going, two unseen pads
tread under the hem and the lump rocks over them from hip to hip, the hem running from before backward as they pass; he never hurries.
Struck, the silk goes in where the blow falls, and what is under it recoils a beat later, elsewhere. The blows are in
high_priest_blows.py; the stagger, the fall, the coming and the change of phase in high_priest_fall.py. His channels: high_priest.py.
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

import numpy as np

from keykit import Clip
from motion import wander
from region_skin import smooth

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(HERE, '..', 'build', 'game.json')))['high_priest']


def new(mod, name, frames, loop=False, stride=0.0):
    return Clip(name, frames, loop=loop, stride=stride, base=mod.CARRIED)


def done(mod, c, begin=None, end=None, stays=False):
    """A one-shot's ends keyed: every channel it uses begins as `begin` has it and ends as `end` has it, or as he is carried (`stays`: as it
    was last keyed, for what is not got up from). And its last layer: the swells that follow from the pose (high_priest.swollen)."""
    if not c.loop:
        for ends, at in ((begin or {}, 0), (end or {}, c.frames)):
            for name in {*c.keys, *ends}:
                keys = c.keys.setdefault(name, [])
                if any(k[0] == at for k in keys) or (stays and at and name not in ends):
                    continue
                like = keys[0][1] if keys else ends[name]
                value = ends.get(name, mod.CARRIED.get(name, np.zeros_like(np.asarray(like, float))))
                keys.append((float(at), np.asarray(value, float), 'smooth'))
    c.layer(mod.swollen)
    return c


def bump(f, at, wide):
    """A swell and its going: one at `at`, nothing `wide` frames to either side."""
    return float(cos(pi / 2 * min(abs(f - at) / wide, 1.0)) ** 2)


def ends(f, frames, over=10):
    """Nought at a one-shot's two ends, one between them."""
    return float(smooth(0, over, f) * smooth(frames, frames - over, f))


def stirred(c, seed=0.0, depth=1.0, over=10, breath=1.0):
    """What is never still in him, laid over a one-shot and gone at its ends: his breath, the lump's slow slumping, and something under the silk
    that shifts about."""
    F = c.frames
    beats = max(1, round(F / 80))

    def life(f, ch):
        e = depth * ends(f, F, over)
        u = f / F
        air = wander(u, beats, seed)
        slump = wander(u, 1, seed + 1.7)
        ch.add('breath', 0.35 * breath * e * air)
        ch.add('hips_at', np.array([0.012 * slump, -0.004 * air, 0.0]) * e)
        ch.add('hips', np.array([0.0, 0.0, -1.4 * slump]) * e)
        ch.add('neck', np.array([0.8 * air, 1.6 * wander(u, 1, seed + 0.6), 0.9 * slump]) * e)
        a = seed * 97.0 + 150.0 * u
        ch.add('swL', 0.018 * e * wander(u, beats, seed + 2.2))
        ch.add('swR', 0.018 * e * wander(u, beats + 1, seed + 0.9))
        ch['bulB'] = np.array([a % 360.0, 0.62 + 0.18 * sin(tau * u + seed), 0.028 * e])
    c.layer(life)
    return c


def idle(mod):
    """He stands: three slow breaths; the lump slumps from hip to hip; a thing goes round under the robe from behind by his left, comes up
    under his breast, and thrusts the mask out from within, three times, higher each time; the flute is fingered through the silk."""
    F = 300
    c = new(mod, 'idle', F, loop=True)

    def life(f, ch):
        u = f / F
        air, slump = wander(u, 3, 0.4), wander(u, 1, 0.9)
        late = wander((u - 0.035) % 1.0, 1, 0.9)
        ch.add('breath', 0.5 + 0.55 * air)
        ch.add('hips_at', (0.024 * slump, -0.010 - 0.006 * air, 0.006 * wander(u, 2, 2.0)))
        ch.add('hips', (0.0, 1.5 * wander(u, 1, 2.6), -2.8 * slump))
        ch.add('spine', (0.6 * air, 0.0, 1.5 * late))
        ch.add('chest', (-1.3 * air, 1.8 * wander(u, 1, 2.1), 1.0 * late))
        up = bump(u, 0.54, 0.09)
        ch.add('neck', (0.8 * air - 2.0 * up, 2.6 * wander(u, 1, 1.3), 1.2 * late))
        ch.add('head', (-4.5 * up, 4.0 * wander((u - 0.03) % 1.0, 1, 1.3), 2.2 * wander(u, 2, 0.2)))
        s = ((u - 0.70) % 1.0) / 0.82
        if s < 1.0:
            ch['bulA'] = np.array([180.0 * (1.0 - s), 0.40 + 0.72 * smooth(0.70, 1.0, s) + 0.10 * sin(3 * pi * s),
                                   0.085 * smooth(0.0, 0.10, s) * smooth(1.0, 0.90, s)])
        ch['bulB'] = np.array([-75.0 + 50.0 * sin(tau * u + 0.6), 0.62 + 0.10 * sin(2 * tau * u), 0.022 + 0.020 * wander(u, 3, 1.1)])
        ch['stir'] = np.array([0.062 * bump(u, 0.605, 0.040), 0.055 * bump(u, 0.562, 0.040), 0.065 * bump(u, 0.518, 0.040)])
        ch.add('swF', 0.045 * bump(u, 0.46, 0.10))
        ch.add('swL', 0.022 * wander(u, 2, 0.3))
        ch.add('swR', 0.022 * wander(u, 2, 2.4))
        ch.add('swB', 0.018 * wander(u, 1, 1.5))
        ch.add('curlL', 7.0 * wander(u, 7, 1.0))
        ch.add('curlR', 8.0 * wander(u, 6, 2.7))
        ch.add('gripL', 0.007 * wander(u, 5, 0.5))
        ch.add('gripR', 0.008 * wander(u, 4, 1.9))
        ch.add('flute_at', (0.006 * slump, 0.010 * air, 0.016 * bump(u, 0.46, 0.10)))  # (borne out on the swelling)
        ch.add('flute_way', (0.0, 0.05 * wander(u, 2, 1.2), 0.03 * slump))
        ch['ripple'] = np.array([0.006 + 0.004 * wander(u, 2, 0.7), 360.0 * u])
        ch.add('swirl', 1.6 * late)
    c.layer(life)
    return done(mod, c)


def _tread(mod, c, frames, stride, duty, lift, ahead, start):
    """The two pads under the hem, each planted for `duty` of the cycle while the ground goes by, then carried forward."""
    marks = {}
    for s, phase in (('L', 0.0), ('R', 0.5)):
        first = start + phase * frames
        marks['foot' + s] = int(round(first)) % frames
        c.plant('foot' + s, int(np.ceil(first)) + 1, int(first + duty * frames) - 1)

    def go(f, ch):
        for s, phase in (('L', 0.0), ('R', 0.5)):
            v = ((f - start) / frames - phase) % 1.0
            if v < duty:
                z, up = stride * (duty / 2 - v), 0.0
            else:
                w = (v - duty) / (1.0 - duty)
                z, up = stride * duty * (smooth(0.0, 1.0, w) - 0.5), sin(pi * w)
            side = 1.0 if s == 'L' else -1.0
            ch[f'pad{s}_at'] = np.array([side * -0.03, lift * up, z + ahead])
            ch['pad' + s] = np.array([-14.0 * up, 0.0, 0.0])
    c.layer(go)
    c.mark(**marks)


def _gait(mod, name, frames, stride, duty, lift, ahead, start, k, lean, blown, low=0.0):
    """The lump rocked from hip to hip over the pad that bears it; what is above comes after. `k`: how much of all of it. `low`: how far he
    is let down all the while, that no fold of the hem is drawn out straight and springs as it gives."""
    c = new(mod, name, frames, loop=True, stride=stride)
    _tread(mod, c, frames, stride, duty, lift, ahead, start)
    mid = duty * 0.5  # the middle of a pad's planting: the lump is over it

    def sway(f, ch):
        u = (f - start) / frames
        over = cos(tau * (u - mid))  # 1 over his left pad, -1 over his right
        late, later, last = cos(tau * (u - mid - 0.06)), cos(tau * (u - mid - 0.12)), cos(tau * (u - mid - 0.17))
        fall = cos(2 * tau * (u - 0.04))  # lowest as each pad comes down
        push = sin(tau * (u - mid))
        ch.add('hips_at', (0.042 * k * over, -0.022 * k - 0.018 * k * fall - 0.5 * low, 0.012 * k * cos(2 * tau * (u - 0.2))))
        ch.add('sink', low)
        ch.add('hips', (0.3 * lean, -5.0 * k * push, -5.2 * k * over))
        ch.add('spine', (0.4 * lean + 1.2 * k * cos(2 * tau * (u - 0.10)), 2.0 * k * push, 2.6 * k * late))
        ch.add('chest', (0.3 * lean + 1.4 * k * cos(2 * tau * (u - 0.15)), 3.0 * k * sin(tau * (u - mid - 0.08)), 2.8 * k * later))
        ch.add('neck', (-0.25 * lean + 1.6 * k * cos(2 * tau * (u - 0.21)), 1.5 * k * push, 2.2 * k * last))
        ch.add('head', (-0.2 * lean + 1.8 * k * cos(2 * tau * (u - 0.27)), 1.5 * sin(tau * u + 1.0), 1.8 * k * last))
        ch.add('breath', 0.5 - 0.35 * fall)
        ch['ripple'] = np.array([0.026 * k, 720.0 * u + 40.0])
        ch['drag'] = np.array([-0.030 * k * late, -blown])
        ch.add('swirl', 5.0 * k * push)
        ch.add('swL', 0.055 * k * max(over, 0.0) ** 1.5)
        ch.add('swR', 0.055 * k * max(-over, 0.0) ** 1.5)
        ch.add('swB', 0.030 * k * max(cos(2 * tau * (u - 0.3)), 0.0))
        ch['bulA'] = np.array([360.0 * (u % 1.0), 0.72 + 0.12 * sin(tau * u), 0.022 * k])
        ch.add('flute_at', (0.010 * k * late, 0.012 * k * cos(2 * tau * (u - 0.18)), 0.0))
        ch.add('flute_way', (0.0, 0.07 * k * later, 0.03 * k * push))
        ch.add('armL_at', (0.0, 0.012 * k * cos(2 * tau * (u - 0.13)), -0.012 * k * push))
        ch.add('armR_at', (0.0, 0.012 * k * cos(2 * tau * (u - 0.19)), 0.012 * k * push))
        ch.add('curlL', 5.0 * sin(tau * u + 0.4))
        ch.add('curlR', 5.0 * sin(tau * u + 2.2))
        ch.add('capeB1', (1.6 * blown * 30.0 + 2.0 * k * cos(2 * tau * (u - 0.22)), 0.0, -1.5 * k * later))
        ch.add('capeSL', (0.0, 0.0, 2.2 * k * max(over, 0.0)))
        ch.add('capeSR', (0.0, 0.0, -2.2 * k * max(-over, 0.0)))
    c.layer(sway)
    return done(mod, c)


def walk(mod):
    """He pads: a pad down every half second, the hem bulging where it treads."""
    return _gait(mod, 'walk', 66, 1.25, 0.56, 0.05, -0.04, 4, 1.35, 5.0, 0.035)


def run(mod):
    """The most he does: the same tread twice as long and heavier, the lump leaning into it, his silk left behind him."""
    return _gait(mod, 'run', 50, 2.5, 0.30, 0.07, -0.02, 3, 1.35, 12.0, 0.08, low=0.06)


def turn(mod):
    """A slow shuffle round to his left: each pad lifted and set down round, the lump heaved over it, the hem following late and the mask
    looking where he goes; a cycle turns him half a radian (the game runs it backward for a turn to the right)."""
    F, angle, duty = 60, 0.5, 0.62
    c = new(mod, 'turn', F, loop=True, stride=angle)
    c.mark(footL=0, footR=F // 2)

    def round_(f, ch):
        u = f / F
        for s, phase in (('L', 0.0), ('R', 0.5)):
            v = (u - phase) % 1.0
            half = angle * duty / 2
            if v < duty:
                a, up = half - 2 * half * v / duty, 0.0
            else:
                w = (v - duty) / (1.0 - duty)
                a, up = -half + 2 * half * smooth(0.0, 1.0, w), sin(pi * w)
            p = np.asarray(mod.built.PADS[s], float)
            q = np.array([p[0] * cos(a) + p[2] * sin(a), 0.05 * up, -p[0] * sin(a) + p[2] * cos(a)])
            ch[f'pad{s}_at'] = q - p
            ch['pad' + s] = np.array([-10.0 * up, np.degrees(a), 0.0])
        over = cos(tau * (u - 0.31))
        late, later = cos(tau * (u - 0.38)), cos(tau * (u - 0.45))
        push = sin(tau * (u - 0.2))
        ch.add('hips_at', (0.034 * over, -0.018 - 0.014 * cos(2 * tau * u), 0.0))
        ch.add('hips', (1.0, 4.0 * push, -4.0 * over))
        ch.add('spine', (0.8, 2.0 + 1.5 * sin(tau * (u - 0.27)), 2.2 * late))
        ch.add('chest', (0.5, 4.0 + 2.0 * sin(tau * (u - 0.33)), 2.2 * later))
        ch.add('neck', (0.0, 4.0, 1.5 * later))
        ch.add('head', (1.0 + 1.2 * cos(2 * tau * (u - 0.2)), 7.0 + 2.0 * sin(tau * (u - 0.1)), 1.5 * later))
        ch.add('breath', 0.5 + 0.3 * cos(2 * tau * (u - 0.3)))
        ch.add('swirl', -7.0 + 5.0 * sin(tau * (u - 0.42)))
        ch['ripple'] = np.array([0.018, 720.0 * u])
        ch.add('swL', 0.045 * max(over, 0.0))
        ch.add('swR', 0.045 * max(-over, 0.0))
        ch['bulA'] = np.array([360.0 * u, 0.7, 0.020])
        ch.add('flute_at', (0.012 * late, 0.008 * cos(2 * tau * u), 0.0))
        ch.add('curlL', 5.0 * sin(tau * u))
        ch.add('curlR', 5.0 * sin(tau * u + 2.0))
    c.layer(round_)
    return done(mod, c)


def hurt(mod, name, side, tilt, back, out, seed):
    """Struck: the silk goes in at `side` (degrees round him), the lump is bowed off it, and three beats later something comes out of it on
    the other side (`out`: which swell), as if the blow had only moved it."""
    F = 28
    c = new(mod, name, F)
    away = np.asarray(tilt, float)
    c.key(3, 'out', chest=away * 0.5 + mod.CARRIED['chest'], hips_at=(np.asarray(back) * 0.4), breath=-0.8)
    c.key(8, 'smooth', chest=away + mod.CARRIED['chest'], hips_at=back, breath=-1.2, spine=away * 0.6, sink=0.05)
    c.key(9, 'smooth', neck=-away * 0.4 + mod.CARRIED['neck'])
    c.key(12, 'smooth', head=-away * 0.6 + mod.CARRIED['head'], hips=-away * 0.3)
    c.key(18, 'smooth', chest=-away * 0.25 + mod.CARRIED['chest'], hips_at=np.asarray(back) * -0.3, breath=1.3, spine=-away * 0.15, sink=0.0,
          neck=away * 0.2 + mod.CARRIED['neck'])
    c.key(21, 'smooth', head=away * 0.25 + mod.CARRIED['head'], hips=away * 0.1)
    c.key(5, 'out', flute_at=np.add(mod.CARRIED['flute_at'],
                                    (0.02 * np.sign(away[2] or 1.0), -0.05 + 0.005 * min(away[0], 0.0), 0.04 if away[0] > 0.0 else -0.01)),
          flute_way=np.add(mod.CARRIED['flute_way'], (0.0, -0.20, 0.0)))
    c.key(15, 'smooth', flute_at=np.add(mod.CARRIED['flute_at'], (0.0, 0.025, 0.01)), flute_way=np.add(mod.CARRIED['flute_way'], (0.0, 0.10, 0.0)))

    def silk(f, ch):
        struck = smooth(0, 3, f) * smooth(13, 5, f)
        ch['bulA'] = np.array([side, 1.02, -0.15 * struck])
        ch.add(out, 0.15 * bump(f, 12, 8))
        ch['bulB'] = np.array([side + 170.0, 0.72, 0.075 * bump(f, 14, 9)])
        ch['ripple'] = np.array([0.030 * ends(f, F, 8), 26.0 * f])
        ch.add('swirl', 5.0 * bump(f, 13, 11) * np.sign(away[2] or 1.0))
        ch['stir'] = np.array([0.0, 0.045 * bump(f, 16, 7), 0.0])
        ch.add('curlL', 10.0 * bump(f, 6, 6))
        ch.add('curlR', -9.0 * bump(f, 8, 7))
    c.layer(silk)
    return done(mod, c)


def clips(mod, sk):
    import high_priest_blows as blows
    import high_priest_fall as fall
    return [
        idle(mod), walk(mod), run(mod), turn(mod),
        hurt(mod, 'hurt_front', 0.0, (-15.0, 4.0, 0.0), (0.0, -0.025, -0.10), 'swB', 0.1),
        hurt(mod, 'hurt_back', 180.0, (15.0, -4.0, 0.0), (0.0, -0.025, 0.09), 'swF', 0.4),
        hurt(mod, 'hurt_left', 90.0, (1.5, -6.0, 14.0), (-0.09, -0.025, 0.0), 'swR', 0.7),
        hurt(mod, 'hurt_right', -90.0, (1.5, 6.0, -14.0), (0.09, -0.025, 0.0), 'swL', 0.9),
        *blows.clips(mod), *fall.clips(mod),
    ]
