"""
Mother Hydra's clips (docs/creature_models/mother_hydra.md), keyed at a man's measure (mother_hydra.py `Unit`, `USK`). The tale gives her
kind's motion in two sentences: "They hopped irregularly, sometimes on two legs and sometimes on four"; "the ground almost shaking with
their alien-rhythmed footfalls"; and their gills are "palpitating", their eyes "never closed", their voices "croaking, baying". So she is
carried crouched and breathing through the frills at her neck; she goes by hops, both feet leaving the ground all but together and not
quite in time, the long paws put down toward the ground as she lands; and she comes down onto all four where the fight opens her head.
Her blows are mother_hydra_blows.py, her stagger and her fall mother_hydra_fall.py. What is not in the tale (how a body of her size
breathes, turns, flinches, rises) is invented to fit it, and listed in the sheet.
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

import numpy as np

import biped
import biped_gait as gaitkit
from keykit import Clip
from motion import wander

from mother_hydra_poses import FLARE, four, gills, rest, way

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['mother_hydra']
FEET = ('heelL', 'ballL', 'heelR', 'ballR')


def swung(s, forward, out=0.0):
    import mother_hydra as made
    return biped.swung(made.Unit, s, forward, out)


def palpitate(n, beats, depth=7.0, least=3.0, pouch=5.0):
    """A loop's layer: the gills' frills opening and closing ("palpitating gills"), the two a little out of time, and the throat with them."""
    def layer(f, ch):
        u = (f % n) / n
        for s, seed in (('L', 1.3), ('R', 2.9)):
            a = least + depth * max(0.0, wander(u, beats, seed=seed)) ** 0.8
            ch.add('gill' + s, (0.0, FLARE[s] * a, 0.0))
        ch.add('throat', (pouch * (0.5 + 0.5 * wander(u, beats, seed=0.6)), 0.0, 0.0))
    return layer


def idle(sk, mod):
    n = 300
    c = Clip('idle', n, loop=True, base=mod.base(sk))

    def breath(f, ch):  # three slow breaths, the heavy trunk rising on each and the paws with it
        draw = max(0.0, wander(f / n, 3, seed=2.2)) ** 1.4
        ch.add('hips', (0.0, 0.012 * draw, 0.0))
        ch.add('spine', (-1.2 * draw, 0.0, 0.0))
        ch.add('chest', (-2.4 * draw, 0.0, 0.0))
        ch.add('head', (2.0 * draw, 0.0, 0.0))
        ch.add('jaw', (3.0 * draw, 0.0, 0.0))
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0), chest=(0, 0, 0))
    c.key(80, ease='smooth', head=(-2, 9, 2), neck=(0, 5, 0), chest=(0, 2, 0))  # the unlidded eyes carried slowly from side to side
    c.key(140, ease='smooth', head=(-2, 8, 2), neck=(0, 5, 0), chest=(0, 2, 0))
    c.key(210, ease='smooth', head=(1, -8, -2), neck=(0, -4, 0), chest=(0, -2, 0))
    c.key(262, ease='smooth', head=(1, -7, -2), neck=(0, -4, 0), chest=(0, -2, 0))
    c.key(n, ease='smooth', head=(0, 0, 0), neck=(0, 0, 0), chest=(0, 0, 0))
    c.layer(breath).layer(palpitate(n, 9))
    for a in FEET:
        c.plant(a, 0, n)
    return c


def _hop_carriage(u, ch, swing):
    """A hop: down into the haunches while the feet are on the ground, up and forward off them, the paws swung ahead in the air and put
    down toward the ground as she lands."""
    s = (u - 0.03) % 1.0
    a = tau * s
    ch.add('hips', (0.0, -0.05 - 0.12 * sin(a), 0.03 * cos(a)))
    ch.add('hips_rot', (7.0 + 9.0 * sin(a + 0.7), 0.0, 1.5 * sin(tau * u)))
    ch.add('spine', (3.0 + 4.0 * sin(a + 0.4), 0.0, 0.0))
    ch.add('chest', (3.0 + 5.0 * sin(a + 0.2), 0.0, 0.0))
    ch.add('neck', (-4.0 - 5.0 * sin(a + 0.2), 0.0, 0.0))
    ch.add('head', (-5.0 - 7.0 * sin(a), 0.0, 0.0))
    ch.add('jaw', (4.0 * max(0.0, sin(a - 0.4)), 0.0, 0.0))
    for side in 'LR':
        if swing[side] >= 0.0:  # in the air the legs trail and are gathered again
            ch.add('foot' + side, (0.0, 0.12 * sin(pi * swing[side]), 0.0))
        ch.add('hang' + side, swung(side, 4.0 - 26.0 * sin(a + 0.5), 10.0 + 6.0 * max(0.0, -sin(a))) + [0.0, 0.03 * max(0.0, sin(a - 0.2)), 0.0])
        ch.add('gill' + side, (0.0, FLARE[side] * (5.0 + 8.0 * max(0.0, -sin(a))), 0.0))


_walk = gaitkit.gait('walk', 120, 0.9, {'L': gaitkit.Foot(0.0, 0.5, lift=0.14, strike=4, push=30, flat=0.1, rise=0.6, yaw=-8),
                                        'R': gaitkit.Foot(0.07, 0.5, lift=0.16, strike=4, push=30, flat=0.1, rise=0.6, yaw=-8)}, _hop_carriage)


_run = gaitkit.gait('run', 90, 1.2, {'L': gaitkit.Foot(0.0, 0.5, lift=0.17, strike=4, push=22, flat=0.1, rise=0.6, yaw=-8),
                                     'R': gaitkit.Foot(0.07, 0.5, lift=0.19, strike=4, push=22, flat=0.1, rise=0.6, yaw=-8)}, _hop_carriage)


def _sized(gait):
    def made(sk, mod):
        c = gait(sk, mod)
        c.stride *= mod.K  # (the ground she covers, at her size: what the game steps the clip by)
        return c
    return made


walk, run = _sized(_walk), _sized(_run)  # (the run is the hop too, longer and quicker: the tale gives her kind no other gait)


def _turn_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.012 * sin(a), -0.03 + 0.012 * cos(2 * a), 0.0))
    ch.add('chest', (0.0, 4.0, 0.0))
    ch.add('neck', (0.0, 5.0, 0.0))
    ch.add('head', (0.0, 8.0, 0.0))
    ch.add('hangL', swung('L', -5.0 * cos(a), 8.0))
    ch.add('hangR', swung('R', 5.0 * cos(a), 8.0))
    for side in 'LR':
        ch.add('gill' + side, (0.0, FLARE[side] * 5.0, 0.0))


turn = gaitkit.turn('turn', 80, 0.7, {'L': 0.0, 'R': 0.5}, _turn_carriage, lift=0.06)

hurt_front = gaitkit.flinch('hurt_front', 26, 5, hips=(0.0, 0.004, -0.03), spine=(-4, 0, 0), chest=(-7, 0, 2), neck=(-4, 0, 0), head=(-9, 3, -3), jaw=(8, 0, 0),
                            gillL=(0, -14, 0), gillR=(0, 14, 0), hangL=(0.02, 0.04, -0.03), hangR=(-0.02, 0.04, -0.04))
hurt_back = gaitkit.flinch('hurt_back', 28, 6, hips=(0.0, -0.008, 0.035), spine=(4, 0, 0), chest=(7, 0, -2), neck=(4, 0, 0), head=(8, -3, 2),
                           gillL=(0, -12, 0), gillR=(0, 12, 0), hangL=(0.0, 0.02, 0.05), hangR=(0.0, 0.02, 0.05))
hurt_left = gaitkit.flinch('hurt_left', 26, 5, hips=(-0.025, -0.006, 0.0), hips_rot=(0, -3, 3), chest=(2, -6, 6), neck=(0, -4, 4), head=(2, -8, 6),
                           gillL=(0, -16, 0), hangL=(0.04, 0.03, 0.0), hangR=(-0.01, 0.01, 0.0))
hurt_right = gaitkit.flinch('hurt_right', 26, 5, hips=(0.025, -0.006, 0.0), hips_rot=(0, 3, -3), chest=(2, 6, -6), neck=(0, 4, -4), head=(2, 8, -6),
                            gillR=(0, 16, 0), hangL=(0.01, 0.01, 0.0), hangR=(-0.04, 0.03, 0.0))


def stoop(sk, mod):
    """Down on all four, the head low before her: what the game lays over her while her head is open (render/models/modelPlayer.ts
    `stoop`; systems/hurt.ts `stooped`). A loop: she heaves there, the gills working hard."""
    n = 96
    b = mod.base(sk, hang=False)
    c = Clip('stoop', n, loop=True, base=b)
    c.key(0, **four(b))

    def heave(f, ch):
        a = sin(tau * f / n * 2)
        ch.add('hips', (0.0, 0.012 * a, 0.0))
        ch.add('chest', (-1.5 * a, 0.0, 0.0))
        ch.add('head', (2.0 * a, 2.0 * sin(tau * f / n), 0.0))
        ch.add('jaw', (5.0 + 4.0 * a, 0.0, 0.0))
    c.layer(heave).layer(palpitate(n, 6, depth=12.0, least=6.0, pouch=8.0))
    return c


def speak(sk, mod):
    """Her voice, laid over whatever plays by its loudness: the wide jaw worked, the throat's pouch filling, the gills standing out."""
    n = 48
    b = mod.base(sk, hang=False)
    c = Clip('speak', n, loop=True, base=b)
    shut = dict(jaw=(0, 0, 0), head=(0, 0, 0), neck=(0, 0, 0), gillL=(0, 0, 0), gillR=(0, 0, 0), throat=(0, 0, 0))
    c.key(0, **shut)
    for at, wide, lift in ((7, 20, -3), (14, 8, -1), (22, 26, -4), (30, 12, -2), (38, 22, -3)):
        c.key(at, ease='smooth', jaw=(wide, 0, 0), head=(lift, 0, 0), neck=(lift * 0.5, 0, 0), gillL=(0, -wide * 0.6, 0), gillR=(0, wide * 0.6, 0), throat=(wide * 0.5, 0, 0))
    c.key(n, ease='smooth', **shut)
    return c


