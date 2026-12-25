"""
The wamp's clips (docs/creature_models/wamp.md). The tale gives web feet, dead cities and the graveyards; the sheet asks for short
frog-hops with scuttles between them, the webs slapping, a throat that pulses, two legs at a time that lift and settle, and a turn that
is a ripple of the legs. So it goes at a walk in a quick low scuttle, the lift of a web running up each side from the hindmost leg to
the foremost, the trunk swaying over it; and at a run in frog-hops: all eight legs gather under it and spring, the webs stream behind it
in the air, reach out and come down flat front to back, and the belly goes on down after them. Its blows are wamp_blows.py, its stagger
and its fall wamp_fall.py. All of the staging is invented to fit, and listed in the sheet.

A web never moves as a plate: it peels off the ground heel first, cups as it lifts, opens again before it lands, and slaps down flat
(`swung`, `flown`). Channels are wamp_solve.py's.
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

import numpy as np

import motion
from keykit import Clip

import wamp_legs as legs

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['wamp']
SIDES = legs.SIDES
TRUNK = ('hips', 'hips_rot', 'spine', 'chest', 'head', 'snout', 'throat')
SWELLS = ('throat', 'chest', 'spine', 'hips')
ONE = np.array([1.0, 1.0, 1.0])
WAVE = {'L3': 0.0, 'L2': 0.2, 'L1': 0.4, 'L': 0.6, 'R3': 0.5, 'R2': 0.7, 'R1': 0.9, 'R': 0.1}  # when each web lands, of a cycle: up each side


def hermite(s, p0, p1, m0, m1):
    s2, s3 = s * s, s * s * s
    return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * m1


def smooth(lo, hi, v):
    t = min(1.0, max(0.0, (v - lo) / (hi - lo)))
    return t * t * (3 - 2 * t)


def bump(v, lo, hi):
    """Nought outside [lo, hi], up to one and down again inside it, eased."""
    return sin(pi * smooth(lo, hi, v)) if lo < v < hi else 0.0


def rest(b):
    """Every channel its clips key, as it is carried: a one-shot's first key and its last."""
    out = {k: (0.0, 0.0, 0.0) for k in TRUNK}
    out['jaw'] = b['jaw']
    for s in SIDES:
        out['foot' + s] = b['foot' + s]
        out['foot' + s + '_rot'] = (0.0, 0.0, 0.0)
        out['knee' + s] = (0.0, 0.0, 0.0)
        for k in ('loose', 'cup', 'fan'):
            out[k + s] = (0.0,)
    for n in SWELLS:
        out['scale_' + n] = ONE
    return {k: np.asarray(v, float) for k, v in out.items()}


def swell(ch, bone, v):
    """A bone's own swell, more by `v` along each axis."""
    ch['scale_' + bone] = np.asarray(ch.get('scale_' + bone, ONE), float) + np.asarray(v, float)


def breath(ch, air, gulp=0.0):
    """The flanks filled (`air` -1..1) and the loose throat pumped (`gulp` 0..1)."""
    swell(ch, 'spine', (0.055 * air, 0.045 * air, 0.0))
    swell(ch, 'chest', (0.030 * air, 0.030 * air, 0.0))
    swell(ch, 'hips', (0.035 * air, 0.030 * air, 0.0))
    swell(ch, 'throat', (0.12 * gulp, 0.30 * gulp, 0.10 * gulp))
    ch.add('throat', (2.5 * gulp, 0.0, 0.0))


def swung(ch, s, side, k=1.0):
    """A web on its short way through the air, at `s` of it: it peels off heel first, cups, opens and slaps down flat."""
    if not 0.0 < s < 1.0:
        return
    ch.add('foot' + side + '_rot', (k * (34.0 * bump(s, 0.0, 0.66) - 13.0 * bump(s, 0.55, 1.0)), 0.0, 0.0))
    ch.add('cup' + side, (k * (38.0 * bump(s, 0.04, 0.72) - 9.0 * bump(s, 0.62, 1.0)),))
    ch.add('fan' + side, (k * (-15.0 * bump(s, 0.02, 0.62) + 9.0 * bump(s, 0.60, 1.0)),))
    ch.add('loose' + side, (0.5 * bump(s, 0.0, 1.0),))


