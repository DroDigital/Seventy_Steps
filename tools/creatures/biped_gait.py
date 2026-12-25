"""
How an upright plantigrade biped's feet go (docs/CREATURE_MODELS.md §8, §12: "feet slide under 2 cm and sink under 1 cm"): a foot
strikes with its heel and rolls flat, is carried back flat by the ground, rolls off its ball with its toes bent, and swings through
to strike again. Every planted point is fixed in the world, so a clip stepped by the ground covered never slides its feet. What the
trunk, the arms and the head do is each creature's own (its `carriage`); this file only keeps its feet honest.

    walk = gait('walk', 64, 1.15, {'L': Foot(0.0, 0.62), 'R': Foot(0.5, 0.62)}, carriage)

A creature of the family names its joints `J` and its carried pose `base(sk, mod)` in its module; the builders read both there.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import cos, pi, radians, sin

import numpy as np

from keykit import Clip


@dataclass
class Foot:
    phase: float  # when in the cycle its heel strikes
    duty: float  # the share of the cycle it is on the ground
    lift: float = 0.09  # how high its ankle swings above the line from push-off to strike, metres
    strike: float = 16.0  # its toes up as the heel strikes, degrees
    push: float = 30.0  # its heel up as the toes leave, degrees
    flat: float = 0.16  # the share of its stance by which it has rolled flat
    rise: float = 0.62  # the share of its stance at which its heel leaves the ground
    yaw: float = 0.0  # turned in (+ toward its middle) or out, degrees
    scuff: float = 0.0  # 0..1: its toes kept low through the swing, dragged (a lame foot)


def hermite(s, p0, p1, m0, m1):
    s2, s3 = s * s, s * s * s
    return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * m1


def _turn(v, toes_up, yaw):
    """A foot's point relative to a pivot on its sole, the foot tipped `toes_up` degrees and turned `yaw` about the vertical."""
    t, w = radians(toes_up), radians(yaw)
    y, z = v[1] * cos(t) + v[2] * sin(t), -v[1] * sin(t) + v[2] * cos(t)
    x = v[0]
    return np.array([x * cos(w) + z * sin(w), y, -x * sin(w) + z * cos(w)])


class Footwork:
    """One side's foot for a body whose joints are J, carried with its ankle at `ankle` (the carried pose's foot<side>, flat on the
    ground): where its heel's and its ball's prints are."""

    def __init__(self, J, s, ankle):
        sign = 1.0 if s == 'L' else -1.0
        self.ankle = np.array(ankle, float)
        self.heel = np.array([self.ankle[0], 0.0, self.ankle[2] + J['heel'] - J['ankle'][2]])
        self.ball = np.array([self.ankle[0] + (J['ball'][0] - J['ankle'][0]) * sign, 0.0, self.ankle[2] + J['ball'][2] - J['ankle'][2]])
        self.home = np.zeros(3)
        self.inward = -sign  # a positive yaw turns the toes toward the body's middle

    def rolled(self, up, yaw=0.0):
        """The ankle for the foot rolled up onto its ball by `up` degrees (heel up), the ball kept on its print (a body going down
        onto its knees, rising on its toes); `yaw` its turn, degrees, as the foot's own."""
        ball = self.heel + _turn(self.ball - self.heel, 0.0, yaw)
        return ball + _turn(self.ankle - self.ball, -up, yaw)

    def at(self, u, f: Foot, stride):
        """The ankle, the foot's turn (jointed's foot_rot: pitch, yaw, roll) and the toes' bend, at phase u of a cycle `stride` metres
        long; and (heel planted, ball planted, the share of its swing or -1)."""
        u = (u - f.phase) % 1.0
        half = stride * f.duty / 2
        yaw = f.yaw * self.inward
        to_ball = _turn(self.ball - self.heel, 0.0, yaw)
        if u < f.duty:  # on the ground: the heel's print and the ball's are fixed in the world, carried back by it
            s = u / f.duty
            heel = self.heel + self.home + [0.0, 0.0, half - 2 * half * s]
            if s < f.flat:
                up = f.strike * (1 - s / f.flat) ** 2
                return heel + _turn(self.ankle - self.heel, up, yaw), (-up, yaw, 0.0), 0.0, (True, False, -1)
            if s <= f.rise:
                return heel + _turn(self.ankle - self.heel, 0.0, yaw), (0.0, yaw, 0.0), 0.0, (True, True, -1)
            k = ((s - f.rise) / (1 - f.rise)) ** 1.4
            ball = heel + to_ball
            return ball + _turn(self.ankle - self.ball, -f.push * k, yaw), (f.push * k, yaw, 0.0), f.push * k, (False, True, -1)
        s = (u - f.duty) / (1 - f.duty)  # in the air: from the toes leaving to the heel striking
        heel0 = self.heel + self.home + [0.0, 0.0, -half]
        a0 = heel0 + to_ball + _turn(self.ankle - self.ball, -f.push, yaw)
        a1 = self.heel + self.home + [0.0, 0.0, half] + _turn(self.ankle - self.heel, f.strike, yaw)
        pace = -2 * half / f.duty * (1 - f.duty)  # the ground's own speed, kept as it leaves and as it lands
        z = hermite(s, a0[2], a1[2], pace, pace)
        lift = f.lift * (1 - 0.55 * f.scuff) * sin(pi * s) ** 1.2
        y = a0[1] + (a1[1] - a0[1]) * s + lift
        x = a0[0] + (a1[0] - a0[0]) * s
        up = -f.push + (f.push + f.strike) * min(1.0, s * 1.35) ** 1.5 - 9 * f.scuff * sin(pi * s)  # (a dragged foot hangs toes-down)
        bend = f.push * max(0.0, 1 - s / 0.35) ** 2
        return np.array([x, y, z]), (-up, yaw, 0.0), bend, (False, False, s)