def phase(sk, mod):
    """Her phase's change, laid over whatever plays (decided 2026-12-06): she drops to all four and gives her kind's voice ("croaking,
    baying"), the jaw wide and the gills working; then she rises again."""
    b = mod.base(sk, hang=False)
    c = Clip('phase', 110, base=b)
    r = rest(b)
    down = four(b, head=6.0)
    c.key(0, **r)
    c.key(9, ease='smooth', **dict(r, hips=(0.0, 0.03, -0.03), chest=(-5, 0, 0), head=(-6, 0, 0), jaw=(6, 0, 0), handL=r['handL'] + [0.0, 0.04, -0.05], handR=r['handR'] + [0.0, 0.04, -0.05]))  # drawn up a moment
    c.key(18, ease='smooth', **way(r, down, 0.45))
    c.key(28, ease='smooth', **down)
    cry = gills(dict(four(b, head=22.0), jaw=(34, 0, 0)), 22.0, 16.0)
    c.key(36, ease='smooth', **cry)
    for i, at in enumerate((44, 52, 60, 68)):  # the voice: the jaw and the frills shaken by it
        c.key(at, ease='smooth', **gills(dict(four(b, head=20.0 + 3.0 * (-1) ** i), jaw=(30 + 4 * (-1) ** i, 0, 0)), 18.0 + 5.0 * (-1) ** i, 12.0 + 4.0 * (-1) ** i))
    c.key(80, ease='smooth', **gills(dict(down, jaw=(8, 0, 0)), 8.0, 4.0))
    c.key(94, ease='smooth', **way(down, r, 0.55))
    c.key(110, ease='smooth', **r)
    c.mark(cry=36)
    return c


