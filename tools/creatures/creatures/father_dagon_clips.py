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
from biped_blow import held
from keykit import Clip
from motion import wander

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['father_dagon']
U = 5.9  # (father_dagon.S)
FEET = ('heelL', 'ballL', 'heelR', 'ballR')

import father_dagon_hands as hands  # noqa: E402  (it reads nothing of this file)


def swung(s, forward, out=0.0):
    import father_dagon as made
    return biped.swung(made, s, forward, out)


def legs(b):
    return dict(footL=np.asarray(b['footL']), footR=np.asarray(b['footR']), footL_rot=b['footL_rot'], footR_rot=b['footR_rot'], kneeL=b['kneeL'], kneeR=b['kneeR'],
                toeL=(0,), toeR=(0,))


def level(mod, keys):
    """`keys` with the trunk's bend as his first phase's carriage would have it, whichever phase carries him (his second is carried
    reared): a pose down on his hands, or thrown low after a blow, is the same pose in both."""
    out, carried = dict(keys), dict(mod.CARRY.items())
    for name in ('hips_rot', 'spine', 'chest'):
        out[name] = np.asarray(out[name], float) - (np.asarray(carried[name], float) - np.asarray(mod.CARRIED[0][name], float))
    return out


def bowed(sk, mod, b, low=0.0):
    """The bow ("it bowed its hideous head"), as his stoop has it: squatted down as a frog sits, the knees thrown wide, both hands set in
    the flood between them and before him, the head hung low between the arms, within a blade's reach (the head zone stooped:
    data/assemblyShape.ts, 4.5 m and under, a little before him). `low`: the trunk and head lower still by that share."""
    k = dict(held(b), hips=(0.0, -0.27 * U, -0.07 * U), hips_rot=(55 + 4 * low, 0, 0), spine=(12, 0, 0), chest=(12 + 6 * low, 0, 0), neck=(14, 0, 0),
             head=(10, 0, 0), jaw=(8, 0, 0), wristL=(-60, 0, 0), wristR=(-60, 0, 0), curlL=(8,), curlR=(8,), thumbL=(4,), thumbR=(4,),
             elbowL=(0.9, 0.3, -0.3), elbowR=(-0.9, 0.3, -0.3), kneeL=(3.0, 0, 1), kneeR=(-3.0, 0, 1))
    k = level(mod, k)
    k = hands.faced(mod, sk, k, 'L', **hands.down('L'), anchor='palmL', target=[0.48 * U, 0.03 * U, 0.52 * U])  # (wide apart: his clawed hands are each as long as a man is tall)
    return hands.faced(mod, sk, k, 'R', **hands.down('R'), anchor='palmR', target=[-0.48 * U, 0.03 * U, 0.52 * U])


def forth(sk, mod, b):
    """Between his carriage and the bow: half down, the hands brought forward of the knees (they hang wide of them, and are set down
    between them: so they pass before them)."""
    k = dict(held(b), hips=(0.0, -0.09 * U, -0.03 * U), hips_rot=(24, 0, 0), spine=(6, 0, 0), chest=(6, 0, 0), neck=(7, 0, 0), head=(4, 0, 0), jaw=(8, 0, 0),
             wristL=(-30, 0, 0), wristR=(-30, 0, 0), curlL=(8,), curlR=(8,), elbowL=(0.9, 0.3, -0.3), elbowR=(-0.9, 0.3, -0.3), kneeL=(1.4, 0, 1), kneeR=(-1.4, 0, 1))
    k = level(mod, k)
    k = hands.faced(mod, sk, k, 'L', **hands.hung('L'), anchor='palmL', target=[0.55 * U, 0.45 * U, 0.7 * U])
    return hands.faced(mod, sk, k, 'R', **hands.hung('R'), anchor='palmR', target=[-0.55 * U, 0.45 * U, 0.7 * U])