def gait(name, frames, stride, feet, carriage, anchors=('heel', 'ball', 'foot')):
    """A cycle of two feet stepped by the ground it covers (`stride` metres a cycle): `feet` {side: Foot}, `carriage(u, ch, swing)` the
    creature's own trunk, arms and head (`swing`: each foot's share of its swing, or -1 on the ground). Its heels and balls are held
    planted while they are down (keykit.qa), and each foot's print is marked where it comes flat."""
    def make(sk, mod):
        c = Clip(name, frames, loop=True, stride=stride, base=mod.base(sk, mod))
        work = {s: Footwork(mod.J, s, c.base['foot' + s]) for s in feet}

        def layer(f, ch):
            u = f / frames
            swing = {}
            for s, foot in feet.items():
                ankle, rot, bend, (_, _, sw) = work[s].at(u, foot, stride)
                ch['foot' + s], ch['foot' + s + '_rot'], ch['toe' + s] = ankle, rot, (bend,)
                swing[s] = sw
            carriage(u, ch, swing)
        c.layer(layer)
        heel, ball, print_ = anchors
        marks = {}
        for s, foot in feet.items():
            start = foot.phase * frames
            stance = foot.duty * frames
            c.plant(heel + s, int(np.ceil(start)) + 1, int(np.floor(start + stance * foot.rise)) - 1)
            c.plant(ball + s, int(np.ceil(start + stance * foot.flat)) + 1, int(np.floor(start + stance)) - 1)
            marks[print_ + s] = int(round(start + stance * foot.flat * 0.7)) % frames  # (it comes down: the sole all but flat)
        c.mark(**marks)
        return c
    return make


def turn(name, frames, angle, steps, carriage, lift=0.05, duty=0.62, anchors=('ball', 'foot')):
    """A shuffle round on the spot to its left, `angle` radians a cycle (the game plays it backward for a turn to the right): each
    foot, flat, lifted and set down again turned with the ground, at its phase in `steps` {side: phase}."""
    def make(sk, mod):
        c = Clip(name, frames, loop=True, stride=angle, base=mod.base(sk, mod))
        work = {s: Footwork(mod.J, s, c.base['foot' + s]) for s in steps}

        def layer(f, ch):
            u = f / frames
            swing = {}
            for s, phase in steps.items():
                v = (u - phase) % 1.0
                if v < duty:
                    a, up, sw = angle * (0.5 - v / duty) * duty, 0.0, -1.0
                else:
                    sw = (v - duty) / (1 - duty)
                    a = angle * duty * (-0.5 + hermite(sw, 0.0, 1.0, 0.0, 0.0))
                    up = lift * sin(pi * sw)
                w = work[s]
                ca, sa = cos(a), sin(a)  # the ground turns under it: its print turns about the body's middle
                rel = w.ankle
                ch['foot' + s] = np.array([rel[0] * ca + rel[2] * sa, rel[1] + up, -rel[0] * sa + rel[2] * ca])
                ch['foot' + s + '_rot'] = (8 * sin(pi * max(sw, 0.0)), np.degrees(a), 0.0)
                ch['toe' + s] = (0.0,)
                swing[s] = sw
            carriage(u, ch, swing)
        c.layer(layer)
        marks = {}  # (its feet turn about the body's middle as they stand: keykit's check of a planted foot reads a stride as metres, not a turn)
        for s, phase in steps.items():
            marks[anchors[1] + s] = int(round(phase * frames)) % frames
        c.mark(**marks)
        return c
    return make


