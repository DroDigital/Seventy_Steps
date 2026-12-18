"""
The Gyaa-yothn's clips (docs/creature_models/gyaa_yothn.md). The tale gives only the gait, "surprisingly even and regular", and the
floundering bulk; the sheet asks for a low four-foot carriage, the weight over the forefeet, the shoulder blades sliding under the
dark patch, the pads landing evenly while the barrel swings sideways; at rest the nostrils work and the lower lip hangs; it turns on
its inside forefoot. So it walks in the four-beat of a laden ox (left hind, left fore, right hind, right fore), and hurries in an
even rolling pace, both feet of a side together, the barrel thrown from side to side. Its blows are gyaa_yothn_blows.py, its stagger
and its fall gyaa_yothn_fall.py. All of the staging is invented to fit, and listed in the sheet.

Channels are jointed.py's: `handL` and `handR` are the fore knees, `footL` and `footR` the hocks; the carried pose is the module's base.
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

import numpy as np

from keykit import Clip

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['gyaa_yothn']
CONTACTS = ('handL', 'handR', 'footL', 'footR')
TRUNK = ('hips', 'hips_rot', 'spine', 'chest', 'neck', 'head', 'jaw', 'brow')


def hermite(s, p0, p1, m0, m1):
    s2, s3 = s * s, s * s * s
    return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * m1


def step(u, duty, half, lift):
    """A foot through one cycle at phase u: planted for `duty` of it, carried back `2 * half` by the ground, then swung forward: (along,
    up, how far through its swing)."""
    u %= 1.0
    if u < duty:
        return half - 2 * half * u / duty, 0.0, 0.0
    s = (u - duty) / (1 - duty)
    speed = max(-2 * half / duty * (1 - duty), -2 * half)
    return hermite(s, -half, half, speed, speed), lift * sin(pi * s) ** 1.2, s


def rest(b):
    """Every channel its clips key, as it is carried: a clip's first key and its last."""
    out = {k: (0.0, 0.0, 0.0) for k in TRUNK}
    out['jaw'] = b['jaw']
    for limb in CONTACTS:
        out[limb] = b[limb]
        out[limb + '_rot'] = (0.0, 0.0, 0.0)
    for s in 'LR':
        out['scap' + s] = (0.0, 0.0, 0.0)
    return {k: np.asarray(v, float) for k, v in out.items()}


def idle(sk, mod):
    """Still and heavy, the head low; the nostrils work and the lower lip hangs and trembles; the weight shifts from one forefoot to the
    other, and once a loop the head swings up and round to look, and down again."""
    n = 300
    b = mod.base(sk)
    c = Clip('idle', n, loop=True, base=b)

    def life(f, ch):
        u = f / n
        a = tau * u
        look = max(0.0, sin(pi * (u - 0.55) / 0.3)) if 0.55 < u < 0.85 else 0.0
        ch.add('hips', (0.012 * sin(a), 0.004 * sin(tau * 5 * u), 0.0))  # the weight from foot to foot, the breath
        ch.add('hips_rot', (0.0, 1.5 * sin(a), -1.2 * sin(a)))
        ch.add('chest', (-0.8 * sin(tau * 5 * u), -1.5 * sin(a), 1.0 * sin(a)))
        ch.add('neck', (-10.0 * look, 8.0 * look, 0.0))
        ch.add('head', (2.0 * sin(tau * 3 * u) - 8.0 * look, 10.0 * look, 0.0))
        ch.add('jaw', (2.0 + 2.0 * sin(tau * 23 * u) ** 2, 0.0, 0.0))  # the lower lip hanging, working
        for s, m in (('L', 1.0), ('R', -1.0)):
            ch.add('scap' + s, (0.0, 0.0, -1.5 * m * sin(a)))
    c.layer(life)
    for limb in CONTACTS:
        c.plant(limb, 0, n)
    return c


