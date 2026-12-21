"""
The moon-beast's clips (docs/creature_models/moon_beast.md). The tale gives "great greyish-white slippery things which could expand and
contract at will", a "flopping" gait, and the "curious vibrating mass of short pink tentacles" on the snout; the sheet asks for a trunk
that breathes visibly in and out, feelers that never stop, heavy toad-hops, and a turn of two paw placements. The body Tripo made sits up
on its hind legs with fore limbs that end at the hip (its fore paws reach the ground only in a fall), so it goes upright: both hind paws
push together, it flies a little, flopping, the fore paws thrown up and the feelers trailing, and lands heavily, the trunk jiggling on
over the landing; its turn is two placements of the hind paws. Its blows are moon_beast_blows.py, its stagger and its fall
moon_beast_fall.py. All of the staging is invented to fit, and listed in the sheet.

Channels are jointed.py's: `handL` and `handR` the wrists, `footL` and `footR` the ankles; a paw's `_rot` is its wrist's own bend from
the forearm (moon_beast.solve). `morph_swell` and `morph_shrink` blow the trunk out and draw it in; `morph_pole`, `morph_javelin` and
`morph_flute` put the props away (one: away; the carried pose has all three away).
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

import numpy as np

from keykit import Clip

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['moon_beast']
FEELERS = ('feelC', 'feel0', 'feel1', 'feel2', 'feel3', 'feel4', 'feel5')
TRUNK = ('hips', 'hips_rot', 'spine', 'chest', 'head', 'snout', *FEELERS)
FEET = ('footL', 'footR')


def hermite(s, p0, p1, m0, m1):
    s2, s3 = s * s, s * s * s
    return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * m1


def smooth(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def rest(b):
    """Every channel its clips key, as it is carried: a clip's first key and its last."""
    out = {k: (0.0, 0.0, 0.0) for k in TRUNK}
    for s in 'LR':
        for limb in ('hand', 'foot'):
            out[limb + s] = b[limb + s]
            out[limb + s + '_rot'] = (0.0, 0.0, 0.0)
        out['scap' + s] = (0.0, 0.0, 0.0)
        out['elbow' + s] = b['elbow' + s]
        out['knee' + s] = b['knee' + s]
        out['curl' + s] = (0.0,)
    for m in ('swell', 'shrink', 'pole', 'javelin', 'flute'):
        out['morph_' + m] = b.get('morph_' + m, (0.0,))
    for prop in ('pole', 'javelin', 'flute'):
        out[prop + '_at'] = (0.0, 0.0, 0.0, 0.0)  # (none aimed: moon_beast.solve `_aimed`)
    return {k: np.asarray(v, float) for k, v in out.items()}


def quiver(u, amp=1.0, spread=0.0):
    """The feelers' tremble at phase u of a loop (every rate a whole number a loop, so it closes): each sector of the fan shaken on its
    own quick beat, the tips a little more than the roots; `spread` opens the whole fan (degrees: each sector out from the axis)."""
    out = {}
    for k, name in enumerate(FEELERS):
        a, b, c = 31 + 4 * k, 43 + 3 * k, 57 + 5 * k
        p = 3.5 * sin(tau * a * u + 1.3 * k) + 1.5 * sin(tau * c * u + 0.7 * k)
        y = 3.0 * sin(tau * b * u + 2.1 * k) + 1.2 * sin(tau * (c + 6) * u)
        open_ = np.zeros(3)
        if k:
            ang = 2 * pi * (k - 1) / 6
            open_ = spread * np.array([-sin(ang), cos(ang), 0.0])  # (out from the axis: down for the lower sectors, aside for the side ones)
        out[name] = amp * np.array([p, y, 0.5 * p]) + open_
    out['snout'] = amp * np.array([1.2 * sin(tau * 13 * u), 1.0 * sin(tau * 11 * u + 1.0), 0.0])
    return out


