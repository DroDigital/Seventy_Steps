"""
How the Exham troglodyte goes on all fours (docs/CREATURE_MODELS.md §8, §12): its flat feet are the biped kit's (biped_gait.Footwork:
a heel struck, rolled flat, carried back by the ground, rolled off the ball), and its hands go flat on their palms, the pad under the
knuckles planted in the world while they bear, lifted and swung forward with the fingers closing and set down flat again (2026-12-09:
they went on the backs of folded fingers, which on Tripo's hands read as claws). While a hand bears, its wrist bends back against the
forearm's swing over it, so the knuckles stay where they were set (keykit.qa: under 2 cm). Its own; nothing
here is the ghoul's (its hooves and claws) or the corpse's (upright).
"""

from __future__ import annotations

from dataclasses import dataclass
from math import atan2, degrees, pi, sin

import numpy as np

import biped_gait as gaitkit
from biped_blow import place, point
from keykit import Channels, Clip


@dataclass
class Hand:
    phase: float  # when in the cycle its knuckles come down
    duty: float  # the share of the cycle it bears
    lift: float = 0.08  # how high its wrist swings, metres
    close: float = 30.0  # how far its fingers close in the swing, degrees (from the flat hand it walks on), as a lifted hand's do


def _pitch(v):
    return degrees(atan2(v[2], -v[1]))


class Knuckles:
    """One side's hand for the body `mod` carried as `base`: the wrist over its planted knuckles, and the wrist's bend that keeps them
    where they were set as the forearm swings over them."""

    def __init__(self, mod, sk, base, s):
        self.mod, self.sk, self.s = mod, sk, s
        self.home = np.asarray(base['hand' + s], float)
        self.wrist = np.asarray(base['wrist' + s], float)
        self.curl = float(np.asarray(base['curl' + s])[0])
        ch = Channels({k: np.asarray(v, float) for k, v in base.items()})
        for name, v in mod.CARRY.items():
            ch.add(name, v)
        self.lean = _pitch(self.home - mod.rig(sk).shoulder(sk, ch, s))  # the arm's slope as it is carried
        self.knuck = point(mod, sk, base, 'knuck' + s)  # where its knuckles are set as it is carried

    def hold(self, ch):
        """The wrist's bend for where the hand is now (`ch` before the creature's carry): the forearm's swing over the knuckles undone."""
        carried = Channels(ch)
        for name, v in self.mod.CARRY.items():
            carried.add(name, v)
        lean = _pitch(np.asarray(ch['hand' + self.s], float) - self.mod.rig(self.sk).shoulder(self.sk, carried, self.s))
        return self.wrist + [lean - self.lean, 0.0, 0.0]

    def plant(self, ch, z):
        """The hand bearing, its knuckles `z` metres ahead of where they are carried: its wrist bent by `hold`, then the wrist moved so
        the knuckles are exactly there (the bend's rough guess at the forearm's swing made good)."""
        ch['wrist' + self.s] = self.hold(ch)
        ch['hand' + self.s] = place(self.mod, self.sk, dict(ch), self.s, 'knuck' + self.s, self.knuck + [0.0, 0.0, z], rounds=4)['hand' + self.s]

    def at(self, u, h: Hand, stride, ch):
        """Set the hand's channels at phase u of a cycle `stride` metres long; its share of its swing, or -1 while it bears."""
        u = (u - h.phase) % 1.0
        half = stride * h.duty / 2
        s = 'hand' + self.s
        if u < h.duty:
            ch[s] = self.home + [0.0, 0.0, half - 2 * half * u / h.duty]
            ch['curl' + self.s] = (self.curl,)
            self.plant(ch, half - 2 * half * u / h.duty)
            return -1.0
        w = (u - h.duty) / (1 - h.duty)
        pace = -2 * half / h.duty * (1 - h.duty)
        z = gaitkit.hermite(w, -half, half, pace, pace)
        ch[s] = self.home + [0.0, h.lift * sin(pi * w) ** 1.1, z]
        bend = sin(pi * w)
        ch['wrist' + self.s] = self.wrist + [24.0 * bend, 0.0, 0.0]  # the hand hangs from the wrist as it is carried forward
        ch['curl' + self.s] = (self.curl + h.close * bend,)
        return w


def gait(name, frames, stride, hands, feet, carriage):
    """A cycle of four limbs stepped by the ground it covers: `hands` {side: Hand}, `feet` {side: biped_gait.Foot}, `carriage(u, ch,
    swing)` its trunk and head (`swing`: each limb's share of its swing, or -1 on the ground, keyed 'handL', 'footR'...). The knuckles,
    heels and balls are held planted while they are down; each limb's print is marked where it comes down."""
    def make(sk, mod):
        c = Clip(name, frames, loop=True, stride=stride, base=mod.base(sk, mod))
        steps = {s: gaitkit.Footwork(getattr(mod, 'PRINTS', mod.J), s, c.base['foot' + s]) for s in feet}
        knuckles = {s: Knuckles(mod, sk, c.base, s) for s in hands}

        def layer(f, ch):
            u = f / frames
            swing = {}
            for s, foot in feet.items():
                ankle, rot, bend, (_, _, sw) = steps[s].at(u, foot, stride)
                ch['foot' + s], ch['foot' + s + '_rot'], ch['toe' + s] = ankle, rot, (bend,)
                swing['foot' + s] = sw
            carriage(u, ch, swing)
            for s, hand in hands.items():  # (after the carriage: the wrist's hold reads where the trunk has put the shoulder)
                swing['hand' + s] = knuckles[s].at(u, hand, stride, ch)
        c.layer(layer)
        marks = {}
        for s, foot in feet.items():
            start, stance = foot.phase * frames, foot.duty * frames
            c.plant('heel' + s, int(np.ceil(start)) + 1, int(np.floor(start + stance * foot.rise)) - 1)
            c.plant('ball' + s, int(np.ceil(start + stance * foot.flat)) + 1, int(np.floor(start + stance)) - 1)
            marks['foot' + s] = int(round(start + stance * foot.flat * 0.7)) % frames
        for s, hand in hands.items():
            start = hand.phase * frames
            c.plant('knuck' + s, int(np.ceil(start)) + 1, int(np.floor(start + hand.duty * frames)) - 1)
            marks['knuck' + s] = int(round(start)) % frames
        c.mark(**marks)
        return c
    return make


