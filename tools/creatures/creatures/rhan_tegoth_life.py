"""
How Rhan-Tegoth is carried in each half of his fight, and what never rests in him (docs/creature_models/rhan_tegoth.md, Phase 18b): in the first
half he crouches on four limbs over the hide the central pair holds before his breast; in the second, fed, he stands on all six with the whole
coat on end. His breath fills the globe a place at a time, the fur stirs over it in patches, the locks wind and unwind, the proboscis sniffs, the
three eyes stare, each a little to itself, and never blink; and a jolt runs through a soft thing and dies away in it. Channels are
rhan_tegoth_solve.py's. Invented to fit, and listed on the sheet.
"""

from __future__ import annotations

import json
import os
from math import cos, exp, pi, sin, tau

import numpy as np

import rhan_tegoth_rig as rig_
from motion import wander
from rhan_tegoth_rig import EYES, FURS, GILLS, LIMBS, LOCKS, PROB

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['rhan_tegoth']
MOVES = GAME['moves']
ONE = np.array([1.0, 1.0, 1.0])
FORE, MID, HIND = ('fL', 'fR'), ('mL', 'mR'), ('hL', 'hR')
END = {0: 0.99, 1: 1.06}  # how far the fur stands out from him in each half
APART = 0.12  # how much wider the front pair stands while the central pair holds his meal between it and him
HELD = {'clawmL': (0.60, 1.03, 1.45), 'clawmR': (-0.61, 1.06, 1.43)}  # where the central pair holds his meal


def smooth(lo, hi, v):
    t = min(1.0, max(0.0, (v - lo) / (hi - lo)))
    return t * t * (3 - 2 * t)


def bump(v, lo, hi):
    """Nought outside [lo, hi], up to one and down again inside it, eased."""
    return sin(pi * smooth(lo, hi, v)) if lo < v < hi else 0.0


def held(v, lo, on, off, hi):
    """Nought before `lo` and after `hi`, one from `on` to `off`, eased between."""
    return smooth(lo, on, v) * (1.0 - smooth(off, hi, v))


def hermite(s, p0, p1, m0, m1):
    s2, s3 = s * s, s * s * s
    return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * m1


def sided(s, x, y, z):
    """A place or a way given for a left limb, for the limb `s`."""
    return (rig_.sign(s) * x, y, z)


def _stood(s):
    _, claw, bow, aim, palm = rig_.limb(s)
    return {'claw' + s: claw, 'aim' + s: aim, 'palm' + s: palm, 'bow' + s: np.asarray(bow) / np.linalg.norm(bow)}