def envelope(f, n, edge=10):
    """A one-shot's life faded in over its first `edge` frames and out over its last: none on its first frame and its last, where it
    meets the carried pose."""
    return smooth(f / edge) * smooth((n - f) / edge)


def alive(n, amp=1.0, spread=0.0, rate=1.0):
    """A one-shot's layer: the feelers trembling under it (faded at its ends)."""
    def layer(f, ch):
        e = envelope(f, n)
        for k, v in quiver(rate * f / 300.0, amp * e, spread * e).items():
            ch.add(k, v)
    return layer


def _breath(u, beats):
    """A slow breath at phase u: in, held full a moment, out, held empty (-1..1)."""
    s = sin(tau * beats * u)
    return np.sign(s) * abs(s) ** 0.6


def idle(sk, mod):
    """It sits up and breathes: the trunk blown out and drawn in four times a loop, held a moment full and empty; the head swings slowly
    and dips the snout as if it smelled the air, the feelers never still; the weight shifts from haunch to haunch and the paws hang and
    curl a little."""
    n = 300
    b = mod.base(sk)
    c = Clip('idle', n, loop=True, base=b)

    def life(f, ch):
        u = (f / n) % 1.0
        a = tau * u
        br = _breath(u, 4)
        sniff = max(0.0, sin(tau * 3 * u - 0.6)) ** 3
        ch.add('morph_swell', (0.55 * max(0.0, br),))
        ch.add('morph_shrink', (0.5 * max(0.0, -br),))
        ch.add('hips', (0.008 * sin(a), 0.004 * br, 0.0))
        ch.add('hips_rot', (0.0, 1.5 * sin(a), -1.2 * sin(a)))
        ch.add('spine', (-1.0 * br, -1.0 * sin(a + 0.4), 0.8 * sin(a + 0.4)))
        ch.add('chest', (-1.5 * br, -2.0 * sin(a + 0.8), 1.0 * sin(a + 0.8)))
        ch.add('head', (4.0 * sniff + 1.5 * sin(2 * a), 9.0 * sin(a + 1.2) + 3.0 * sin(3 * a), 2.0 * sin(a + 1.2)))
        for k, v in quiver(u, 1.0 + 0.6 * sniff, 6.0 * sniff).items():
            ch.add(k, v)
        for s, m in (('L', 1.0), ('R', -1.0)):
            ch.add('scap' + s, (0.0, 0.0, m * (1.5 * br - 1.0 * sin(a))))
            ch.add('hand' + s, (0.01 * m * br, 0.008 * br - 0.006 * m * sin(a), 0.006 * sin(a + m)))
            ch.add('hand' + s + '_rot', (4.0 * sin(2 * a + m), 0.0, 0.0))
            ch.add('curl' + s, (12.0 + 10.0 * sin(2 * a + 1.5 * m),))
    c.layer(life)
    c.plant('footL', 0, n)
    c.plant('footR', 0, n)
    return c


def hop(name, frames, stride, duty, lift, crouch, life):
    """Both hind paws together through a hop: planted for `duty` of the cycle (the ground carrying them back), then thrown forward
    through the air `lift` high; the hips crouch `crouch` before the push and on the landing, rise in the flight, and ride over the paws
    (ahead of them as they push, behind as they land), so the short legs keep their reach; `life` the trunk's."""
    def make(sk, mod):
        b = mod.base(sk)
        c = Clip(name, frames, loop=True, stride=stride, base=b)
        half = stride * duty / 2

        def limbs(f, ch):
            u = (f / frames) % 1.0
            if u < duty:
                along, up, sw = half - 2 * half * u / duty, 0.0, 0.0
            else:
                s = (u - duty) / (1 - duty)
                speed = -2 * half / duty * (1 - duty)
                along, up, sw = hermite(s, -half, half, speed, speed), lift * sin(pi * s) ** 1.3, s
            for s_ in 'LR':
                ch['foot' + s_] = np.asarray(b['foot' + s_], float) + [0.0, up, along]
                ch['foot' + s_ + '_rot'] = (25.0 * sin(pi * sw) ** 1.5 * (1 - sw), 0.0, 0.0)  # the toes trail as they leave
            push = sin(pi * (u - (duty - 0.3)) / 0.3) ** 2 if duty - 0.3 < u < duty else 0.0  # gathered to push (eased in: a sine's own start snapped the forearms, 2026-12-21)
            land = max(0.0, sin(pi * u / 0.3)) if u < 0.3 else 0.0  # sunk on the landing
            fly = sin(pi * (u - duty) / (1 - duty)) if u > duty else 0.0
            ch.add('hips', (0.0, -crouch * (0.6 * push + land) + 0.55 * lift * fly, -0.55 * along))
            life(u, ch, push, land, fly)
        c.layer(limbs)
        c.plant('footL', 1, int(duty * frames) - 1)
        c.plant('footR', 1, int(duty * frames) - 1)
        c.mark(footL=0, footR=0)
        return c
    return make