def flown(ch, s, side, k=1.0):
    """A web on a long flight, at `s` of it: it streams out behind its shin, its toes trailing, then is flung open ahead and lands flat."""
    if not 0.0 < s < 1.0:
        return
    held = smooth(0.0, 0.22, s) * smooth(1.0, 0.74, s)
    ch.add('foot' + side + '_rot', (k * (46.0 * bump(s, 0.0, 0.74) - 16.0 * bump(s, 0.60, 1.0)), 0.0, 0.0))
    ch.add('cup' + side, (k * (24.0 * bump(s, 0.0, 0.62) - 11.0 * bump(s, 0.58, 1.0)),))
    ch.add('fan' + side, (k * (-9.0 * bump(s, 0.0, 0.50) + 15.0 * bump(s, 0.50, 1.0)),))
    ch.add('loose' + side, (0.85 * held,))


def landed(ch, t, side, k=1.0):
    """A web just come down, `t` (0..1) of the while it takes to settle: pressed wide by the weight, then easing."""
    if 0.0 <= t < 1.0:
        ch.add('fan' + side, (7.0 * k * (1.0 - smooth(0.0, 1.0, t)) * smooth(-0.02, 0.18, t),))


def step(u, duty, half, lift):
    """A foot through one cycle at phase `u`: planted for `duty` of it, carried back `2 * half` by the ground, then swung forward:
    (along, up, how far through its swing, how far through its stance)."""
    u %= 1.0
    if u < duty:
        return half - 2 * half * u / duty, 0.0, 0.0, u / duty
    s = (u - duty) / (1 - duty)
    speed = max(-2 * half / duty * (1 - duty), -2 * half)
    return hermite(s, -half, half, speed, speed), lift * sin(pi * s) ** 1.2, s, 1.0


def envelope(f, n, edge=9):
    """A one-shot's life faded in over its first `edge` frames and out over its last, where it meets the carried pose."""
    return smooth(0.0, 1.0, f / edge) * smooth(0.0, 1.0, (n - f) / edge)


def alive(n, amp=1.0, seed=0.0, beat=26.0):
    """A one-shot's layer: what never rests in it: the flanks breathing, the throat pumping, the snout and the toes twitching."""
    def layer(f, ch):
        e = amp * envelope(f, n)
        t = f / beat
        gulp = max(0.0, sin(tau * t + seed)) ** 1.5
        breath(ch, 0.8 * e * sin(tau * t / 2.3 + seed + 0.6), 0.8 * e * gulp)
        ch.add('snout', (e * 2.0 * sin(tau * t * 1.7 + seed), e * 1.2 * sin(tau * t * 0.9 + seed), 0.0))
        ch.add('hips', (0.0, 0.0025 * e * sin(tau * t / 2.3 + seed + 0.6), 0.0))
        for k, s in enumerate(SIDES):  # (only up: a planted web's toes tap, they never press it off the ground)
            a = max(0.0, sin(tau * t * 0.7 + 1.9 * k + seed)) ** 6
            ch.add('rip' + s, (-7.0 * e * a, -4.0 * e * a * (k % 2), -7.0 * e * max(0.0, sin(tau * t * 0.6 + 2.7 * k + seed)) ** 6))
    return layer


LIFTS = ((14, 58, ('L1', 'R2')), (88, 134, ('R', 'L3')), (170, 214, ('L', 'R1')), (246, 294, ('L2', 'R3')))  # idle: which two, from when to when