def turn(name, frames, angle, steps, carriage, lift=0.05, duty=0.64):
    """A shuffle round on the spot to its left, `angle` radians a cycle (played backward for a turn to the right): each limb, at its
    phase in `steps` {'handL': phase, 'footR': phase...}, lifted and set down again turned with the ground about the body's middle."""
    from math import cos

    def make(sk, mod):
        c = Clip(name, frames, loop=True, stride=angle, base=mod.base(sk, mod))
        knuckles = {s: Knuckles(mod, sk, c.base, s) for s in 'LR'}

        def layer(f, ch):
            u = f / frames
            swing = {}
            for limb, phase in steps.items():
                v = (u - phase) % 1.0
                if v < duty:
                    a, up, sw = angle * (0.5 - v / duty) * duty, 0.0, -1.0
                else:
                    sw = (v - duty) / (1 - duty)
                    a = angle * duty * (-0.5 + gaitkit.hermite(sw, 0.0, 1.0, 0.0, 0.0))
                    up = lift * sin(pi * sw)
                key = limb if limb.startswith('foot') else 'hand' + limb[-1]
                rel = np.asarray(c.base[key], float)
                ca, sa = cos(a), sin(a)
                ch[key] = np.array([rel[0] * ca + rel[2] * sa, rel[1] + up, -rel[0] * sa + rel[2] * ca])
                if limb.startswith('foot'):
                    ch[key + '_rot'] = (8 * sin(pi * max(sw, 0.0)), np.asarray(c.base[key + '_rot'])[1] + degrees(a), 0.0)
                swing[limb] = sw
            carriage(u, ch, swing)
            for s in 'LR':
                sw = swing['hand' + s]
                ch['wrist' + s] = knuckles[s].hold(ch) + [18.0 * sin(pi * max(sw, 0.0)), 0.0, 0.0]
                ch['curl' + s] = (knuckles[s].curl + 20.0 * sin(pi * max(sw, 0.0)),)
        c.layer(layer)
        c.mark(**{('knuck' + k[-1] if k.startswith('hand') else k): int(round(p * frames)) % frames for k, p in steps.items()})
        return c
    return make


def carried(c, mod, sk, window, distance, steps, lift=0.08, hold=True):
    """While the simulation carries the body `distance` metres ahead over `window` (systems/movement.ts: evenly), each limb in `steps`
    {'handL': (leaves, lands), 'footR': ...} stands where it was on the ground until it leaves, is carried over in the air and comes
    down where it is carried to (in the clip, home by the carry's end): nothing slides, on four limbs as the biped kit's `stepped` does
    on two. Laid over what the clip keys (an offset to each limb's channel); a planted hand keeps its wrist over its knuckles (`hold`).
    Each limb is planted (checked) while it is down outside the carry."""
    w0, w1 = window
    go = lambda f: distance * min(1.0, max(0.0, (f - w0) / (w1 - w0)))  # noqa: E731  how far the body is carried by frame f
    knuckles = {s: Knuckles(mod, sk, c.base, s) for s in 'LR'}

    def layer(f, ch):
        for limb, (a, b) in steps.items():
            if f <= a:
                z, up = -go(f), 0.0
            elif f < b:
                q = (f - a) / (b - a)
                z = -go(a) + (go(w1) - go(b) + go(a)) * gaitkit.hermite(q, 0.0, 1.0, 0.0, 0.0)
                up = lift * sin(pi * q)
            else:
                z, up = go(w1) - go(f), 0.0
            ch.add(limb, (0.0, up, z))
            if limb.startswith('hand'):
                if hold and (f >= b or 0 < a and f <= a):  # (a hand already in the air at the start is the key's)
                    knuckles[limb[-1]].plant(ch, z)
            elif a < f < b:
                ch.add(limb + '_rot', (14 * sin(pi * (f - a) / (b - a)), 0.0, 0.0))
    c.layer(layer)
    for limb, (a, b) in steps.items():
        for p in (('knuck' + limb[-1],) if limb.startswith('hand') else ('heel' + limb[-1], 'ball' + limb[-1])):
            if min(a, w0) > 1:
                c.plant(p, 0, min(a, w0))
            if max(b, w1) + 1 < c.frames:
                c.plant(p, max(b, w1) + 1, c.frames)
    return c