class Feet:
    """His feet through a clip in which he steps: where each stands (first as he is carried), a `step` that lifts one and sets it
    down elsewhere, and, the clip keyed, each held to the ground through every span it stands (`planted`: keykit's check)."""

    def __init__(self, c, b):
        self.c = c
        self.home = {s: np.asarray(b['foot' + s], float) for s in 'LR'}
        self.turn = {s: np.asarray(b['foot' + s + '_rot'], float) for s in 'LR'}
        self.at = {s: self.home[s].copy() for s in 'LR'}
        self.rot = {s: self.turn[s].copy() for s in 'LR'}
        self.since = {'L': 0, 'R': 0}
        self.stood = {'L': [], 'R': []}
        for s in 'LR':
            c.key(0, **{'foot' + s: self.at[s], 'foot' + s + '_rot': self.rot[s], 'toe' + s: (0.0,), 'knee' + s: b['knee' + s]})

    def step(self, s, f0, f1, to=(0.0, 0.0), lift=0.07 * U, yaw=0.0, stamp=False):
        """Foot `s` lifted at frame `f0` and set down at `f1`, `to` (to his left, ahead: metres) from where it stands as carried, turned
        `yaw` degrees out; `stamp`: held up longer and brought down hard."""
        c, a, r0 = self.c, self.at[s], self.rot[s]
        goal = self.home[s] + [to[0], 0.0, to[1]]
        r1 = self.turn[s] + [0.0, yaw * (1.0 if s == 'L' else -1.0), 0.0]
        mid = f0 + (f1 - f0) * (0.62 if stamp else 0.5)
        c.key(f0, ease='linear', **{'foot' + s: a, 'foot' + s + '_rot': r0, 'toe' + s: (0.0,)})
        c.key(mid, ease='out', **{'foot' + s: (a + goal) / 2 + [0.0, lift, 0.0], 'foot' + s + '_rot': (r0 + r1) / 2 + [16.0, 0.0, 0.0], 'toe' + s: (12.0,)})
        c.key(f1, ease='in', **{'foot' + s: goal, 'foot' + s + '_rot': r1, 'toe' + s: (0.0,)})
        self.stood[s].append((self.since[s], f0))
        self.at[s], self.rot[s], self.since[s] = goal, r1, f1
        return self

    def planted(self):
        c = self.c
        for s in 'LR':
            c.key(c.frames, ease='linear', **{'foot' + s: self.at[s], 'foot' + s + '_rot': self.rot[s], 'toe' + s: (0.0,)})
            for start, end in (*self.stood[s], (self.since[s], c.frames)):
                if end - start > 2:
                    for a in ('heel', 'ball'):
                        c.plant(a + s, start + (1 if start else 0), end - (1 if end < c.frames else 0))
        return c


def _settle(s):
    """A sway that dwells at each side: he settles onto a leg, stands on it, and shifts over."""
    return (abs(s) ** 0.55) * (1.0 if s >= 0 else -1.0)


def idle(sk, mod):
    k = int(mod.STAGE[0])
    live = (1.0, 1.35)[k]  # (his second phase stands as his first does, wider awake)
    c = Clip('idle', 480, loop=True, base=mod.base(sk))
    gulps = 8 if k == 0 else 11  # (the gills' pump follows each: father_dagon_life.soft)

    def flex(u, at):  # a claw drawn up, clenched and let fall open
        d = (u - at + 0.5) % 1.0 - 0.5
        return (max(0.0, 1.0 - (d / 0.085) ** 2)) ** 2

    def life(f, ch):
        u = f / 480.0
        draw = max(0.0, wander(u, 3, seed=2.7)) ** 1.4  # three slow breaths, none as long as the last
        ch.add('chest', (-3.2 * draw, 0.0, 0.0))
        ch.add('spine', (-1.6 * draw, 0.0, 0.0))
        ch.add('clavL', (0.0, 0.0, 3.0 * draw))
        ch.add('clavR', (0.0, 0.0, -3.0 * draw))
        ch.add('jaw', (4.0 * draw + 6.0 * (0.5 + 0.5 * sin(tau * gulps * u)) ** 3, 0.0, 0.0))  # the slack lip falling on the draw; and he gulps, as a fish breathes
        sway = _settle(sin(tau * u))  # the weight settled on one leg, held, and shifted over to the other: the hip over it up, the shoulders let down toward it
        ch.add('hips', (0.06 * U * sway * live, -0.014 * U * abs(sway), 0.012 * U * sin(tau * 2 * u + 0.5)))
        ch.add('hips_rot', (0.0, 2.5 * sway * live, 3.4 * sway * live))
        ch.add('spine', (0.0, -1.5 * sway, -2.6 * sway * live))
        ch.add('chest', (0.0, -2.5 * sway, -2.8 * sway * live))
        ch.add('neck', (0.0, 0.0, 1.6 * sway))
        late = sin(tau * u - 0.7)
        for s, sign, at in (('L', 1.0, 0.8), ('R', -1.0, 0.32)):  # the long arms hang and swing a little, late, each in its own time; once a loop each claw is drawn up and worked
            work = flex(u, at)
            ch.add('hang' + s, (0.012 * U * late * sign - 0.03 * U * sign * work, 0.008 * U * draw + 0.075 * U * work, 0.022 * U * sin(tau * (2 if s == 'L' else 3) * u + (0.6 if s == 'L' else 2.0)) + 0.1 * U * work))
            ch.add('wrist' + s, (7.0 * sin(tau * 2 * u + (0.0 if s == 'L' else 1.4)) - 22.0 * work, 0.0, 26.0 * sign * work))
            clench = flex(u, at + 0.012) - 0.45 * flex(u, at + 0.075)
            ch.add('curl' + s, (8.0 * sin(tau * 3 * u + (0.0 if s == 'L' else 1.9)) + 44.0 * clench,))
            ch.add('thumb' + s, (24.0 * max(0.0, clench),))
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0), chest=(0, 0, 0))
    c.key(110, ease='smooth', head=(4, 17 * live, 3), neck=(0, 8, 0), chest=(0, 4, 0))  # he regards what is before him, slowly, one side and then the other, the shoulders coming round after the head
    c.key(200, ease='smooth', head=(1, 15 * live, 2), neck=(0, 8, 0), chest=(0, 5, 0))
    c.key(250, ease='smooth', head=(-5, 2, 0), neck=(-2, 0, 0), chest=(0, 0, 0))  # the head lifted as it comes back across
    c.key(320, ease='smooth', head=(-2, -14 * live, -3), neck=(0, -6, 0), chest=(0, -4, 0))
    c.key(400, ease='smooth', head=(2, -16 * live, -3), neck=(0, -7, 0), chest=(0, -5, 0))
    c.key(480, ease='smooth', head=(0, 0, 0), neck=(0, 0, 0), chest=(0, 0, 0))
    c.layer(life)
    for a in FEET:
        c.plant(a, 0, 480)
    return c


