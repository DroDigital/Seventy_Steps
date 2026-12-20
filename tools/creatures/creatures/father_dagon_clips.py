"""
Father Dagon's carried clips (docs/CREATURE_MODELS.md §8), made for the game's frame data (tools/creatures/export_data.mjs ->
build/game.json). The tale gives him one sentence of motion ("Dagon"): he "slid into view above the dark waters" with "only a slight
churning", "darted like a stupendous monster of nightmares to the monolith, about which it flung its gigantic scaly arms, the while it
bowed its hideous head and gave vent to certain measured sounds". The rest is what a web-handed body of 11 m does standing in 0.7 m of
water (the author's rule of 2026-12-07; listed in the sheet): he breathes slowly and shifts his weight from foot to foot, the long arms
hanging wide, the webbed fingers opening and closing; he wades, each foot lifted clear of the flood and set down broad, the trunk
rolling over it; struck, he gives little. His stoop is the tale's bow: down onto his hands, the head hung before him (systems/hurt.ts
says when; render/models/modelPlayer.ts lays the loop over whatever plays). His blows of the arms are in _blows.py, those of his whole
body in _body.py, his stagger and fall in _fall.py. His tail, sail, gills and throat move in
every clip (father_dagon_life.py). Lengths are his (`U`: a man's metre grown to his).
"""

from __future__ import annotations

import json
import os
from math import cos, sin, tau

import numpy as np

import biped
import biped_gait as gaitkit
from biped_blow import held, place
from keykit import Clip
from motion import wander

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['father_dagon']
U = 5.9  # (father_dagon.S)
FEET = ('heelL', 'ballL', 'heelR', 'ballR')


def swung(s, forward, out=0.0):
    import father_dagon as made
    return biped.swung(made, s, forward, out)


def legs(b):
    return dict(footL=np.asarray(b['footL']), footR=np.asarray(b['footR']), footL_rot=b['footL_rot'], footR_rot=b['footR_rot'], kneeL=b['kneeL'], kneeR=b['kneeR'],
                toeL=(0,), toeR=(0,))


def bowed(sk, mod, b, low=0.0):
    """The bow ("it bowed its hideous head"), as his stoop has it: squatted down as a frog sits, the knees thrown wide, both hands set in
    the flood between them and before him, the head hung low between the arms, within a blade's reach (the head zone stooped:
    data/assemblyShape.ts, 4.5 m and under, a little before him). `low`: the trunk and head lower still by that share."""
    k = dict(held(b), hips=(0.0, -0.2 * U, -0.08 * U), hips_rot=(50 + 4 * low, 0, 0), spine=(12, 0, 0), chest=(12 + 6 * low, 0, 0), neck=(14, 0, 0),
             head=(10, 0, 0), jaw=(8, 0, 0), wristL=(-60, 0, 0), wristR=(-60, 0, 0), curlL=(8,), curlR=(8,), thumbL=(4,), thumbR=(4,),
             elbowL=(0.9, 0.3, -0.3), elbowR=(-0.9, 0.3, -0.3), kneeL=(3.0, 0, 1), kneeR=(-3.0, 0, 1))
    k = place(mod, sk, k, 'L', 'palmL', [0.5 * U, 0.03 * U, 0.5 * U])  # (wide apart: his clawed hands are each as long as a man is tall)
    return place(mod, sk, k, 'R', 'palmR', [-0.5 * U, 0.03 * U, 0.5 * U])


def forth(sk, mod, b):
    """Between his carriage and the bow: half down, the hands brought forward of the knees (they hang wide of them, and are set down
    between them: so they pass before them)."""
    k = dict(held(b), hips=(0.0, -0.09 * U, -0.03 * U), hips_rot=(24, 0, 0), spine=(6, 0, 0), chest=(6, 0, 0), neck=(7, 0, 0), head=(4, 0, 0), jaw=(8, 0, 0),
             wristL=(-30, 0, 0), wristR=(-30, 0, 0), curlL=(8,), curlR=(8,), elbowL=(0.9, 0.3, -0.3), elbowR=(-0.9, 0.3, -0.3), kneeL=(1.4, 0, 1), kneeR=(-1.4, 0, 1))
    k = place(mod, sk, k, 'L', 'palmL', [0.55 * U, 0.45 * U, 0.7 * U])
    return place(mod, sk, k, 'R', 'palmR', [-0.55 * U, 0.45 * U, 0.7 * U])


