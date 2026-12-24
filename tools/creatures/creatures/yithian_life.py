"""
What in the Yithian never rests, for every one of its clips (docs/creature_models/yithian.md, the remodel of 2026-12-24): the cone breathes and
leans on its foot, whose fringe creeps; the four limbs draw out and in, each in its own time and each a little after the cone that carries it
(`Flow`); something is swallowed along them; the trumpets spread and close, the flowers turn, and the feelers under the globe are never two
of them alike. A clip lays its own movement over this and lets it go toward its ends, where every clip meets the carried pose.
"""

from __future__ import annotations

from functools import lru_cache
from math import cos, exp, pi, sin, tau

import numpy as np

import yithian_rig as rig_
from keykit import Clip
from motion import wander
from rig import qrot

LAGS = {'R': 2.5, 'L': 3.5, 'head': 4.5, 'horn': 6.5}  # frames each limb's end comes after the cone's top
ENDS = ('root', 'root_rot', 'apex', 'lean', 'turn', 'head', 'head_rot', 'horn', 'horn_rot', 'flare',
        *(n + s for s in 'LR' for n in ('claw', 'aim', 'jaw', 'open', 'slack', 'tie')), 'slackhead', 'slackhorn', 'tiehead', 'tiehorn')

CARRIED = {
    'root': (0.0, 0.0, 0.0), 'root_rot': (0.0, 0.0, 0.0), 'apex': (0.0, 0.0, 0.0), 'lean': (0.0, 0.0, 0.0), 'turn': 0.0,
    'clawR': (-0.70, 1.71, 1.14), 'aimR': (0.10, 0.02, 1.0), 'jawR': (-0.90, 0.50, 0.0), 'openR': 0.0, 'slackR': 0.06, 'tieR': 0.75,
    'clawL': (0.74, 1.50, 1.12), 'aimL': (-0.20, -0.16, 0.95), 'jawL': (0.85, 0.55, 0.0), 'openL': 9.0, 'slackL': 0.04, 'tieL': 0.75,
    'head': tuple(rig_.GLOBE), 'head_rot': (4.0, 0.0, 0.0), 'slackhead': 0.0, 'tiehead': 0.80,
    'horn': tuple(rig_.HUB), 'horn_rot': (0.0, 0.0, 0.0), 'slackhorn': 0.0, 'tiehorn': 0.80, 'flare': 0.0,
}


def rest():
    return {k: np.asarray(v, float) for k, v in CARRIED.items()}


def smooth(lo, hi, v):
    t = min(1.0, max(0.0, (v - lo) / (hi - lo)))
    return t * t * (3 - 2 * t)


def bump(f, a, b):
    """Nought at `a` and `b`, one between."""
    return sin(pi * (f - a) / (b - a)) ** 2 if a < f < b else 0.0


def held(f, a, b, c, d):
    """Up from `a` to `b`, held, and down from `c` to `d`."""
    return smooth(a, b, f) * (1.0 - smooth(c, d, f))


def rung(f, period, dies):
    """A blow taken at nought: out in a quarter of its period, back past where it was, less and less."""
    return sin(tau * f / period) * exp(-f / dies) if f > 0 else 0.0


@lru_cache(maxsize=2)
def _poser():
    import yithian
    return yithian.poser(yithian.skeleton())


class Flow(Clip):
    """A clip whose limbs are carried a little after the cone's top, and are as thick as their length lets them be."""

    def at(self, f):
        ch = super().at(f)
        for limb, lag in LAGS.items():
            g = lag if self.loop else min(lag, max(0.0, f), max(0.0, self.frames - f))
            back = super().at(f - g) if g > 0.0 else ch
            for n in ('apex', 'lean', 'turn'):
                ch[f'{n}_{limb}'] = back.v(n)
        ch.update(_poser().girths(ch))
        return ch


def new(name, frames, **more):
    return Flow(name, frames, base=rest(), **more)


# -- its parts, each on its own -------------------------------------------------------------------------------------------------------------------------