def idle(sk, mod):
    """It squats slung between its legs and breathes, its throat pumping. Two legs at a time, one a side, peel off the ground, cup,
    feel about and settle a little otherwise, the trunk leaning off them onto the rest; the head peers one way and the other in a toad's
    starts, holding still in between but for the breath, and the snout sniffs."""
    n = 320
    b = mod.base(sk)
    c = Clip('idle', n, loop=True, base=b)
    look = ((0, (0, 0, 0)), (22, (1, -3, 0)), (30, (-3, -17, -4)), (74, (-2, -15, -3)), (84, (4, -4, 1)), (128, (6, -2, 2)),
            (138, (-4, 13, 3)), (176, (-6, 16, 4)), (186, (2, 21, 5)), (226, (3, 18, 4)), (238, (-5, 3, 0)), (282, (-7, -1, -1)), (292, (2, 2, 0)))
    for f, v in look:
        c.key(f, ease='smooth', head=v)
        c.key(f, ease='smooth', chest=(0.25 * v[0], 0.30 * v[1], 0.4 * v[2]))

    def life(f, ch):
        u = (f / n) % 1.0
        air = motion.wander(u, 4, 0.7)
        gulp = max(0.0, motion.wander(u, 11, 1.9)) ** 1.5
        breath(ch, air, gulp)
        ch.add('hips', (0.006 * sin(tau * u + 0.8), 0.004 * air, 0.005 * sin(2 * tau * u)))
        ch.add('hips_rot', (0.8 * sin(tau * u), 1.2 * sin(tau * u + 1.0), 1.0 * sin(2 * tau * u + 0.4)))
        ch.add('spine', (0.7 * air, 0.0, 0.6 * sin(tau * u)))
        ch.add('jaw', (1.6 * gulp, 0.0, 0.0))
        ch.add('snout', (1.6 * motion.wander(u, 17, 0.3) * max(0.0, motion.wander(u, 3, 2.2)), 1.5 * motion.wander(u, 9, 1.0), 0.0))
        for k, s in enumerate(SIDES):  # (the toes of a planted web tap now and then)
            ch.add('rip' + s, (-8.0 * max(0.0, sin(tau * (3 * u + 0.13 * k))) ** 10, 0.0, -8.0 * max(0.0, sin(tau * (2 * u + 0.37 * k))) ** 10))
        for a, z, two in LIFTS:
            s = (f - a) / (z - a)
            if 0.0 < s < 1.0:
                up = bump(s, 0.0, 1.0)
                lean = np.zeros(3)
                for side in two:
                    o = legs.sign(side)
                    ch.add('foot' + side, (o * 0.030 * bump(s, 0.15, 0.95), 0.075 * up, 0.035 * sin(tau * smooth(0.1, 0.9, s)) * up))
                    swung(ch, s, side, 1.1)
                    ch.add('rip' + side, (9.0 * up * sin(tau * 3.0 * s), 9.0 * up * sin(tau * 3.0 * s - 0.9), 9.0 * up * sin(tau * 3.0 * s - 1.8)))
                    lean -= b['foot' + side] * [0.035, 0.0, 0.035]
                ch.add('hips', lean * up + [0.0, -0.005 * up, 0.0])
                ch.add('hips_rot', (12.0 * lean[2] * up, 0.0, 60.0 * lean[0] * up))
    c.layer(life)
    for a, z, two in LIFTS:
        for side in two:
            c.plant('foot' + side, z + 1 if z + 1 < n else 0, n)
    return c


def walk(sk, mod):
    """The scuttle: a web lifted, cupped and slapped down, one after another up each side from the hindmost to the foremost, the two
    sides half a cycle apart; the trunk low, swaying toward the side that bears it and twisting along its length, the head held on what
    it goes to and nodding a little after each half of the ripple."""
    frames, stride, duty = 22, 0.44, 0.56
    b = mod.base(sk)
    c = Clip('walk', frames, loop=True, stride=stride, base=b)
    half = stride * duty / 2

    def ripple(f, ch):
        u = (f / frames) % 1.0
        a = tau * u
        for s, ph in WAVE.items():
            along, up, sw, st = step(u - ph, duty, half, 0.070 if legs.pair(s) in (0, 3) else 0.062)
            ch.add('foot' + s, (legs.sign(s) * 0.018 * bump(sw, 0.0, 1.0), up, along))
            swung(ch, sw, s, 0.95)
            landed(ch, st / 0.45, s)
        ch.add('hips', (0.010 * sin(a + 0.4), -0.016 + 0.007 * cos(2 * a + 0.5), 0.004 * sin(2 * a)))
        ch.add('hips_rot', (1.4 * sin(2 * a + 0.9), 3.6 * sin(a), 2.6 * sin(a + 0.9)))
        ch.add('spine', (1.0 * sin(2 * a + 0.3), -3.4 * sin(a - 0.4), 0.8 * sin(a)))
        ch.add('chest', (1.2 * sin(2 * a - 0.4), -3.6 * sin(a - 0.8), -1.2 * sin(a + 0.2)))
        ch.add('head', (2.0 * sin(2 * a - 1.2) - 1.0, 3.2 * sin(a - 0.5), -1.6 * sin(a - 0.3)))
        ch.add('jaw', (1.2 * max(0.0, sin(2 * a - 1.6)), 0.0, 0.0))
        breath(ch, 0.5 * sin(2 * a), 0.7 * max(0.0, sin(2 * a - 1.4)))
    c.layer(ripple)
    for s, ph in WAVE.items():
        c.mark(**{'foot' + s: round(ph * frames) % frames})
        c.plant('foot' + s, round(ph * frames) + 1, int((ph + duty) * frames) - 1)
    return c


HOP_LAND = (0.0, 0.035, 0.075, 0.125)  # when each pair of webs comes down, of a hop
HOP_LEAVE = (0.300, 0.335, 0.370, 0.420)  # and when it leaves the ground, the hindmost last
HOP_AHEAD = (0.27, 0.24, 0.20, 0.16)  # how far ahead of its rest it lands