def idle(sk, mod):
    c = Clip('idle', 480, loop=True, base=mod.base(sk))

    def life(f, ch):  # three slow breaths, none as long as the last; the weight shifted from one foot to the other and back; the webs working
        u = f / 480.0
        draw = max(0.0, wander(u, 3, seed=2.7)) ** 1.4
        ch.add('chest', (-2.5 * draw, 0.0, 0.0))
        ch.add('spine', (-1.0 * draw, 0.0, 0.0))
        ch.add('clavL', (0.0, 0.0, 2.0 * draw))
        ch.add('clavR', (0.0, 0.0, -2.0 * draw))
        ch.add('jaw', (5.0 * draw, 0.0, 0.0))  # the slack lip falling on the draw
        sway = sin(tau * u)
        ch.add('hips', (0.02 * U * sway, -0.006 * U * abs(sway), 0.0))
        ch.add('hips_rot', (0.0, 0.0, 1.5 * sway))
        ch.add('spine', (0.0, 0.0, -1.5 * sway))
        ch.add('hangL', (0.0, 0.006 * U * draw, 0.012 * U * sin(tau * u + 0.6)))
        ch.add('hangR', (0.0, 0.006 * U * draw, -0.012 * U * sin(tau * u + 0.6)))
        ch.add('curlL', (10.0 * sin(tau * 2 * u),))
        ch.add('curlR', (10.0 * sin(tau * 2 * u + 1.9),))
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0))
    c.key(120, ease='smooth', head=(3, 12, 2), neck=(0, 6, 0))  # he regards what is before him, slowly, one side and then the other
    c.key(200, ease='smooth', head=(3, 11, 2), neck=(0, 6, 0))
    c.key(320, ease='smooth', head=(-2, -9, -2), neck=(0, -4, 0))
    c.key(400, ease='smooth', head=(-2, -10, -2), neck=(0, -5, 0))
    c.key(480, ease='smooth', head=(0, 0, 0), neck=(0, 0, 0))
    c.layer(life)
    for a in FEET:
        c.plant(a, 0, 480)
    return c


def _wade_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.045 * U * sin(a - 0.5), (-0.03 + 0.02 * cos(2 * (a - 0.3 * tau))) * U, 0.0))  # the trunk rolled over each foot as it comes down
    ch.add('hips_rot', (0.0, -7.0 * cos(a), 5.0 * sin(a - 0.5)))
    ch.add('spine', (0.0, 3.0 * cos(a), -3.0 * sin(a - 0.5)))
    ch.add('chest', (2.0 * cos(2 * a), 5.0 * cos(a), -3.0 * sin(a - 0.5)))
    ch.add('head', (2.0 * cos(2 * a), -4.0 * cos(a), 3.0 * sin(a - 0.5)))
    ch.add('hangL', swung('L', -13.0 * cos(a - 0.4), 5.0))  # the long arms swung wide of the knees, late
    ch.add('hangR', swung('R', 13.0 * cos(a - 0.4), 5.0))


WADE = {'L': gaitkit.Foot(0.0, 0.66, lift=0.13 * U, strike=6, push=22, flat=0.14, rise=0.66, yaw=-14),
        'R': gaitkit.Foot(0.5, 0.66, lift=0.13 * U, strike=6, push=22, flat=0.14, rise=0.66, yaw=-14)}  # each foot lifted clear of the flood
walk = gaitkit.gait('walk', 110, 0.72 * U, WADE, _wade_carriage)


def _run_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.04 * U * sin(a - 0.4), (-0.06 + 0.03 * cos(2 * (a - 0.27 * tau))) * U, 0.03 * U))
    ch.add('hips_rot', (8.0, -8.0 * cos(a), 5.0 * sin(a - 0.4)))
    ch.add('spine', (4.0, 3.0 * cos(a), -3.0 * sin(a - 0.4)))
    ch.add('chest', (6.0 + 2.0 * cos(2 * a), 6.0 * cos(a), -4.0 * sin(a - 0.4)))
    ch.add('head', (-8.0, -4.0 * cos(a), 3.0 * sin(a - 1.0)))
    ch.add('hangL', swung('L', 6.0 - 20.0 * cos(a - 0.3), 8.0) + [0.0, 0.03 * U, 0.0])
    ch.add('hangR', swung('R', 6.0 + 20.0 * cos(a - 0.3), 8.0) + [0.0, 0.03 * U, 0.0])


run = gaitkit.gait('run', 84, 1.05 * U, {'L': gaitkit.Foot(0.0, 0.54, lift=0.15 * U, strike=6, push=26, flat=0.12, rise=0.6, yaw=-12),
                                        'R': gaitkit.Foot(0.5, 0.54, lift=0.15 * U, strike=6, push=26, flat=0.12, rise=0.6, yaw=-12)}, _run_carriage)


def _turn_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.02 * U * sin(a), (-0.01 + 0.008 * cos(2 * a)) * U, 0.0))
    ch.add('chest', (0.0, 4.0, 0.0))
    ch.add('neck', (0.0, 5.0, 0.0))
    ch.add('head', (0.0, 8.0, 0.0))  # the head leads the turn
    ch.add('hangL', swung('L', -5.0 * cos(a), 4.0))
    ch.add('hangR', swung('R', 5.0 * cos(a), 4.0))