def _wade_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.055 * U * sin(a - 0.5), (-0.03 + 0.024 * cos(2 * (a - 0.3 * tau))) * U, 0.0))  # the trunk rolled over each foot as it comes down
    ch.add('hips_rot', (1.5 * cos(2 * a), -8.5 * cos(a), 6.0 * sin(a - 0.5)))
    ch.add('spine', (0.0, 4.0 * cos(a), -4.0 * sin(a - 0.5)))
    ch.add('chest', (2.5 * cos(2 * a), 7.0 * cos(a), -4.0 * sin(a - 0.5)))  # the shoulders against the hips
    ch.add('neck', (0.0, -3.0 * cos(a), 1.5 * sin(a - 0.5)))
    ch.add('head', (3.0 * cos(2 * a - 0.6), -5.0 * cos(a), 3.0 * sin(a - 0.5)))  # the head kept on what is before him, nodding as each foot lands
    ch.add('jaw', (3.0 + 3.0 * cos(2 * a - 1.2), 0.0, 0.0))
    for s, sign in (('L', -1.0), ('R', 1.0)):  # the long arms swung wide of the knees, late, the shoulder rolled with each and the claws trailing
        ch.add('hang' + s, swung(s, sign * 17.0 * cos(a - 0.4), 6.0 + 2.0 * sin(a - 0.4) * sign))
        ch.add('clav' + s, (0.0, sign * 3.0 * cos(a - 0.4), 0.0))
        ch.add('wrist' + s, (-10.0 * sign * cos(a - 0.9), 0.0, 0.0))
        ch.add('curl' + s, (8.0 - 8.0 * sign * cos(a - 1.2),))


WADE = {'L': gaitkit.Foot(0.0, 0.66, lift=0.14 * U, strike=8, push=24, flat=0.14, rise=0.66, yaw=-14),
        'R': gaitkit.Foot(0.5, 0.66, lift=0.14 * U, strike=8, push=24, flat=0.14, rise=0.66, yaw=-14)}  # each foot lifted clear of the flood
walk = gaitkit.gait('walk', 110, 0.72 * U, WADE, _wade_carriage)


def _run_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.05 * U * sin(a - 0.4), (-0.06 + 0.035 * cos(2 * (a - 0.27 * tau))) * U, 0.03 * U))
    ch.add('hips_rot', (8.0 + 2.0 * cos(2 * a), -10.0 * cos(a), 6.0 * sin(a - 0.4)))
    ch.add('spine', (4.0, 4.0 * cos(a), -4.0 * sin(a - 0.4)))
    ch.add('chest', (6.0 + 3.0 * cos(2 * a), 8.0 * cos(a), -5.0 * sin(a - 0.4)))
    ch.add('neck', (0.0, -3.0 * cos(a), 2.0 * sin(a - 0.4)))
    ch.add('head', (-8.0 + 3.0 * cos(2 * a - 0.7), -5.0 * cos(a), 3.0 * sin(a - 1.0)))
    ch.add('jaw', (6.0 + 4.0 * cos(2 * a - 1.2), 0.0, 0.0))
    for s, sign in (('L', -1.0), ('R', 1.0)):
        ch.add('hang' + s, swung(s, 6.0 + sign * 23.0 * cos(a - 0.3), 9.0) + [0.0, 0.03 * U, 0.0])
        ch.add('clav' + s, (0.0, sign * 4.0 * cos(a - 0.3), 0.0))
        ch.add('wrist' + s, (-12.0 * sign * cos(a - 0.8), 0.0, 0.0))
        ch.add('curl' + s, (14.0 - 10.0 * sign * cos(a - 1.1),))