def run(sk, mod):
    """The frog-hops: the webs come down flat front to back and the belly goes on down after them, all eight legs folding; the trunk
    hunches over them, then is sprung up and out, the hind webs pushing last; in the air the legs stream behind it, then are flung out
    ahead, every web spread, for the next."""
    frames, stride = 24, 1.6
    b = mod.base(sk)
    c = Clip('run', frames, loop=True, stride=stride, base=b)
    trunk = (  # of a hop: its height, its surge, its pitch (nose down more), its hunch, its head's pitch, its jaw
        (0.00, 0.030, 0.000, 9.0, 2.0, -5.0, 0.0), (0.10, -0.060, 0.020, 7.0, 7.0, 1.0, 3.0), (0.20, -0.082, 0.028, 1.0, 9.0, 5.0, 1.0),
        (0.32, -0.035, 0.010, -8.0, 3.0, 2.0, 0.0), (0.44, 0.075, -0.020, -14.0, -6.0, -4.0, 0.0), (0.58, 0.165, -0.022, -9.0, -5.0, -3.0, 1.5),
        (0.72, 0.185, -0.010, 0.0, -1.0, -1.0, 1.0), (0.86, 0.120, 0.000, 7.0, 2.0, -5.0, 0.0),
    )
    for u, y, z, pitch, hunch, head, jaw in trunk:
        c.key(u * frames, hips=(0.0, y, z), hips_rot=(pitch, 0.0, 0.0), spine=(0.6 * hunch, 0.0, 0.0), chest=(0.5 * hunch, 0.0, 0.0),
              head=(head - 0.35 * pitch - 0.8 * hunch, 0.0, 0.0), jaw=np.asarray(b['jaw']) + [jaw, 0.0, 0.0])

    def hop(f, ch):
        u = (f / frames) % 1.0
        a = tau * u
        for s in SIDES:
            k = legs.pair(s)
            late = 0.018 if s[0] == 'R' else 0.0  # (the right side a breath after the left: never one stamp)
            land, leave = HOP_LAND[k] + late, HOP_LEAVE[k] + late
            v = (u - land) % 1.0
            stand = leave - land
            if v < stand:
                along, up, sw = HOP_AHEAD[k] - stride * v, 0.0, 0.0
                landed(ch, v / (0.6 * stand), s, 1.4)
            else:
                sw = (v - stand) / (1.0 - stand)
                back = HOP_AHEAD[k] - stride * stand
                along = hermite(sw, back, HOP_AHEAD[k], -0.34, -0.42)
                up = (0.150 + 0.018 * k) * sin(pi * sw) ** 0.9
            o = legs.sign(s)
            ch.add('foot' + s, (o * (0.05 * bump(sw, 0.35, 1.0) - 0.045 * bump(sw, 0.0, 0.5)), up, along))
            flown(ch, sw, s)
        ch.add('hips_rot', (0.0, 1.6 * sin(a + 0.5), 2.2 * sin(a + 1.4)))
        ch.add('spine', (0.0, -1.4 * sin(a), 0.0))
        ch.add('head', (0.0, 1.4 * sin(a - 0.6), -1.6 * sin(a + 0.6)))
        flop = bump(u, 0.02, 0.36)
        breath(ch, 0.9 * flop - 0.7 * bump(u, 0.36, 0.95), flop)  # (the belly spreads as it comes down, and is drawn thin in the air)
        ch.add('throat', (7.0 * flop - 6.0 * bump(u, 0.40, 0.95), 0.0, 0.0))
    c.layer(hop)
    for s in SIDES:
        k = legs.pair(s)
        late = 0.018 if s[0] == 'R' else 0.0
        if k in (0, 3):
            c.mark(**{'foot' + s: round((HOP_LAND[k] + late) * frames)})
        c.plant('foot' + s, int((HOP_LAND[k] + late) * frames) + 1, int((HOP_LEAVE[k] + late) * frames))
    return c


