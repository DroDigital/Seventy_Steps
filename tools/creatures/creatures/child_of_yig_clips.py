"""
A rattler's clips (docs/CREATURE_MODELS.md §8; the brood's sheet, docs/creature_models/child_of_yig.md, Phase 15b): one snake's own,
every member of the brood playing them at its own phase and pace (render/models/modelSwarm.ts). It is carried laid in its S with the
neck raised; at rest a slow ripple runs down it and the head turns, now and then the rattle buzzes; it goes by a wave run from the neck
back to the rattle; it turns head first. The brood's one bite, `brood_prick`: the lead head rises over the knot as the rattle buzzes,
the rattle stops, and the head darts low to its right. Its stagger and its death are its moves' own frames; at death the neck collapses
onto the ground and the body uncoils. No feet: nothing is planted, nothing laid on the ground.
"""

from __future__ import annotations

import json
import os
from math import sin, tau

import numpy as np

import biped_gait as gaitkit
from keykit import Clip

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['child_of_yig']
# from the neck back to the rattle, each by the channel that turns it, in degrees. (`hips_rot`, not `hips`, which is where the hips are, in
# metres: the slither written there swam the brood four to sixteen metres up and down, 2026-12-24, tests/modelRootHeights.test.ts)
WAVE = ('rise', 'chest', 'spine', 'hips_rot', 'tail1', 'tail2', 'tail3')
KEYED = ('spine', 'chest', 'rise', 'neck', 'head', 'jaw', 'tail1', 'tail2', 'tail3')


def zero(**over):
    """Every channel its keyed clips hold, at the carried pose, with `over` laid on it."""
    out = {n: (0.0, 0.0, 0.0) for n in KEYED}
    out['hips'] = (0.0, 0.0, 0.0)
    out['hips_rot'] = (0.0, 0.0, 0.0)
    out.update(over)
    return out


def wave(ch, u, amount, lag=0.9, start=0):
    """A wave run back down the body from the neck to the rattle: each bone turned a little after the one before it."""
    for i, name in enumerate(WAVE[start:]):
        share = 0.5 if name == 'rise' else 1.0
        ch.add(name, (0.0, share * amount * sin(tau * u - lag * i), 0.0))


def buzz(ch, f, amount):
    """The rattle shaken: the tail's tip raised and quivering fast. (The tail lies behind: it is a pitch over nought that lifts it.)"""
    ch.add('tail2', (8.0 * min(1.0, amount), 0.0, 0.0))
    ch.add('tail3', (14.0 * min(1.0, amount), amount * 12.0 * sin(tau * f / 2.5), 0.0))


def idle(sk, mod):
    n = 240
    c = Clip('idle', n, loop=True, base=mod.base(sk))

    def life(f, ch):
        u = f / n
        wave(ch, u * 2, 4.0, start=1)  # a slow ripple down the body
        ch.add('neck', (2.0 * sin(tau * u * 3), 0.0, 0.0))
        ch.add('head', (-2.0 * sin(tau * u * 3), 14.0 * sin(tau * u * 2 + 0.4), 0.0))  # the head turns, tasting the air
        ch.add('rise', (-3.0 * max(0.0, sin(tau * u * 2)), 0.0, 0.0))
        shake = max(0.0, sin(tau * (u - 0.55) * 4)) if 0.55 <= u < 0.8 else 0.0  # now and then the rattle buzzes
        buzz(ch, f, shake)
    c.layer(life)
    return c


def _slide(name, frames, stride, amount, low):
    def make(sk, mod):
        c = Clip(name, frames, loop=True, stride=stride, base=mod.base(sk))

        def layer(f, ch):
            u = f / frames
            wave(ch, u, amount)
            ch.add('rise', (low, 0.0, 0.0))  # the neck carried lower as it hurries
            ch.add('neck', (low * 0.5, -amount * 0.3 * sin(tau * u - 0.5), 0.0))
            ch.add('head', (-low * 1.2, -amount * 0.3 * sin(tau * u - 0.9), 0.0))  # the head held level over the wave
        c.layer(layer)
        return c
    return make


walk = _slide('walk', 40, 0.5, 12.0, 4.0)
run = _slide('run', 28, 0.9, 16.0, 14.0)


def turn(sk, mod):
    frames = 32
    c = Clip('turn', frames, loop=True, stride=0.9, base=mod.base(sk))

    def layer(f, ch):
        u = f / frames
        ch.add('rise', (0.0, 6.0, 0.0))
        ch.add('neck', (0.0, 8.0, 0.0))
        ch.add('head', (0.0, 10.0, 0.0))  # the head round first
        wave(ch, u, 10.0, start=1)
    c.layer(layer)
    return c


hurt_front = gaitkit.flinch('hurt_front', 18, 3, hips=(0.0, 0.0, -0.012), rise=(-14, 0, 0), neck=(-10, 0, 0), head=(-12, 0, 0), jaw=(24, 0, 0), tail2=(10, 0, 0))
hurt_back = gaitkit.flinch('hurt_back', 18, 3, hips=(0.0, 0.0, 0.008), rise=(8, 0, 0), head=(8, 0, 0), jaw=(12, 0, 0), tail1=(0, 18, 0), tail2=(12, 10, 0))
hurt_left = gaitkit.flinch('hurt_left', 18, 3, hips=(-0.006, 0.0, 0.0), chest=(0, -8, 0), rise=(0, -12, 0), neck=(0, -10, 0), head=(-6, -14, 0), jaw=(18, 0, 0), tail1=(0, 14, 0))
hurt_right = gaitkit.flinch('hurt_right', 18, 3, hips=(0.006, 0.0, 0.0), chest=(0, 8, 0), rise=(0, 12, 0), neck=(0, 10, 0), head=(-6, 14, 0), jaw=(18, 0, 0), tail1=(0, -14, 0))


