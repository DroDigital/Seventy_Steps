"""
The zoog's clips (docs/creature_models/zoog.md). The tale gives "small, slippery brown outlines", the eyes seen first, a furtive and
quick people of burrows and hollow trees; the sheet asks for a low four-limbed scuttle, a peering rest (the head turned in short
jerks, the crest trembling), a turn that is a scuttle, and a creature that stands on its hind legs to strike. So it walks in a quick
diagonal trot, the long arms reaching and the short hind legs tucked under the haunch, and hurries in a frog's bound, the hind pair
together and the hands landing one after the other. Its blows are zoog_blows.py, its stagger and its fall zoog_fall.py. All of the
staging is invented to fit, and listed in the sheet.

Channels are jointed.py's: `handL` and `handR` the wrists over the splayed hands, `footL` and `footR` the ankles under the haunch; the
carried pose is the module's base. The body has no lids, so the sheet's slow blink is a slow dip of the head and the crest laid flat.
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

import numpy as np

from keykit import Clip

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['zoog']
CONTACTS = ('handL', 'handR', 'footL', 'footR')
TRUNK = ('hips', 'hips_rot', 'spine', 'chest', 'neck', 'head', 'jaw', 'throat', 'crest')
HAND_BACK = 0.03  # a gait's hands step about a place this much behind where they lie at rest: the long arm is near straight as made


def hermite(s, p0, p1, m0, m1):
    s2, s3 = s * s, s * s * s
    return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * m1


def step(u, duty, half, lift):
    """A limb through one cycle at phase u: planted for `duty` of it, carried back `2 * half` by the ground, then swung forward: (along,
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
    for limb in CONTACTS:
        out[limb] = b[limb]
        out[limb + '_rot'] = (0.0, 0.0, 0.0)
    for s in 'LR':
        out['clav' + s] = (0.0, 0.0, 0.0)
        out['elbow' + s] = b['elbow' + s]
        out['knee' + s] = b['knee' + s]
    return {k: np.asarray(v, float) for k, v in out.items()}


def jerks(u, stops, quick=0.014):
    """A look held and then snapped to the next: `stops` [(from u, value)], each reached over `quick` of the loop with a little
    overshoot, round the loop."""
    vals = [np.asarray(v, float) for _, v in stops]
    at = [s for s, _ in stops]
    i = max(k for k in range(len(at)) if at[k] <= u) if u >= at[0] else len(at) - 1
    prev = vals[i - 1]
    t = ((u - at[i]) % 1.0) / quick
    if t >= 1.6:
        return vals[i]
    if t < 1.0:
        e = 1 - (1 - t) ** 3
        return prev + (vals[i] - prev) * (e * 1.08)
    return vals[i] + (vals[i] - prev) * 0.08 * (1 - (t - 1.0) / 0.6)


LOOKS = [(0.0, (0, 0, 0)), (0.12, (-6, 16, 4)), (0.21, (-4, 26, 6)), (0.33, (2, -4, 0)), (0.44, (-8, -22, -5)), (0.52, (-12, -14, -3)),
         (0.66, (4, 8, 2)), (0.78, (-3, 30, 5)), (0.86, (0, 6, 0))]  # where it peers: (pitch, yaw, roll) of the head, held between


def idle(sk, mod):
    """It crouches and peers: the head turned in short jerks and held, the crest trembling, the throat working with its quick breath;
    twice a loop the head dips slowly and the crest lies flat a moment (the sheet's slow blink: the body has no lids); the weight
    shifts a little from hand to hand."""
    n = 300
    b = mod.base(sk)
    c = Clip('idle', n, loop=True, base=b)

    def life(f, ch):
        u = (f / n) % 1.0
        a = tau * u
        look = jerks(u, LOOKS)
        lag = jerks((u - 2.0 / n) % 1.0, LOOKS)  # the neck leads the head by two frames
        blink = sum(max(0.0, sin(pi * (u - s) / 0.07)) ** 2 for s in (0.27, 0.71) if s < u < s + 0.07)
        breath = sin(tau * 14 * u)
        ch.add('hips', (0.004 * sin(a), 0.003 * breath, 0.0))
        ch.add('hips_rot', (0.0, 1.0 * sin(a), -1.0 * sin(a)))
        ch.add('spine', (-0.8 * breath, 0.0, 0.0))
        ch.add('chest', (-0.6 * breath, -1.0 * sin(a), 0.8 * sin(a)))
        ch.add('neck', 0.4 * lag * np.array([1.0, 1.0, 0.5]))
        ch.add('head', 0.6 * look + np.array([7.0 * blink, 0.0, 0.0]))
        ch.add('throat', (3.0 + 3.0 * breath, 0.0, 0.0))  # the pale throat working
        ch.add('jaw', (0.6 + 0.6 * breath, 0.0, 0.0))
        ch.add('crest', (14.0 * blink - 3.0 + 1.6 * sin(tau * 37 * u) * (1 - blink), 0.0, 1.2 * sin(tau * 29 * u)))  # it trembles
        for s, m in (('L', 1.0), ('R', -1.0)):
            ch.add('clav' + s, (0.0, 0.0, -1.0 * m * sin(a)))
    c.layer(life)
    for limb in CONTACTS:
        c.plant(limb, 0, n)
    return c


def gait(name, frames, stride, duty, phases, lifts, life, fold=(35.0, 25.0), back=HAND_BACK, knee=None):
    """Four limbs through a cycle: `phases` when each lands, `lifts` how high the hands and the feet swing; `life` the trunk's;
    `knee`, the way the left knee points through it if not as carried (the right's mirrored)."""
    def make(sk, mod):
        b = mod.base(sk)
        c = Clip(name, frames, loop=True, stride=stride, base=b)
        half = stride * duty / 2

        def limbs(f, ch):
            u = (f / frames) % 1.0
            for s in 'LR':
                for limb, lift, bend in (('hand', lifts[0], fold[0]), ('foot', lifts[1], fold[1])):
                    dz, dy, sw = step(u - phases[limb + s], duty, half, lift)
                    ch[limb + s] = np.asarray(b[limb + s], float) + [0.0, dy, dz - (back if limb == 'hand' else 0.0)]
                    ch[limb + s + '_rot'] = (bend * sin(pi * sw) ** 1.5, 0.0, 0.0)  # the fingers and toes droop as they are carried
                if knee is not None:
                    ch['knee' + s] = np.asarray(knee, float) * ([1.0, 1.0, 1.0] if s == 'L' else [-1.0, 1.0, 1.0])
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
    """The scuttle: the body low and bobbing twice a step, rolled toward the hand that bears; the head held level against it and
    turned a little to each side, the crest laid half down."""
    a = tau * u
    ch.add('hips', (0.008 * sin(a), -0.012 + 0.006 * cos(2 * a), 0.0))
    ch.add('hips_rot', (2.0, 3.0 * sin(a), -2.5 * sin(a)))
    ch.add('spine', (0.0, -2.0 * sin(a), 1.5 * sin(a)))
    ch.add('chest', (1.0 * cos(2 * a), -2.0 * sin(a), 2.0 * sin(a)))
    ch.add('neck', (-1.5 * cos(2 * a + 0.5), 2.5 * sin(a), -1.0 * sin(a)))
    ch.add('head', (-2.0 * cos(2 * a + 0.9) - 2.0, 2.0 * sin(a + 0.4), -1.5 * sin(a)))
    ch.add('crest', (6.0 + 1.0 * sin(2 * a), 0.0, 0.0))
    ch.add('throat', (3.0 + 2.0 * cos(2 * a), 0.0, 0.0))
    ch.add('clavL', (0.0, 0.0, 3.0 * sin(a + 0.3)))
    ch.add('clavR', (0.0, 0.0, 3.0 * sin(a + 0.3)))


def _run_life(u, ch):
    """The bound: the hind pair push and the body flies stretched, nose up; the hands land one and then the other and the back
    gathers over them, nose down, the haunch drawn under; the head steadier than the body, the crest flat."""
    a = tau * u
    fly = max(0.0, sin(pi * (u - 0.1) / 0.36)) if 0.1 < u < 0.46 else 0.0
    gather = max(0.0, sin(pi * (u - 0.55) / 0.4)) if 0.55 < u < 0.95 else 0.0
    ch.add('hips', (0.0, -0.01 + 0.03 * fly - 0.012 * gather, 0.0))
    ch.add('hips_rot', (-7.0 * fly + 6.0 * gather, 0.0, 0.0))
    ch.add('spine', (-5.0 * fly + 7.0 * gather, 0.0, 0.0))
    ch.add('chest', (-3.0 * fly + 5.0 * gather, 0.0, 0.0))
    ch.add('neck', (5.0 * fly - 5.0 * gather, 0.0, 0.0))
    ch.add('head', (4.0 * fly - 7.0 * gather + 1.5 * sin(2 * a), 0.0, 0.0))
    ch.add('crest', (12.0, 0.0, 0.0))
    ch.add('jaw', (2.0, 0.0, 0.0))
    ch.add('throat', (5.0 * gather, 0.0, 0.0))


walk = gait('walk', 26, 0.3, 0.58, {'handL': 0.0, 'footR': 0.03, 'handR': 0.5, 'footL': 0.53}, (0.05, 0.04), _walk_life)
run = gait('run', 16, 0.8, 0.25, {'footL': 0.0, 'footR': 0.05, 'handL': 0.46, 'handR': 0.53}, (0.07, 0.03), _run_life,
           fold=(45.0, 35.0), back=0.055)


def turn(sk, mod):
    """Round on the spot to its left in a scuttle (the sheet): the diagonal pairs step round in turn, the head looking where it goes
    ahead of the body; a cycle turns it 0.5 rad; the game runs it backward for a turn to the right."""
    frames, angle = 36, 0.5
    b = mod.base(sk)
    c = Clip('turn', frames, loop=True, stride=angle, base=b)
    phases = {'handL': 0.0, 'footR': 0.06, 'handR': 0.5, 'footL': 0.56}
    duty = 0.6

    def limbs(f, ch):
        u = (f / frames) % 1.0
        for limb, ph in phases.items():
            ang, dy, sw = step(u - ph, duty, angle * duty / 2, 1.0)
            p = np.asarray(b[limb], float)
            q = np.array([p[0] * cos(ang) + p[2] * sin(ang), p[1], -p[0] * sin(ang) + p[2] * cos(ang)])  # the ground turns under it
            lift = 0.045 if limb.startswith('hand') else 0.035
            ch[limb] = q + [0.0, lift * dy, 0.0]
            ch[limb + '_rot'] = (25.0 * sin(pi * sw) ** 1.5, np.degrees(ang), 0.0)
        a = tau * u
        ch.add('hips', (0.0, -0.008 + 0.004 * cos(2 * a), 0.0))
        ch.add('hips_rot', (0.0, 0.0, -2.0 * sin(a)))
        ch.add('neck', (0.0, 7.0, 0.0))
        ch.add('head', (-2.0, 12.0 + 2.0 * sin(2 * a), 3.0))  # it looks where it turns
        ch.add('crest', (5.0, 0.0, 0.0))
    c.layer(limbs)
    c.mark(**{limb: int(round(ph * frames)) % frames for limb, ph in phases.items()})
    return c


def reachable(mod, sk):
    """A clip's layer that keeps each wrist and ankle it sets within its limb's length of the shoulder or hip that carries it, on
    every frame (a body thrown at a point, a body rolled on its side): met as near as the limb can."""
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
    """A wound's flinch from one side: out of the carried pose to `at_peak` by frame `peak`, a little past rest on the way back, the
    hands and feet kept where they stand."""
    def make(sk, mod):
        c = Clip(name, frames, base=mod.base(sk))
        at = lambda k, share: np.asarray(c.base.get(k, 0.0), float) + share * np.asarray(at_peak[k], float)  # noqa: E731
        c.key(0, **{k: at(k, 0.0) for k in at_peak})
        c.key(peak, ease='out', **{k: at(k, 1.0) for k in at_peak})
        c.key(int(peak + (frames - peak) * 0.45), ease='smooth', **{k: at(k, -0.2) for k in at_peak})
        c.key(frames, ease='smooth', **{k: at(k, 0.0) for k in at_peak})
        for limb in CONTACTS:
            c.plant(limb, 0, frames)
        return c
    return make


hurt_front = _flinch('hurt_front', 24, 5, hips=(0.0, -0.01, -0.03), hips_rot=(-4, 0, 0), chest=(-5, 0, 0), neck=(-8, 0, 0),
                     head=(-12, 0, 4), jaw=(14, 0, 0), crest=(16, 0, 0), throat=(8, 0, 0))
hurt_back = _flinch('hurt_back', 24, 5, hips=(0.0, -0.015, 0.03), hips_rot=(5, 0, 0), spine=(4, 0, 0), chest=(3, 0, 0), neck=(-4, 0, 0),
                    head=(8, 0, 0), jaw=(10, 0, 0), crest=(16, 0, 0))
hurt_left = _flinch('hurt_left', 24, 5, hips=(-0.03, -0.01, 0.0), hips_rot=(0, -4, -5), chest=(0, -5, -4), neck=(0, -8, 0),
                    head=(-4, -12, -6), jaw=(10, 0, 0), crest=(14, 0, 0))
hurt_right = _flinch('hurt_right', 24, 5, hips=(0.03, -0.01, 0.0), hips_rot=(0, 4, 5), chest=(0, 5, 4), neck=(0, 8, 0),
                     head=(-4, 12, 6), jaw=(10, 0, 0), crest=(14, 0, 0))


def clips(sk, mod):
    import zoog_blows as blows
    import zoog_fall as fall
    carried = [idle(sk, mod), walk(sk, mod), run(sk, mod), turn(sk, mod)]
    carried += [make(sk, mod) for make in (hurt_front, hurt_back, hurt_left, hurt_right)]
    return carried + [make(sk, mod).layer(reachable(mod, sk)) for make in (*fall.made(), *blows.made())]