def turn(sk, mod):
    """Round on the spot to its left (the sheet: a ripple of the legs): the webs lifted and set down round, one after another up each
    side, the head looking where it goes and the trunk drawn after it; a cycle turns it 0.8 rad; the game runs it backward for a turn to
    the right."""
    frames, angle, duty = 30, 0.8, 0.58
    b = mod.base(sk)
    c = Clip('turn', frames, loop=True, stride=angle, base=b)
    half = angle * duty / 2

    def ripple(f, ch):
        u = (f / frames) % 1.0
        a = tau * u
        for s, ph in WAVE.items():
            ang, up, sw, st = step(u - ph, duty, half, 0.065)
            p = np.asarray(b['foot' + s], float)
            ch['foot' + s] = np.array([p[0] * cos(ang) + p[2] * sin(ang), p[1] + up, -p[0] * sin(ang) + p[2] * cos(ang)])  # (the ground turns under it)
            ch.add('foot' + s + '_rot', (0.0, np.degrees(ang), 0.0))
            swung(ch, sw, s, 0.9)
            landed(ch, st / 0.45, s)
        ch.add('hips', (0.007 * sin(a), -0.012 + 0.006 * cos(2 * a), 0.0))
        ch.add('hips_rot', (1.0 * sin(2 * a), -2.0, 2.4 * sin(a + 0.6)))
        ch.add('spine', (0.8 * sin(2 * a), 3.0 + 1.0 * sin(a), 0.0))
        ch.add('chest', (0.0, 5.0 + 1.4 * sin(a - 0.5), -0.8 * sin(a)))
        ch.add('head', (1.5 * sin(2 * a - 0.8), 11.0 + 2.0 * sin(a - 1.0), 2.5))
        breath(ch, 0.5 * sin(2 * a), 0.6 * max(0.0, sin(2 * a - 1.0)))
    c.layer(ripple)
    for s, ph in WAVE.items():
        c.mark(**{'foot' + s: round(ph * frames) % frames})
    return c


def _flinch(name, frames, peak, jerked, seed, **at_peak):
    """A wound's flinch: out of the carried pose to `at_peak` by frame `peak`, past rest on the way back and settling; the webs named in
    `jerked` {leg: the way it is snatched} fly up off the ground, cupped, and slap down again, the rest hold their ground."""
    def make(sk, mod):
        c = Clip(name, frames, base=mod.base(sk))
        r = rest(c.base)
        at = lambda share: {k: r[k] + share * np.asarray(v, float) for k, v in at_peak.items()}  # noqa: E731
        c.key(0, **at(0.0))
        c.key(peak, ease='out', **at(1.0))
        c.key(int(peak + (frames - peak) * 0.42), ease='smooth', **at(-0.22))
        c.key(int(peak + (frames - peak) * 0.72), ease='smooth', **at(0.07))
        c.key(frames, ease='smooth', **at(0.0))

        def snatch(f, ch):
            for i, (side, way) in enumerate(jerked.items()):
                s = (f - 0.5 * i) / (frames * 0.62)
                if 0.0 < s < 1.0:
                    e = bump(s ** 0.62, 0.0, 1.0)  # (up at once, down slower)
                    ch.add('foot' + side, e * np.asarray(way, float))
                    swung(ch, s ** 0.75, side, 1.25)
        c.layer(snatch)
        c.layer(alive(frames, 1.3, seed, beat=15.0))
        for s in SIDES:
            if s not in jerked:
                c.plant('foot' + s, 0, frames)
        return c
    return make


hurt_front = _flinch('hurt_front', 26, 5, {'L': (0.02, 0.13, -0.07), 'R': (-0.03, 0.16, -0.06)}, 0.3, hips=(0.0, 0.01, -0.075), hips_rot=(-9, 2, 3),
                     spine=(-4, 0, 0), chest=(-6, 0, 2), head=(-13, 5, 7), jaw=(20, 0, 0), throat=(6, 0, 0))
hurt_back = _flinch('hurt_back', 26, 5, {'R3': (-0.02, 0.13, 0.08), 'L3': (0.03, 0.10, 0.09)}, 1.1, hips=(0.0, -0.035, 0.065), hips_rot=(-7, -3, -2),
                    spine=(6, 0, 0), chest=(5, 0, 0), head=(-12, -5, -4), jaw=(14, 0, 0))
hurt_left = _flinch('hurt_left', 26, 5, {'L1': (-0.05, 0.14, 0.02), 'L2': (-0.04, 0.12, -0.02)}, 2.0, hips=(-0.065, -0.012, 0.0), hips_rot=(0, 3, 8),
                    spine=(0, 5, 3), chest=(0, 7, 3), head=(-5, 15, 7), jaw=(15, 0, 0))
hurt_right = _flinch('hurt_right', 26, 5, {'R1': (0.04, 0.12, 0.01), 'R2': (0.05, 0.14, -0.02)}, 3.1, hips=(0.065, -0.016, 0.0), hips_rot=(1, -3, -8),
                     spine=(0, -5, -3), chest=(0, -7, -3), head=(-7, -14, -6), jaw=(17, 0, 0))


def clips(sk, mod):
    import wamp_blows as blows
    import wamp_fall as fall
    makers = (idle, walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right, *fall.made(), *blows.made())
    return [make(sk, mod) for make in makers]