run = gaitkit.gait('run', 84, 1.05 * U, {'L': gaitkit.Foot(0.0, 0.54, lift=0.16 * U, strike=8, push=28, flat=0.12, rise=0.6, yaw=-12),
                                        'R': gaitkit.Foot(0.5, 0.54, lift=0.16 * U, strike=8, push=28, flat=0.12, rise=0.6, yaw=-12)}, _run_carriage)


def _turn_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.03 * U * sin(a), (-0.012 + 0.01 * cos(2 * a)) * U, 0.0))
    ch.add('hips_rot', (0.0, 0.0, 3.0 * sin(a)))
    ch.add('spine', (0.0, 2.0, -2.0 * sin(a)))
    ch.add('chest', (0.0, 5.0, -2.0 * sin(a)))
    ch.add('neck', (0.0, 6.0, 0.0))
    ch.add('head', (1.5 * cos(2 * a), 10.0, 2.0))  # the head leads the turn
    ch.add('hangL', swung('L', -7.0 * cos(a), 5.0))
    ch.add('hangR', swung('R', 7.0 * cos(a), 5.0))


turn = gaitkit.turn('turn', 100, 0.6, {'L': 0.0, 'R': 0.5}, _turn_carriage, lift=0.08 * U)

# struck, so great a body gives a hand's breadth of his own; but the head is snatched from the wound, the shoulders twist from it and
# the claws jerk up (the tail and the sail answer too: father_dagon_life)
hurt_front = gaitkit.flinch('hurt_front', 30, 6, hips=(0.0, 0.0, -0.035 * U), hips_rot=(-2, 0, 0), spine=(-5, 2, 0), chest=(-9, 4, 3), neck=(-6, 0, 0), head=(-14, 6, -5),
                            jaw=(14, 0, 0), hangL=(0.03 * U, 0.025 * U, -0.05 * U), hangR=(-0.02 * U, 0.02 * U, -0.06 * U), clavL=(0, 0, 4), clavR=(0, 0, -5))
hurt_back = gaitkit.flinch('hurt_back', 30, 6, hips=(0.0, -0.01 * U, 0.04 * U), hips_rot=(3, 0, 0), spine=(6, -2, 0), chest=(8, -4, -3), neck=(4, 0, 0), head=(-10, -5, 3),
                           jaw=(12, 0, 0), hangL=(0.0, 0.03 * U, 0.07 * U), hangR=(0.0, 0.02 * U, 0.06 * U), clavL=(0, 0, 4), clavR=(0, 0, -4))
hurt_left = gaitkit.flinch('hurt_left', 30, 6, hips=(-0.03 * U, -0.008 * U, 0.0), hips_rot=(0, -4, 4), spine=(0, -3, 3), chest=(2, -9, 7), neck=(0, -4, 4), head=(3, -12, 8),
                           jaw=(10, 0, 0), hangL=(0.05 * U, 0.05 * U, 0.0), hangR=(-0.01 * U, 0.02 * U, 0.0), clavL=(0, 0, 7))
hurt_right = gaitkit.flinch('hurt_right', 30, 6, hips=(0.03 * U, -0.008 * U, 0.0), hips_rot=(0, 4, -4), spine=(0, 3, -3), chest=(2, 9, -8), neck=(0, 4, -4), head=(-1, 13, -9),
                            jaw=(10, 0, 0), hangL=(0.01 * U, 0.02 * U, 0.0), hangR=(-0.05 * U, 0.05 * U, 0.01 * U), clavR=(0, 0, -7))


def stoop(sk, mod):
    """The stoop's loop (render/models/modelPlayer.ts `stoop`): the bow held, the breath in it, the head swaying a little where it hangs."""
    b = mod.base(sk, hang=False)
    c = Clip('stoop', 120, loop=True, base=b)
    down = bowed(sk, mod, b)
    c.key(0, **{**legs(b), **down})
    c.key(120, **{**legs(b), **down})

    def breath(f, ch):  # he breathes hard where he hangs: the shoulders rocked from hand to hand, the head swung low between the arms
        a = tau * f / 120.0
        ch.add('chest', (-2.5 * (0.5 - 0.5 * cos(a)), 0.0, 1.8 * sin(a - 0.4)))
        ch.add('spine', (-1.0 * (0.5 - 0.5 * cos(a)), 0.0, 1.0 * sin(a - 0.4)))
        ch.add('neck', (0.0, 2.0 * sin(a - 0.8), 0.0))
        ch.add('head', (2.5 * sin(a), 5.0 * sin(a - 1.1), 2.0 * sin(a - 1.1)))
        ch.add('jaw', (4.0 * (0.5 - 0.5 * cos(a)) + 5.0 * (0.5 + 0.5 * sin(3 * a)) ** 3, 0.0, 0.0))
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