def rest(stage=0):
    """Every channel his clips key, as he is carried in that half: a one-shot's first key and its last."""
    out = {k: (0.0, 0.0, 0.0) for k in ('low', 'breast', 'look', 'head', 'prob_wave', 'comb', *('comb' + n[-1] for n in FURS))}
    out.update(root=(0.0, -0.30, 0.02), root_rot=(5.0, 0.0, 0.0), level=(0.62,), thrust=(0.0,), prob=(0.0, 0.0), prob_long=(0.0,), prob_on=(0.0,), prob_at=(0.0, 1.0, 1.8),
               gill=(0.0,), locks=(0.0,), lock_wave=(0.0, 0.0), hold=(1.0,), twist=(0.0,), sag=(0.06,), hide_up=(0.0, 0.62, 0.79), fell=(0.0, 0.06, 1.6), fell_rot=(0.0, 0.0, 0.0), fold=(0.0,))
    for i, n in enumerate(EYES):
        out[n], out[f'sink{i}'] = (0.0, 0.0), (0.0,)
    out.update({n: (0.0,) for n in GILLS}, **{f'lock{k}': (0.0, 0.0) for k in range(LOCKS)})
    for s in LIMBS:
        out.update(_stood(s))
        out.update({'ride' + s: (0.0,), 'curl' + s: (0.0,), 'ripple' + s: (0.0, 0.0), 'sway' + s: (0.0, 0.0), 'jaw' + s: (0.0,)})
    out.update({'morph_' + n: (0.0,) for n in ('swayA', 'swayB', 'ahead', 'gill', 'flare', 'lid0', 'lid1', 'lid2', 'wrung', 'away')})
    out.update({'scale_' + n: ONE for n in ('root', 'low', 'breast', *(f'prob{i}' for i in range(PROB)))}, **{'scale_' + n: END[stage] * ONE for n in FURS})
    out['morph_ahead'] = (0.22,)
    out.update(morph_lid0=(0.34,), morph_lid1=(0.27,), morph_lid2=(0.24,))  # (each eye half sunk under its rim: greedy, not startled)
    if stage == 0:
        for s in MID:  # his meal, held up flat before the breast
            out.update({'claw' + s: HELD['claw' + s], 'aim' + s: sided(s, -0.42, -0.30, 0.86), 'palm' + s: sided(s, -0.80, 0.10, -0.45), 'bow' + s: sided(s, 0.20, -0.80, -0.25), 'ride' + s: (1.0,), 'jaw' + s: (-8.0,)})
        for s in FORE:  # (on the knuckles of the front pair, set wide of what the central pair holds)
            out.update({'jaw' + s: (-10.0,), 'claw' + s: np.asarray(out['claw' + s]) + sided(s, APART, 0.0, 0.0)})
    else:
        out.update(root=(0.0, -0.20, 0.10), root_rot=(3.0, 0.0, 0.0), hold=(0.0,), morph_away=(1.0,), locks=(14.0,), gill=(8.0,), morph_gill=(0.25,), prob=(10.0, 0.0), fell=(0.0, 1.0, 0.0))
        for s in FORE:
            out['jaw' + s] = (6.0,)
    return {k: np.asarray(v, float) for k, v in out.items()}


def envelope(f, n, edge=8):
    """A one-shot's life faded in over its first `edge` frames and out over its last, where it meets the carried pose."""
    return smooth(0.0, 1.0, f / edge) * smooth(0.0, 1.0, (n - f) / edge)


# -- what never rests ---------------------------------------------------------------------------------------------------------------------


def swell(ch, bone, by):
    ch['scale_' + bone] = np.asarray(ch.get('scale_' + bone, ONE), float) + np.asarray(by, float) * ONE


def breath(ch, u, deep):
    """`u` breaths in: the haunches fill first, then the middle, then the breast, and the gills after them."""
    for i, n in enumerate(('low', 'root', 'breast')):
        swell(ch, n, deep * (0.5 + 0.5 * sin(tau * (u - 0.11 * i))) * (1.0, 0.75, 1.0)[i])
    ch.add('morph_gill', (3.5 * deep * (0.5 + 0.5 * sin(tau * (u - 0.40))),))
    ch.add('gill', (55.0 * deep * sin(tau * (u - 0.36)),))
    ch.add('root', (0.0, 0.35 * deep * sin(tau * (u - 0.18)), 0.0))


def stirs(ch, turns, deep):
    """The fur stirring in patches that wander over him."""
    ch.add('morph_swayA', (deep * cos(tau * turns),))
    ch.add('morph_swayB', (deep * sin(tau * turns),))


def winds(ch, turns, deep):
    """The locks winding and unwinding, each after its own time."""
    ch['lock_wave'] = np.array([float(np.asarray(ch.get('lock_wave', (0.0, 0.0)))[0]) + deep, turns])


def sniffs(ch, u, beats, seed, deep=1.0):
    """The proboscis casting about, and the small quick draughts it takes."""
    ch.add('prob', (9.0 * deep * wander(u, beats, seed), 13.0 * deep * wander(u - 0.03, beats, seed + 1.3)))
    draught = max(0.0, wander(u, 3 * beats, seed + 0.4)) ** 2
    ch.add('prob_long', (0.028 * deep * draught,))
    ch.add('morph_flare', (0.55 * deep * draught,))