def feelers(ch, w, e, spread=0.0, ahead=0.0):
    """The eight under the globe: each curls by a wave that goes down it, no two alike; `spread` them out from it, or lay them `ahead`."""
    for k, (az, _, curl) in enumerate(rig_.FEELERS):
        a = np.radians(az)
        side = np.array([cos(a), 0.0, -sin(a)])
        beat = 3 + (k * 2) % 3
        for j, (n, much) in enumerate((('tendril', 5.0), ('tendTip', 9.0), ('tendEnd', 14.0))):
            lift = e * much * w(beat, 0.9 * k - 0.8 * j) - spread * (0.85, 0.45, -0.25)[j]
            roll = e * 0.7 * much * w(beat + 1, 1.7 * k - 0.8 * j + 0.6)
            ch.add(f'{n}{k}', side * lift + np.array([sin(a), 0.0, cos(a)]) * roll - np.array([ahead * (0.8, 0.5, 0.2)[j], 0.0, 0.0]))


def flowers(ch, w, e, open_=0.0, droop=0.0):
    for k, (az, *_) in enumerate(rig_.FLOWERS):
        a = np.radians(az)
        side = np.array([cos(a), 0.0, -sin(a)])
        ch.add(f'flower{k}', side * (e * 4.5 * w(3 + k % 2, 1.3 * k) + droop) + np.array([sin(a), 0.0, cos(a)]) * e * 4.0 * w(4 - k % 2, 2.1 * k + 0.5))
        ch.add(f'bloom{k}', side * (e * 7.0 * w(3 + k % 2, 1.3 * k - 1.0) + 0.7 * droop) + np.array([0.0, e * 9.0 * w(2, 1.9 * k), 0.0]))
        ch[f'scale_bloom{k}'] = 1.0 + e * 0.05 * w(4, 0.8 * k) + open_


def trumpets(ch, w, e, call=0.0):
    """They spread and close as they breathe; `call` is one long note out of all four, one a little after another."""
    for k in range(4):
        ch.add(f'trumpet{k}', (e * 3.5 * w(3, 1.6 * k), 0.0, e * 3.5 * w(2, 1.1 * k + 0.7)))
        ch.add(f'bell{k}', (e * 5.0 * w(3, 1.6 * k - 0.9), 0.0, e * 5.0 * w(2, 1.1 * k - 0.2)))
        ch[f'scale_bell{k}'] = 1.0 + e * 0.045 * w(5, 1.9 * k) + call * (1.0 + 0.25 * sin(1.7 * k))


def swallowed(ch, limb, at, much):
    """Something goes down a limb: a swelling at the share `at` of its length."""
    line = rig_.LINES[limb]
    for b, u in list(zip(line.bones, line.u))[1:-1]:
        ch['thick_' + b] = float(np.asarray(ch.get('thick_' + b, 1.0))) + much * exp(-(((u - at) / 0.17) ** 2))


def creeps(ch, turns, much, way=0.0, up=1.0, spin=0.0):
    """The foot's fringe creeping `way` (degrees round by its left from ahead), `turns` steps on: a length of it lifts, reaches and is set
    down, one after another from the back forward. `spin` has it step round instead, to its left (or, under nought, its right)."""
    go = np.array([sin(np.radians(way)), 0.0, cos(np.radians(way))])
    for k in range(8):
        a = np.radians(45.0 * k)
        s = tau * (turns - (0.21 * cos(a - np.radians(way)) if not spin else 0.25 * (k % 4)))
        reach, lift = sin(s), max(0.0, cos(s))
        by = go * (1.0 - abs(spin)) + np.array([cos(a), 0.0, -sin(a)]) * spin
        ch.add(f'skirt{k}', much * (0.095 * reach * by + np.array([0.0, 0.050 * lift * up, 0.0])))
        ch.add(f'tip{k}', (much * 7.0 * lift * up,))
    ch.add('morph_ripple', (much * cos(tau * turns),))
    ch.add('morph_ripple2', (-much * sin(tau * turns),))


