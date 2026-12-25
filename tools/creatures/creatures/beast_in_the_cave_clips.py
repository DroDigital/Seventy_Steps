"""
The Beast in the Cave's clips (docs/creature_models/beast_in_the_cave.md). The tale: it moved "sometimes all four, and on other
occasions but two", with a "peculiar" uneven tread; "the hands or feet were not prehensile". So it is carried crouched on bent knees,
the head lifted and tilted to listen; at rest it listens, turning its head to a sound and holding, the open hands twitching; it walks
crouched, unevenly, a long step and a short; it hurries on all four, the sheet's four-contact scramble, the trunk pitched near level
and the open palms coming down flat in turn to bear it, the left a beat late; it turns in two short steps. Its blows are beast_in_the_cave_blows.py, its stagger and its fall beast_in_the_cave_fall.py. All of the staging
but the tread and the open hands is invented to fit, and listed in the sheet.
"""

from __future__ import annotations

import json
import os
from math import pi, sin, tau

import numpy as np

import biped
import biped_gait as gaitkit
from biped_blow import held
from keykit import Clip

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['beast_in_the_cave']
FEET = ('heelL', 'ballL', 'heelR', 'ballR')


def swung(s, forward, out=0.0):
    import beast_in_the_cave as made
    return biped.swung(made, s, forward, out)


def rest(b):
    """Every channel its clips key, as it is carried: a clip's first key and its last."""
    out = dict(held(b, 'footL', 'footR', 'footL_rot', 'footR_rot', 'kneeL', 'kneeR'), root_rot=(0, 0, 0), toeL=(0.0,), toeR=(0.0,))
    return {k: np.asarray(v, float) for k, v in out.items()}


def _listen(u):
    """The listening turn's share at `u` of the idle's loop: twice, the head goes round to a sound, holds, and comes back."""
    out = 0.0
    for at, long in ((0.12, 0.3), (0.58, 0.26)):
        v = (u - at) / long
        if 0.0 < v < 1.0:
            out = max(out, min(1.0, 3.0 * sin(pi * v)))
    return out


def idle(sk, mod):
    """Crouched and still, breathing; twice a loop the head turns to a sound and is held there, tilted, the open hands twitching, and
    comes back."""
    n = 300
    c = Clip('idle', n, loop=True, base=mod.base(sk))

    def listen(f, ch):
        u = f / n
        a, g = tau * u, _listen(u)
        side = 1.0 if u < 0.5 else -1.0
        ch.add('chest', (-1.5 * sin(tau * 4 * u), 0.0, 0.0))  # breath
        ch.add('neck', (0.0, 10.0 * g * side, 0.0))
        ch.add('head', (-4.0 * g, 16.0 * g * side, 8.0 * g * side))
        ch.add('curlL', (6.0 * g * max(0.0, sin(tau * 9 * u)),))
        ch.add('curlR', (6.0 * g * max(0.0, sin(tau * 9 * u + 1.0)),))
        ch.add('hangL', swung('L', 3.0 * sin(a), 2.0))
        ch.add('hangR', swung('R', 3.0 * sin(a + 0.6), 2.0))
    c.layer(listen)
    for a in FEET:
        c.plant(a, 0, n)
    return c


def _crouch(u, ch, swing):
    """On the walk: crouched, the trunk rocked onto the long step, the head held level, the open hands swung low and loose."""
    a = tau * u
    ch.add('hips', (0.025 * sin(a), -0.03 + 0.02 * sin(2 * a + 0.3), 0.0))
    ch.add('hips_rot', (4.0, 6.0 * sin(a), -4.0 * sin(a)))
    ch.add('spine', (2.0, -3.0 * sin(a), 2.0 * sin(a)))
    ch.add('chest', (2.0 + 1.5 * sin(2 * a), -5.0 * sin(a), 2.0 * sin(a)))
    ch.add('head', (-3.0 - 1.5 * sin(2 * a), 4.0 * sin(a), 0.0))
    ch.add('hangL', swung('L', -20.0 * sin(a), 10.0))
    ch.add('hangR', swung('R', 18.0 * sin(a), 10.0))