def _hop_life(big):
    def life(u, ch, push, land, fly):
        """The flop: the trunk tipped forward to push and thrown back up in the flight; on the landing the belly goes on down a moment
        after the hips (a swell that jiggles out), the head nods over it and the feelers trail behind every move of the snout."""
        jiggle = sin(tau * 2.2 * u) * max(0.0, 1 - u / 0.45) if u < 0.45 else 0.0
        ch.add('hips_rot', (big * (9.0 * push - 4.0 * fly + 3.0 * land), 0.0, 0.0))
        ch.add('spine', (big * (4.0 * push - 3.0 * fly + 4.0 * land), 0.0, 0.0))
        ch.add('chest', (big * (2.0 * push - 2.0 * fly + 3.0 * land), 0.0, 0.0))
        ch.add('head', (big * (-8.0 * push + 4.0 * fly + 5.0 * land + 2.0 * jiggle), 0.0, 0.0))
        ch.add('morph_swell', (max(0.0, 0.35 * big * jiggle) + 0.15 * land,))
        ch.add('morph_shrink', (max(0.0, -0.35 * big * jiggle),))
        for k, v in quiver(u, 1.0).items():
            ch.add(k, v)
        for name in FEELERS[1:]:
            ch.add(name, (big * (-10.0 * fly + 14.0 * land), 0.0, 0.0))  # (they trail up in the flight and flop down on the landing)
        for s, m in (('L', 1.0), ('R', -1.0)):
            ch.add('hand' + s, (m * (0.02 * fly + 0.03 * push), big * (0.16 * fly - 0.03 * land), big * (0.12 * fly + 0.03 * push)))
            ch.add('hand' + s + '_rot', (big * (-20.0 * fly + 15.0 * land), 0.0, 0.0))
            ch.add('scap' + s, (0.0, 0.0, m * big * (5.0 * fly - 2.0 * land)))
            ch.add('curl' + s, (20.0 * land + 10.0,))
    return life


walk = hop('walk', 36, 0.45, 0.55, 0.06, 0.035, _hop_life(1.0))
run = hop('run', 26, 0.8, 0.4, 0.11, 0.05, _hop_life(1.6))