def gait(name, frames, stride, duty, phases, lifts, life, fold=(40.0, 30.0)):
    """Four feet through a cycle: `phases` when each lands, `lifts` how high the fore and hind swing; `life` the trunk's."""
    def make(sk, mod):
        b = mod.base(sk)
        c = Clip(name, frames, loop=True, stride=stride, base=b)
        half = stride * duty / 2

        def limbs(f, ch):
            u = f / frames
            for s in 'LR':
                for limb, lift, bend in (('hand', lifts[0], fold[0]), ('foot', lifts[1], fold[1])):
                    dz, dy, sw = step(u - phases[limb + s], duty, half, lift)
                    ch[limb + s] = np.asarray(b[limb + s], float) + [0.0, dy, dz]
                    ch[limb + s + '_rot'] = (bend * sin(pi * sw) * (1.0 if limb == 'foot' else -1.0), 0.0, 0.0)  # the pad folds as it is carried
            life(u, ch)
        c.layer(limbs)
        marks = {}
        for limb in CONTACTS:
            start = phases[limb] * frames
            a, z = int(np.ceil(start)) + 1, int(np.floor(start + duty * frames)) - 1
            if z > a:
                c.plant(limb, a, z)
            marks[limb] = int(round(start)) % frames
        c.mark(**marks)
        return c
    return make


def _walk_life(u, ch):
    """The four-beat walk: the barrel rolled from side to side under the black hump, the shoulder blades sliding, the head nodding to
    each forefoot."""
    a = tau * u
    ch.add('hips', (0.03 * sin(a), 0.012 * cos(2 * a), 0.0))
    ch.add('hips_rot', (0.0, 3.0 * sin(a), -3.0 * sin(a)))
    ch.add('spine', (0.0, -1.5 * sin(a), 1.5 * sin(a)))
    ch.add('chest', (1.0 * cos(2 * a), -2.0 * sin(a), 2.0 * sin(a)))
    ch.add('neck', (2.0 * cos(2 * a + 0.6), 2.0 * sin(a), 0.0))
    ch.add('head', (3.0 * cos(2 * a + 0.9), 2.0 * sin(a), 0.0))
    ch.add('jaw', (3.0, 0.0, 0.0))
    ch.add('scapL', (0.0, 0.0, 3.0 * sin(a + 0.4)))
    ch.add('scapR', (0.0, 0.0, 3.0 * sin(a + 0.4)))


def _run_life(u, ch):
    """The even rolling pace: both feet of a side together, the barrel thrown wide to the side that is down, the head low and steady."""
    a = tau * u
    ch.add('hips', (0.06 * sin(a), -0.02 + 0.02 * cos(2 * a), 0.0))
    ch.add('hips_rot', (2.0, 2.0 * sin(a), -6.0 * sin(a)))
    ch.add('spine', (0.0, -1.0 * sin(a), 2.0 * sin(a)))
    ch.add('chest', (2.0, -2.0 * sin(a), 3.0 * sin(a)))
    ch.add('neck', (6.0, 0.0, -2.0 * sin(a)))
    ch.add('head', (4.0 + 2.0 * cos(2 * a), 0.0, 0.0))
    ch.add('jaw', (8.0, 0.0, 0.0))


walk = gait('walk', 60, 0.76, 0.68, {'footL': 0.0, 'handL': 0.25, 'footR': 0.5, 'handR': 0.75}, (0.08, 0.07), _walk_life)
run = gait('run', 24, 1.15, 0.46, {'footL': 0.0, 'handL': 0.02, 'footR': 0.5, 'handR': 0.52}, (0.12, 0.1), _run_life, fold=(55.0, 40.0))


def turn(sk, mod):
    """Round on the spot to its left on its inside front pad (the sheet): the left forepad bears it nine tenths of the cycle and is
    only shuffled round, low and quick, while the other three step round it; a cycle turns it 0.42 rad; the game runs it backward for
    a turn to the right (the right forepad then the one it turns on)."""
    frames, angle = 64, 0.42
    b = mod.base(sk)
    c = Clip('turn', frames, loop=True, stride=angle, base=b)
    phases = {'footR': 0.0, 'handR': 0.25, 'footL': 0.5, 'handL': 0.8}
    duties = {'footR': 0.68, 'handR': 0.68, 'footL': 0.68, 'handL': 0.9}
    lifts = {'footR': 0.07, 'handR': 0.07, 'footL': 0.07, 'handL': 0.02}

    def limbs(f, ch):
        u = f / frames
        for limb, ph in phases.items():
            duty = duties[limb]
            ang, dy, sw = step(u - ph, duty, angle * duty / 2, 1.0)
            p = np.asarray(b[limb], float)
            q = np.array([p[0] * cos(ang) + p[2] * sin(ang), p[1], -p[0] * sin(ang) + p[2] * cos(ang)])  # the ground turns under it
            ch[limb] = q + [0.0, lifts[limb] * dy, 0.0]
            fold = 8.0 if limb == 'handL' else 25.0
            ch[limb + '_rot'] = (fold * sin(pi * sw) * (1.0 if limb.startswith('foot') else -1.0), np.degrees(ang), 0.0)
        a = tau * u
        ch.add('hips', (0.0, 0.006 * cos(2 * a), 0.0))
        ch.add('hips_rot', (0.0, 0.0, -2.0 * sin(a)))
        ch.add('neck', (0.0, 8.0, 0.0))
        ch.add('head', (0.0, 10.0, 0.0))  # it looks where it turns
    c.layer(limbs)
    c.mark(**{limb: int(round(ph * frames)) % frames for limb, ph in phases.items()})
    return c