def shivers(ch, f, e):
    """A shudder, too quick to be one of its own beats."""
    ch.add('morph_quiver', (e * sin(f * 1.35),))
    ch.add('head_rot', (0.0, 0.8 * e * sin(f * 1.9), 1.2 * e * sin(f * 1.55 + 1.0)))
    ch.add('flare', (2.0 * e * sin(f * 1.7),))


def stirs(ch, w, e, breath=1.0):
    """All that never rests; `w(beats, seed)` an uneven beat about -1 to 1, `e` how much of it there is."""
    fill = 0.5 + 0.5 * w(4, 0.4)
    ch.add('apex', e * np.array([0.030 * w(2, 0.3), 0.020 * breath * w(4, 0.2), 0.024 * w(3, 2.2)]))
    ch.add('lean', e * np.array([1.8 * w(3, 1.4), 0.0, 2.2 * w(2, 1.0)]))
    ch.add('turn', e * 2.5 * w(2, 2.7))
    ch.add('morph_breathe', (e * breath * fill,))
    ch.add('clawL', e * np.array([0.045 * w(3, 0.5), 0.050 * w(4, 1.6), 0.070 * w(3, 2.8)]))
    ch.add('aimL', e * np.array([0.10 * w(4, 0.1), 0.09 * w(3, 1.3), 0.0]))
    ch.add('clawR', e * np.array([0.035 * w(3, 3.5), 0.040 * w(4, 4.2), 0.050 * w(2, 0.9)]))
    ch.add('aimR', e * np.array([0.05 * w(3, 2.0), 0.05 * w(4, 0.6), 0.0]))
    ch.add('head', e * np.array([0.030 * w(3, 1.1), 0.026 * w(4, 2.4), 0.030 * w(2, 0.0)]))
    ch.add('head_rot', e * np.array([2.5 * w(4, 0.8), 2.5 * w(3, 1.5), 3.0 * w(3, 2.6)]))
    ch.add('horn', e * np.array([0.045 * w(2, 1.8), 0.040 * w(3, 0.4), 0.050 * w(3, 2.0)]))
    ch.add('horn_rot', e * np.array([6.0 * w(3, 0.9), 5.0 * w(2, 2.2), 6.0 * w(3, 3.1)]))
    ch.add('flare', (e * 4.0 * w(4, 1.2),))
    feelers(ch, w, e)
    flowers(ch, w, e)
    trumpets(ch, w, e)


def looped(n):
    return lambda f: (lambda beats, seed=0.0: wander((f % n) / n, beats, seed))


def passing(f, seed=0.0, pace=1.0):
    """The same beats for a clip that is no loop: five seconds' worth of them."""
    return lambda beats, s=0.0: wander(pace * f / 170.0 + 0.137 * seed, beats, s + seed)


def lived(n, seed=0.0, much=1.0, into=6.0, out=9.0, pace=1.6, still=None):
    """A layer for a clip of `n` frames that leaves the carried pose and comes back to it; `still` (four frames) where it holds its breath."""
    def layer(f, ch):
        e = much * smooth(0.0, into, f) * (1.0 - smooth(n - out, n, f))
        stirs(ch, passing(f, seed, pace), e * (1.0 - 0.75 * held(f, *still) if still else 1.0))
    return layer


def posed(**keys):
    """The carried pose with these channels otherwise."""
    ch = Clip('posed', 1, base=rest()).at(0)
    for n, v in keys.items():
        ch[n] = np.atleast_1d(np.asarray(v, float))
    return ch


def levelled(at, way, **keys):
    """Where the right nipper must be for the weapon's mouth to be at `at`, the claw pointing `way`, the rest of it posed by `keys`."""
    import yithian
    p = _poser()
    bone, mouth = yithian.ANCHORS['muzzle']
    claw = np.asarray(at, float) + [0.0, -0.25, 0.45]
    for _ in range(12):
        ch = posed(aimR=way, clawR=claw, **keys)
        p.solve(ch)
        q, pos = p.world[p.at[bone]]
        claw = claw + 0.8 * (np.asarray(at, float) - (pos + qrot(q, np.asarray(mouth) - p.rest[p.at[bone]])))
    return tuple(claw)