def turn(sk, mod):
    """Round on the spot to its left (the sheet: two paw placements): the left hind paw lifted and set down round, then the right, the
    trunk turning over them and the snout looking where it goes ahead of the body; a cycle turns it 0.5 rad; the game runs it backward
    for a turn to the right."""
    frames, angle = 40, 0.5
    b = mod.base(sk)
    c = Clip('turn', frames, loop=True, stride=angle, base=b)
    phases = {'footL': 0.0, 'footR': 0.5}
    duty = 0.62

    def limbs(f, ch):
        u = (f / frames) % 1.0
        for limb, ph in phases.items():
            v = (u - ph) % 1.0
            half = angle * duty / 2
            if v < duty:
                ang, sw = half - 2 * half * v / duty, 0.0
            else:
                s = (v - duty) / (1 - duty)
                ang, sw = -half + 2 * half * smooth(s), s
            p = np.asarray(b[limb], float)
            q = np.array([p[0] * cos(ang) + p[2] * sin(ang), p[1], -p[0] * sin(ang) + p[2] * cos(ang)])  # the ground turns under it
            ch[limb] = q + [0.0, 0.05 * sin(pi * sw), 0.0]
            ch[limb + '_rot'] = (-12.0 * sin(pi * sw), np.degrees(ang), 0.0)
        a = tau * u
        ch.add('hips', (0.0, -0.01 + 0.006 * cos(2 * a), 0.0))
        ch.add('hips_rot', (0.0, 0.0, -2.0 * sin(a)))
        ch.add('chest', (0.0, 4.0, 0.0))
        ch.add('head', (2.0, 10.0 + 2.0 * sin(2 * a), 2.0))  # it looks where it turns
        for k, v in quiver(u, 1.0).items():
            ch.add(k, v)
        for s in 'LR':
            ch.add('curl' + s, (15.0,))
    c.layer(limbs)
    c.mark(footL=0, footR=frames // 2)
    return c


def reachable(mod, sk):
    """A clip's layer that keeps each wrist and ankle it sets within its limb's length of the shoulder or hip that carries it, on
    every frame: met as near as the limb can."""
    lim = mod.limbs(sk)

    def layer(f, ch):
        from keykit import Channels
        trial = Channels({k: np.asarray(v, float) for k, v in ch.items()})
        rot, pos, _ = lim.solve(sk, trial)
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
    hind paws kept where they stand; the trunk shrinks at the blow and the feelers shiver harder."""
    def make(sk, mod):
        c = Clip(name, frames, base=mod.base(sk))
        at_peak.setdefault('morph_shrink', (0.7,))
        at = lambda k, share: np.asarray(c.base.get(k, 0.0), float) + share * np.asarray(at_peak[k], float)  # noqa: E731
        c.key(0, **{k: at(k, 0.0) for k in at_peak})
        c.key(peak, ease='out', **{k: at(k, 1.0) for k in at_peak})
        c.key(int(peak + (frames - peak) * 0.45), ease='smooth', **{k: at(k, -0.2) for k in at_peak})
        c.key(frames, ease='smooth', **{k: at(k, 0.0) for k in at_peak})
        c.layer(alive(frames, 1.6, 8.0, rate=1.6))
        for limb in FEET:
            c.plant(limb, 0, frames)
        return c
    return make


hurt_front = _flinch('hurt_front', 26, 5, hips=(0.0, -0.015, -0.035), hips_rot=(-5, 0, 0), spine=(-4, 0, 0), chest=(-4, 0, 0),
                     head=(-10, 0, 4), handL=(0.0, 0.06, 0.05), handR=(0.0, 0.07, 0.04), handL_rot=(-15, 0, 0), handR_rot=(-15, 0, 0))
hurt_back = _flinch('hurt_back', 26, 5, hips=(0.0, -0.02, 0.03), hips_rot=(5, 0, 0), spine=(4, 0, 0), chest=(3, 0, 0), head=(-6, 0, 0),
                    handL=(0.0, 0.03, -0.04), handR=(0.0, 0.03, -0.04))
hurt_left = _flinch('hurt_left', 26, 5, hips=(-0.03, -0.012, 0.0), hips_rot=(0, -4, -5), chest=(0, -5, -4), head=(-4, -12, -6),
                    handL=(0.03, 0.05, 0.0), handL_rot=(-10, 0, 0))
hurt_right = _flinch('hurt_right', 26, 5, hips=(0.03, -0.012, 0.0), hips_rot=(0, 4, 5), chest=(0, 5, 4), head=(-4, 12, 6),
                     handR=(-0.03, 0.05, 0.0), handR_rot=(-10, 0, 0))


def clips(sk, mod):
    import moon_beast_blows as blows
    import moon_beast_fall as fall
    makers = (idle, walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right, *fall.made(), *blows.made())
    return [make(sk, mod).layer(reachable(mod, sk)) for make in makers]