def wave_down(ch, deep, aside, turns):
    ch['prob_wave'] = np.array([deep, aside, turns])


def swallowed(ch, at, deep=0.26, wide=0.55):
    """A lump going up the proboscis: `at` how far up it is (0 its end, 1 its root)."""
    for i in range(PROB):
        v = exp(-(((PROB - 1 - i) / (PROB - 1.0) - at) * (PROB - 1) / wide) ** 2)
        swell(ch, f'prob{i}', deep * v)


def stares(ch, u, beats, seed, deep=1.0):
    """Three eyes that do not quite agree."""
    for i, n in enumerate(EYES):
        ch.add(n, (4.5 * deep * wander(u - 0.02 * i, beats, seed + 0.9 * i), 6.5 * deep * wander(u, beats, seed + 1.7 * i + 0.6)))


def works(ch, turns, deep, only):
    """Claws that open and shut a little, one after another."""
    for i, s in enumerate(only):
        ch.add('jaw' + s, (deep * (0.35 + sin(tau * (turns - 0.31 * i))),))


def writhes(ch, turns, deep, only=LIMBS):
    """The limbs themselves never still: a slow wave down each, out of step."""
    for i, s in enumerate(only):
        ch['ripple' + s] = np.array([float(np.asarray(ch.get('ripple' + s, (0.0, 0.0)))[0]) + deep, turns - 0.21 * i])
        ch['sway' + s] = np.array([float(np.asarray(ch.get('sway' + s, (0.0, 0.0)))[0]) + 0.8 * deep, turns - 0.21 * i + 0.33])


# -- what a blow sets going -----------------------------------------------------------------------------------------------------------------


def rung(f, beat=21.0, decay=8.0):
    """A jolt in something soft, `f` frames since: one at its first height, then past rest and back, less each time."""
    if f <= 0.0:
        return 0.0
    first = beat / tau * np.arctan(tau * decay / beat)  # (when the first height is)
    return float(sin(tau * f / beat) * exp(-f / decay) / (sin(tau * first / beat) * exp(-first / decay)))


def quakes(ch, f, at, deep, beat=17.0, decay=10.0):
    """The globe shaken at frame `at`, like a skin of water, its haunches after its breast, the coat after the hide."""
    for i, n in enumerate(('breast', 'root', 'low')):
        v = rung(f - at - 1.6 * i, beat, decay)
        swell(ch, n, deep * v * np.array([1.0, -1.25, 0.9]))
    for i, n in enumerate(FURS):
        swell(ch, n, 1.7 * deep * rung(f - at - 2.4 - 0.9 * i, beat * 0.8, decay))
    ch.add('locks', (150.0 * deep * rung(f - at - 1.5, beat * 1.1, decay),))
    ch.add('gill', (110.0 * deep * rung(f - at - 1.0, beat * 0.8, decay),))


def combed(ch, f, at, by, lag=1.5, beat=24.0, decay=9.0):
    """The coat thrown one way at frame `at` (pitch, yaw, roll) and swinging back, the breast first."""
    for i, n in enumerate(('combH', 'combT', 'combM', 'combB')):
        ch.add(n, np.asarray(by, float) * rung(f - at - lag * i, beat, decay))


def alive(n, amp=1.0, seed=0.0, beat=26.0):
    """A one-shot's layer: what never rests in it."""
    def layer(f, ch):
        e = amp * envelope(f, n)
        t = f / beat
        breath(ch, 0.55 * t + seed, 0.016 * e)
        stirs(ch, 0.9 * t + seed, 0.85 * e)
        winds(ch, 0.6 * t + seed, 9.0 * e)
        writhes(ch, 0.5 * t + seed, 0.045 * e)
        stares(ch, f / n, max(1, round(n / 40.0)), seed, 0.6 * e)
        ch.add('root_rot', (0.5 * e * sin(tau * 0.37 * t + seed), 0.0, 0.7 * e * sin(tau * 0.29 * t + 2.0 * seed)))
    return layer