walk = gaitkit.gait('walk', 60, 0.8, {'L': gaitkit.Foot(0.0, 0.62, lift=0.09, strike=10, push=24, flat=0.14, rise=0.6, yaw=-8),
                                      'R': gaitkit.Foot(0.46, 0.68, lift=0.06, strike=6, push=16, flat=0.12, rise=0.66, yaw=-8)}, _crouch)


def _scramble(u, ch, swing):
    """Hurried: down on all four, the trunk pitched near level and the hips dropped, the head pulled back up to see; the barrel rolls
    to the hand that is down."""
    a = tau * u
    ch.add('hips', (0.03 * sin(a), -0.22 + 0.03 * sin(2 * a + 0.4), 0.06))
    ch.add('hips_rot', (54.0, 6.0 * sin(a), -5.0 * sin(a)))
    ch.add('spine', (12.0, -3.0 * sin(a), 3.0 * sin(a)))
    ch.add('chest', (12.0 + 2.0 * sin(2 * a), -5.0 * sin(a), 3.0 * sin(a)))
    ch.add('neck', (-40.0, 0.0, 0.0))
    ch.add('head', (-30.0, 3.0 * sin(a), 0.0))
    ch['kneeL'], ch['kneeR'] = (1.0, 0.0, 0.3), (-1.0, 0.0, 0.3)  # the knees thrown out to the sides, wide of the arms
    ch['footL'], ch['footR'] = ch['footL'] + [0.08, 0.0, 0.0], ch['footR'] - [0.08, 0.0, 0.0]  # the feet set wide
    ch['elbowL'], ch['elbowR'] = (0.6, 0.0, -0.6), (-0.6, 0.0, -0.6)  # the elbows a little out over the palms


RUN = 40, 1.15  # frames, metres a cycle
PALMS = {'R': (0.62, 0.34), 'L': (0.8, 0.34)}  # each hand's landing in the cycle and its share of it down: the left a beat late (the sheet)
PALM_AT = {'L': (0.24, 0.0, 0.36), 'R': (-0.24, 0.0, 0.36)}  # inside the knees, under the shoulders  # where a palm is under its shoulder at the middle of its stance
PALM_LIFT = 0.12


def _palm(u, s):
    """The palm's place at `u` of the run's cycle: down for its share, carried back by the ground; then swung forward and up; and the
    wrist's turn (the hand pressed flat as it bears, the fingers trailing as it is carried)."""
    phase, duty = PALMS[s]
    half = RUN[1] * duty / 2
    v = (u - phase) % 1.0
    x, y, z = PALM_AT[s]
    if v < duty:
        return np.array([x, y, z + half - 2 * half * v / duty]), -64.0
    w = (v - duty) / (1 - duty)
    along = -half + 2 * half * (w * w * (3 - 2 * w))
    return np.array([x, y + PALM_LIFT * sin(pi * w), z + along]), -64.0 + 50.0 * sin(pi * w)


def _within(mod, sk, ch, s):
    """The wrist asked for, brought within the arm's length of its shoulder: a palm that cannot be met is met as near as the arm goes."""
    import biped
    lim = mod.limbs(sk)
    most = 0.985 * (lim.length['arm' + s] + lim.length['fore' + s])
    at = biped.shoulder(mod, sk, dict(ch), s)
    d = np.asarray(ch['hand' + s], float) - at
    n = float(np.linalg.norm(d))
    return at + d * min(1.0, most / max(n, 1e-6))