def stepped(c, mod, window, distance, lead, lift=0.07, after=12, roll=0.0, leave=1.0):
    """While the simulation carries a body `distance` metres ahead over `window` (systems/movement.ts: evenly, frame by frame), its
    feet step as a man's do: the `lead` foot leaves as the carry begins and comes down where it is carried as the carry ends, the
    other stays where it stood on the ground until then and is brought up after it over `after` frames. Nothing slides: each foot is
    held planted while it is down outside the carry (keykit's check knows no carried ground; within it the trailing foot is fixed
    to the world by construction). `roll`: the trailing heel rises that many degrees as the body leaves it, its ball kept on its
    print (a lunge), and is set down again as the foot is brought up; `leave`: the share of the carry after which the trailing foot
    leaves the ground and is brought up (a long carry, which a planted foot could not reach the end of)."""
    (w0, w1), trail = window, 'L' if lead == 'R' else 'R'
    home = {s: np.asarray(c.base['foot' + s], float) for s in 'LR'}
    heel = Footwork(mod.J, trail, home[trail])
    yaw = float(np.asarray(c.base.get('foot' + trail + '_rot', (0.0, 0.0, 0.0)))[1])
    gone = w0 + leave * (w1 - w0)  # the frame the trailing foot leaves the ground

    def layer(f, ch):
        p = min(1.0, max(0.0, (f - w0) / (w1 - w0)))
        if 0.0 < p < 1.0:  # the lead foot in the air, set down ahead of where it rose by what the body is carried
            ch.add('foot' + lead, (0.0, lift * sin(pi * p), 0.06 * sin(pi * p)))
            ch.add('foot' + lead + '_rot', (-10 * sin(pi * p), 0, 0))
        back, up = distance * p, roll * sin(0.5 * pi * min(1.0, p / leave))
        if f > gone:
            q = min(1.0, (f - gone) / (w1 + after - gone))
            back, up = distance * leave * (1 - hermite(q, 0.0, 1.0, 0.0, 0.0)), roll * (1 - hermite(min(1.0, 2 * q), 0.0, 1.0, 0.0, 0.0))
            if q < 1.0:
                ch.add('foot' + trail, (0.0, lift * 0.7 * sin(pi * q), 0.0))
                ch.add('foot' + trail + '_rot', (12 * sin(pi * q), 0, 0))
        if up > 0.0:
            ch.add('foot' + trail, heel.rolled(up, yaw) - home[trail])
            ch.add('foot' + trail + '_rot', (up, 0, 0))
            ch.add('toe' + trail, (up,))
        ch.add('foot' + trail, (0.0, 0.0, -back))
    c.layer(layer)
    end = c.frames
    c.plant('heel' + lead, 0, w0)
    c.plant('heel' + lead, w1 + 1, end)
    c.plant('heel' + trail, 0, w0)
    c.plant('heel' + trail, w1 + after + 1, end)
    return home


def flinch(name, frames, peak, **at_peak):
    """A wound's flinch from one side, laid over whatever plays (modelPlayer.hurt): out of the carried pose to `at_peak` by frame
    `peak`, a little past rest on the way back, and home; the feet keep where they stand."""
    def make(sk, mod):
        c = Clip(name, frames, base=mod.base(sk, mod))
        at = lambda k, share: np.asarray(c.base.get(k, 0.0), float) + share * np.asarray(at_peak[k], float)  # noqa: E731  (an offset from the carried pose)
        c.key(0, **{k: at(k, 0.0) for k in at_peak})
        c.key(peak, ease='out', **{k: at(k, 1.0) for k in at_peak})
        c.key(int(peak + (frames - peak) * 0.45), ease='smooth', **{k: at(k, -0.22) for k in at_peak})
        c.key(frames, ease='smooth', **{k: at(k, 0.0) for k in at_peak})
        return c
    return make