turn = gaitkit.turn('turn', 100, 0.6, {'L': 0.0, 'R': 0.5}, _turn_carriage, lift=0.07 * U)

# struck, he gives little: so great a body is moved a hand's breadth of his own
hurt_front = gaitkit.flinch('hurt_front', 30, 6, hips=(0.0, 0.0, -0.02 * U), spine=(-3, 0, 0), chest=(-6, 0, 2), neck=(-4, 0, 0), head=(-9, 3, -3), jaw=(8, 0, 0),
                            hangL=(0.01 * U, 0.03 * U, -0.02 * U), hangR=(-0.01 * U, 0.03 * U, -0.03 * U))
hurt_back = gaitkit.flinch('hurt_back', 30, 6, hips=(0.0, -0.006 * U, 0.025 * U), spine=(4, 0, 0), chest=(6, 0, -2), neck=(3, 0, 0), head=(8, -2, 2),
                           hangL=(0.0, 0.015 * U, 0.04 * U), hangR=(0.0, 0.015 * U, 0.04 * U))
hurt_left = gaitkit.flinch('hurt_left', 30, 6, hips=(-0.015 * U, -0.005 * U, 0.0), hips_rot=(0, -3, 3), chest=(1, -6, 5), neck=(0, -3, 3), head=(2, -8, 6),
                           hangL=(0.03 * U, 0.025 * U, 0.0), hangR=(-0.005 * U, 0.01 * U, 0.0))
hurt_right = gaitkit.flinch('hurt_right', 30, 6, hips=(0.015 * U, -0.006 * U, 0.0), hips_rot=(0, 3, -3), chest=(2, 6, -6), neck=(0, 3, -3), head=(-1, 9, -7),
                            hangL=(0.005 * U, 0.01 * U, 0.0), hangR=(-0.03 * U, 0.03 * U, 0.01 * U))


def stoop(sk, mod):
    """The stoop's loop (render/models/modelPlayer.ts `stoop`): the bow held, the breath in it, the head swaying a little where it hangs."""
    b = mod.base(sk, hang=False)
    c = Clip('stoop', 120, loop=True, base=b)
    down = bowed(sk, mod, b)
    c.key(0, **{**legs(b), **down})
    c.key(120, **{**legs(b), **down})

    def breath(f, ch):
        a = tau * f / 120.0
        ch.add('chest', (-1.5 * (0.5 - 0.5 * cos(a)), 0.0, 0.0))
        ch.add('head', (1.5 * sin(a), 2.0 * sin(a), 0.0))
        ch.add('jaw', (4.0 * (0.5 - 0.5 * cos(a)), 0.0, 0.0))
    c.layer(breath)
    for a in FEET:
        c.plant(a, 0, 120)
    return c


def speak(sk, mod):
    """His words' loop, laid by his voice's loudness (modelPlayer.ts `voice`): the wide lips parting and the heavy jaw working, the throat
    under it swelling, slow as his recorded voice is."""
    c = Clip('speak', 72, loop=True, base=mod.base(sk))
    for f, gape, throat, turn in ((0, 0, 0, 0), (10, 22, 3, 5), (22, 8, 1, 2), (34, 26, 4, -6), (48, 10, 1, -3), (60, 20, 3, 4), (72, 0, 0, 0)):
        c.key(f, ease='smooth', jaw=(gape, 0, 0), neck=(-throat, 0.5 * turn, 0), head=(-0.4 * gape, turn, 0))  # (the great head swung slowly as he speaks)
    return c


def clips(sk, mod):
    """His clips: what both his phases play, made for each (`<clip>@1`: reared, the sail erect and the gills flared: his module's
    CARRIED, CURL, SAIL, HANG); what only one of them plays, made for it (its STAGES); and the change between them. Each has his
    phase told first (`staging`: what carries him reads it) and his tail's, sail's, gills' and throat's own motion laid last
    (father_dagon_life)."""
    import father_dagon_blows as blows
    import father_dagon_body as whole
    import father_dagon_fall as fall
    import father_dagon_life as life

    def made(make, k, named=False):
        mod.STAGE[0] = k
        c = make(sk, mod)
        mod.STAGE[0] = 0
        c.layers.insert(0, mod.staging)
        c.layer(life.layer(c, k))
        if named:
            c.name = f'{c.name}@{k}'
        return c
    both = (idle, walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right, fall.stagger, blows.dagon_monolith, blows.dagon_arms, whole.dagon_tide, stoop, speak)
    first = (fall.arrive, blows.dagon_wake)
    second = (fall.death, whole.dagon_bellow, whole.dagon_wade, whole.dagon_breach)
    out = [made(make, 0) for make in (*both, *first)] + [made(make, 1, True) for make in both] + [made(make, 1) for make in second]
    return out + [made(fall.phase, 0)]