def stagger(sk, mod):
    """Thrown: it recoils, the neck snatched back high and the jaw wide, the rattle buzzing; and lowers again."""
    f = GAME['moves']['stagger']['frames']
    c = Clip('stagger', f, base=mod.base(sk))
    c.key(0, **zero())
    back = zero(hips=(0.0, 0.0, -0.025), hips_rot=(0, 8, 0), chest=(0, -6, 0), rise=(-22, 0, 0), neck=(-14, 10, 0), head=(-18, 12, 0), jaw=(36, 0, 0),
                tail1=(0, 10, 0), tail2=(8, 0, 0), tail3=(14, 0, 0))
    c.key(5, ease='out', **back)
    c.key(14, ease='smooth', **{**back, 'head': (-12, 18, 0), 'jaw': (24, 0, 0)})
    c.key(24, ease='in', **zero(rise=(4, 0, 0), head=(-4, 0, 0), jaw=(6, 0, 0)))
    c.key(f, ease='smooth', **zero())

    def rattle(fr, ch):
        buzz(ch, fr, min(1.0, fr / 4.0) * max(0.0, 1.0 - fr / 22.0))
    c.layer(rattle)
    c.mark(cry=1)  # the rattle's buzz as it recoils
    return c


def death(sk, mod):
    """It rears, mouth wide; the neck falls its length along the ground and the body uncoils and rolls a little onto its side where it
    lies (`side`: each length of it about itself, so none of it goes under), the tail twitching twice."""
    f = GAME['moves']['death']['frames']
    c = Clip('death', f, base=mod.base(sk))
    c.key(0, **zero(side=(0.0,)))
    c.key(8, ease='out', **zero(side=(0.0,), rise=(-20, 0, 0), neck=(-12, 0, 0), head=(-20, 0, 0), jaw=(40, 0, 0), tail2=(10, 0, 0)))
    down = zero(side=(34.0,), spine=(0, -14, 0), chest=(0, -18, 0), rise=(56, 10, -11), neck=(40, 0, 0), head=(-94, 0, -10), jaw=(22, 0, 0),
                tail1=(0, 14, 0), tail2=(0, 12, 0), tail3=(0, 8, 0))
    c.key(26, ease='in', **down)
    c.key(31, ease='out', **{**down, 'side': (28.0,), 'chest': (0, -15, 0), 'rise': (48, 12, -6), 'neck': (35, 3, 0), 'head': (-84, 5, -4), 'jaw': (30, 0, 0)})  # it gives once as it lands
    c.key(38, ease='smooth', **{**down, 'tail2': (10, 20, 0), 'tail3': (10, 16, 0)})  # and lies; a twitch
    c.key(46, ease='smooth', **down)
    c.key(54, ease='out', **{**down, 'tail2': (6, 18, 0)})  # and another, weaker
    still = {**down, 'jaw': (14, 0, 0)}
    c.key(64, ease='smooth', **still)
    c.key(f, ease='hold', **still)
    c.mark(cry=2)  # the hiss as it rears, mouth wide
    return c


def brood_prick(sk, mod):
    """The lead head rises over the knot while the rattle buzzes; the rattle stops, and the head darts low to its right and bites; it draws back."""
    mv = GAME['moves']['brood_prick']
    f = mv['frames']
    w0, w1 = mv['hit']['window']
    c = Clip('brood_prick', f, base=mod.base(sk))
    c.key(0, **zero())
    rise = zero(hips=(0.0, 0.0, -0.02), rise=(-26, 0, 0), neck=(-16, 0, 0), head=(20, 0, 0), jaw=(6, 0, 0), tail2=(8, 0, 0), tail3=(14, 0, 0))
    c.key(12, ease='smooth', **rise)
    c.key(w0 - 2, ease='smooth', **{**rise, 'rise': (-30, 0, 0), 'neck': (-20, 0, 0), 'jaw': (14, 0, 0)})  # the rattle stops: drawn back to strike
    dart = zero(hips=(0.0, 0.0, 0.09), rise=(40, -10, 0), neck=(30, -14, 0), head=(-6, -12, 0), jaw=(42, 0, 0))
    c.key(w0, ease='in', **dart)
    c.key(w0 + 3, ease='snap', **{**dart, 'jaw': (4, 0, 0), 'rise': (42, -16, 0), 'neck': (30, -20, 0)})  # the bite, closing as it sweeps
    c.key(w1, ease='smooth', **{**dart, 'jaw': (8, 0, 0), 'rise': (40, -20, 0), 'neck': (28, -24, 0)})
    c.key(w1 + 8, ease='smooth', **zero(hips=(0.0, 0.0, 0.03), rise=(8, -8, 0), neck=(4, -6, 0), jaw=(10, 0, 0)))
    c.key(f, ease='smooth', **zero())

    def rattle(fr, ch):
        if fr < w0 - 4:
            buzz(ch, fr, min(1.0, fr / 6.0))
    c.layer(rattle)
    c.mark(hit0=w0, hit1=w1, cry=2)  # (cry: the rattle starts, the tell)
    return c


def clips(sk, mod):
    return [make(sk, mod) for make in (idle, walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right, stagger, death, brood_prick)]