def reachable(mod, sk):
    """A clip's layer that keeps each knee and hock it sets within its leg's length of the shoulder or hip that carries it, on every
    frame (a body thrown at a point, a body rolled on its side): met as near as the leg can."""
    lim = mod.limbs(sk)

    def layer(f, ch):
        from keykit import Channels
        trial = Channels({k: np.asarray(v, float) for k, v in ch.items()})
        rot, pos, _ = mod.solve(sk, trial)
        _, wp = sk.world(rot, pos)
        for s in 'LR':
            for target, upper, lower in (('hand' + s, 'arm' + s, 'fore' + s), ('foot' + s, 'thigh' + s, 'shin' + s)):
                root = wp[sk.index(upper)]
                most = 0.985 * (lim.length[upper] + lim.length[lower])
                t = np.asarray(ch.v(target), float)
                d = t - root
                n = float(np.linalg.norm(d))
                if n > most:
                    ch[target] = root + d * (most / n)
    return layer


def _flinch(name, frames, peak, **at_peak):
    """A wound's flinch from one side: out of the carried pose to `at_peak` by frame `peak` and back, the feet kept where they stand."""
    def make(sk, mod):
        c = Clip(name, frames, base=mod.base(sk))
        at = lambda k, share: np.asarray(c.base.get(k, 0.0), float) + share * np.asarray(at_peak[k], float)  # noqa: E731
        c.key(0, **{k: at(k, 0.0) for k in at_peak})
        c.key(peak, ease='out', **{k: at(k, 1.0) for k in at_peak})
        c.key(int(peak + (frames - peak) * 0.45), ease='smooth', **{k: at(k, -0.22) for k in at_peak})
        c.key(frames, ease='smooth', **{k: at(k, 0.0) for k in at_peak})
        for limb in CONTACTS:
            c.plant(limb, 0, frames)
        return c
    return make


hurt_front = _flinch('hurt_front', 26, 6, hips=(0.0, 0.0, -0.04), hips_rot=(-3, 0, 0), chest=(-4, 0, 0), neck=(-8, 0, 0), head=(-10, 0, 3), jaw=(10, 0, 0))
hurt_back = _flinch('hurt_back', 26, 6, hips=(0.0, -0.02, 0.04), hips_rot=(4, 0, 0), spine=(3, 0, 0), chest=(2, 0, 0), head=(6, 0, 0), jaw=(6, 0, 0))
hurt_left = _flinch('hurt_left', 26, 6, hips=(-0.04, -0.01, 0.0), hips_rot=(0, -3, -3), chest=(0, -4, -3), neck=(0, -8, 0), head=(-4, -10, -5), jaw=(8, 0, 0))
hurt_right = _flinch('hurt_right', 26, 6, hips=(0.04, -0.01, 0.0), hips_rot=(0, 3, 3), chest=(0, 4, 3), neck=(0, 8, 0), head=(-4, 10, 5), jaw=(8, 0, 0))


def clips(sk, mod):
    import gyaa_yothn_blows as blows
    import gyaa_yothn_fall as fall
    carried = [idle(sk, mod), walk(sk, mod), run(sk, mod), turn(sk, mod)]
    carried += [make(sk, mod) for make in (hurt_front, hurt_back, hurt_left, hurt_right)]
    return carried + [make(sk, mod).layer(reachable(mod, sk)) for make in (*fall.made(), *blows.made())]