def run(sk, mod):
    """The four-contact scramble (the sheet): the feet keep the uneven tread, a long step and a short, and the open palms come down
    flat in turn and bear it, the right, then the left a beat late (the delayed forearm); each palm and each sole is planted while it
    is down and marked where it lands."""
    from biped_blow import point
    frames, stride = RUN
    c = gaitkit.gait('run', frames, stride, {'L': gaitkit.Foot(0.0, 0.5, lift=0.12, strike=8, push=28, flat=0.12, rise=0.56, yaw=-8),
                                            'R': gaitkit.Foot(0.46, 0.56, lift=0.1, strike=6, push=22, flat=0.12, rise=0.6, yaw=-8)},
                     _scramble)(sk, mod)

    def palms(f, ch):
        u = f / frames
        for s in 'LR':
            target, wrist = _palm(u, s)
            ch.pop('hang' + s, None)
            ch['wrist' + s] = (wrist, 0.0, 0.0)
            ch['hand' + s] = target + [0.0, 0.1, -0.08]
            for _ in range(5):  # the wrist set so the palm's own point is where the palm belongs
                miss = target - point(mod, sk, dict(ch), 'palm' + s)
                if np.linalg.norm(miss) < 0.004:
                    break
                ch['hand' + s] = ch['hand' + s] + miss
            ch['hand' + s] = _within(mod, sk, ch, s)
    c.layer(palms)
    marks = {}
    for s in 'LR':
        phase, duty = PALMS[s]
        start = phase * frames
        a, z = int(np.ceil(start)) + 1, int(np.floor(start + duty * frames)) - 1
        if z < frames:
            c.plant('palm' + s, a, z)
        else:  # (a stance over the loop's seam: its two pieces)
            c.plant('palm' + s, a, frames)
            if z - frames > 0:
                c.plant('palm' + s, 0, z - frames)
        marks['palm' + s] = int(round(start)) % frames
    c.mark(**marks)
    return c


def _turn_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.0, -0.03 + 0.01 * sin(2 * a), 0.0))
    ch.add('neck', (0.0, 6.0, 0.0))  # the head goes round first: it turns to what it hears
    ch.add('head', (0.0, 6.0, 0.0))
    ch.add('hangL', swung('L', 4.0 - 8.0 * sin(a), 10.0))
    ch.add('hangR', swung('R', 4.0 + 8.0 * sin(a), 10.0))


turn = gaitkit.turn('turn', 56, 0.75, {'L': 0.0, 'R': 0.5}, _turn_carriage, lift=0.06, duty=0.66)

hurt_front = gaitkit.flinch('hurt_front', 24, 5, hips=(0.0, -0.02, -0.04), spine=(-3, 0, 0), chest=(-6, 0, 2), neck=(-3, 0, 0), head=(-8, 2, -3),
                            hangL=(0.03, 0.05, -0.04), hangR=(-0.03, 0.04, -0.05), curlL=(-6.0,), curlR=(-6.0,))
hurt_back = gaitkit.flinch('hurt_back', 24, 5, hips=(0.0, -0.02, 0.04), spine=(5, 0, 0), chest=(7, 0, -2), neck=(5, 0, 0), head=(8, -2, 2),
                           hangL=(0.0, 0.03, 0.06), hangR=(0.0, 0.03, 0.06))
hurt_left = gaitkit.flinch('hurt_left', 24, 5, hips=(-0.03, -0.01, 0.0), hips_rot=(0, -4, 4), chest=(2, -7, 7), neck=(0, -4, 4), head=(2, -8, 6),
                           hangL=(0.05, 0.04, 0.0), hangR=(-0.01, 0.01, 0.0))
hurt_right = gaitkit.flinch('hurt_right', 24, 5, hips=(0.03, -0.01, 0.0), hips_rot=(0, 4, -4), chest=(2, 7, -7), neck=(0, 4, -4), head=(2, 8, -6),
                            hangL=(0.01, 0.01, 0.0), hangR=(-0.05, 0.04, 0.0))


def clips(sk, mod):
    import beast_in_the_cave_blows as blows
    import beast_in_the_cave_fall as fall
    from biped_blow import reachable
    carried = [idle(sk, mod), walk(sk, mod), run(sk, mod)] + [make(sk, mod) for make in (turn, hurt_front, hurt_back, hurt_left, hurt_right)]
    return carried + [make(sk, mod).layer(reachable(mod, sk)) for make in (*fall.made(), *blows.made())]