def arrive(sk, mod):
    """Her arrival, laid over her idle as the fight's opening shows her (data/cutscenesBoss.ts): from all four, low in the water, she
    draws herself up onto two legs, the gills opening, and settles."""
    b = mod.base(sk, hang=False)
    c = Clip('arrive', 150, base=b)
    r = rest(b)
    low = gills(four(b, low=0.04), 4.0, 2.0)
    c.key(0, **r)
    c.key(5, ease='linear', **way(r, low, 0.5))
    c.key(10, ease='linear', **low)  # (down at once, as the scene opens on her)
    c.key(40, ease='smooth', **gills(four(b, head=10.0), 10.0, 6.0))  # the head comes up first
    c.key(62, ease='smooth', **gills(way(four(b, head=10.0), r, 0.5), 14.0, 8.0))
    c.key(90, ease='smooth', **gills(dict(r, hips=(0.0, 0.03, 0.0), spine=(-3, 0, 0), chest=(-6, 0, 0), neck=(-4, 0, 0), head=(-8, 0, 0), jaw=(14, 0, 0), handL=r['handL'] + [0.0, 0.04, -0.04], handR=r['handR'] + [0.0, 0.04, -0.04]), 18.0, 10.0))
    c.key(150, ease='smooth', **r)
    return c


def clips(sk, mod):
    import mother_hydra_blows as blows
    import mother_hydra_fall as fall
    carried = [idle(sk, mod), walk(sk, mod), run(sk, mod)] + [make(sk, mod) for make in (turn, hurt_front, hurt_back, hurt_left, hurt_right)]
    return carried + [make(sk, mod) for make in (*fall.made(), *blows.made())] + [stoop(sk, mod), speak(sk, mod), phase(sk, mod), arrive(sk, mod)]
