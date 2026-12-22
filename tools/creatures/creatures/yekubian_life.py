"""
How the Yekubian is carried, and what never rests in it (docs/creature_models/yekubian.md, Phase 18a): its breath and the swelling that runs up
it, the fringe combing the air, the orifice drawing in and out, the ring of spikes clicking over one after another "like a clock", the comb
that lies over and lifts in a ripple, the fan, the claws; and how a jolt runs along a boneless length and dies away in it. Channels are
yekubian_solve.py's. Invented to fit, and listed on the sheet.
"""

from __future__ import annotations

import json
import os
from math import cos, exp, pi, sin, tau

import numpy as np

import yekubian_box as box_
import yekubian_rig as rig_
from motion import wander
from yekubian_morphs import COMBS
from yekubian_rig import ARMS, CILS, FANS, HIND, LEGS, SPIKES, UP

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['yekubian']
MOVES = GAME['moves']
ONE = np.array([1.0, 1.0, 1.0])
LINE = (*reversed(HIND), *UP)  # the trunk's bones from the tail to the neck
LIE = 0.40  # how far the comb lies over as it is carried
LEVEL = 0.62  # how far the disc is held still over a trunk that sways
DRAWN = 0.22  # the orifice as it is carried, a little drawn together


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


def _across(name):
    """How far each of the rest pose's axes lies across the trunk at a bone (scales.py swells a bone along them)."""
    names, joints = (UP, rig_.S_UP) if name in UP else (HIND, rig_.S_HIND)
    i = names.index(name)
    d = rig_.at(joints[i + 1]) - rig_.at(joints[i])
    d = d / np.linalg.norm(d)
    return 1.0 - d * d


ACROSS = {n: _across(n) for n in LINE}


def rest():
    """Every channel its clips key, as it is carried: a one-shot's first key and its last."""
    out = {k: (0.0, 0.0, 0.0) for k in ('root', 'root_rot', 'bow', 'trail', 'look', 'disc', 'box', 'box_rot', *UP, *HIND)}
    out['level'] = (LEVEL,)
    for s in LEGS:
        out['foot' + s] = rig_.leg(s)[2]
        out['ride' + s] = (0.0,)
        out['knee' + s] = (0.0, 0.0, 0.0)
    for s in ARMS:
        out['wrist' + s] = rig_.arm(s)[2]
        out['elbow' + s] = (0.0, 0.0, 0.0)
        for k in ('turn', 'flex', 'side', 'dig', 'thumb'):
            out[k + s] = (0.0,)
    out.update(grip=(1.0,), box_spin=(0.0,), lost=(0.0,), fell=box_.AT, fell_rot=(0.0, 0.0, 0.0), flat=(0.0,), fan_open=(-0.15,), fan_flap=(0.0,), morph_gape=(0.0,), morph_purse=(DRAWN,))
    out.update({f'spk{k}': (0.0, 0.0) for k in range(SPIKES)}, **{f'spt{k}': (0.0, 0.0) for k in range(SPIKES)})
    out.update({f'cil{j}': (0.0, 0.0) for j in range(CILS)}, **{n: (0.0, 0.0) for n in FANS})
    out.update({f'morph_comb{i}': (LIE,) for i in range(COMBS)}, **{'scale_' + n: ONE for n in LINE})
    return {k: np.asarray(v, float) for k, v in out.items()}


def envelope(f, n, edge=8):
    """A one-shot's life faded in over its first `edge` frames and out over its last, where it meets the carried pose."""
    return smooth(0.0, 1.0, f / edge) * smooth(0.0, 1.0, (n - f) / edge)


# -- what never rests ---------------------------------------------------------------------------------------------------------------------


def swell(ch, bone, e):
    """A trunk bone made thicker by `e` of itself, and no longer."""
    ch['scale_' + bone] = np.asarray(ch.get('scale_' + bone, ONE), float) + e * ACROSS[bone]


def swells(ch, turns, deep, lag=0.105, sharp=1.0):
    """A swelling that runs up it from the tail to the neck: `turns` how many have set out, `deep` how thick, `lag` a bone's share of one."""
    for i, n in enumerate(LINE):
        v = sin(tau * (turns - lag * i))
        swell(ch, n, deep * (v if sharp == 1.0 else (max(0.0, v) ** sharp * 1.5 - 0.35)))


def cilia(ch, turns, deep=15.0, waves=2):
    """The fringe combing the air: a wave of folding that goes round the rim, each tuft swept along it as it rises again."""
    for j in range(CILS):
        a = tau * (turns - waves * j / CILS)
        ch.add(f'cil{j}', (deep * (0.35 + sin(a)), 0.55 * deep * cos(a)))


def tick(f, up=3.0, hold=30.0, back=34.0):
    """One spike clicked over, `f` frames since: over in an instant with a shiver in it, held, and let up again slowly."""
    if f <= 0.0 or f >= up + hold + back:
        return 0.0
    over = 1.0 - (1.0 - min(1.0, f / up)) ** 3
    shiver = 0.24 * exp(-(f - up) / 4.5) * cos(1.25 * (f - up)) if f > up else 0.0
    return (over + shiver) * (1.0 - smooth(up + hold, up + hold + back, f))


def clicked(ch, k, f, deep=36.0, **shape):
    """Spike `k` clicked over `f` frames ago, down along the neck, its outer half whipping after it."""
    now, late = tick(f, **shape), tick(f - 2.5, **shape)
    ch.add(f'spk{k % SPIKES}', (deep * now, 0.0))
    ch.add(f'spt{k % SPIKES}', (0.8 * deep * (late - now) + 0.12 * deep * now, 0.0))


def clock(ch, f, n, gap, deep=36.0, start=0, **shape):
    """The ring in a loop of `n` frames, a spike clicking over every `gap` of them, one after another round the neck."""
    for i in range(int(round(n / gap))):
        clicked(ch, start + i, (f - gap * i) % n, deep, **shape)


def bristle(ch, turns, deep, waves=3):
    """The ring stirring: a wave that goes round it, each spike's point behind its root."""
    for k in range(SPIKES):
        a = tau * (turns - waves * k / SPIKES)
        ch.add(f'spk{k}', (deep * sin(a), 0.6 * deep * cos(a)))
        ch.add(f'spt{k}', (0.9 * deep * sin(a - 1.1), 0.5 * deep * cos(a - 1.1)))


def crest(ch, i, up):
    """The comb's `i`th stretch raised by `up` (0..1) of what it lies over."""
    ch.add(f'morph_comb{i}', (-up * LIE,))


def ruffle(ch, turns, deep=0.7, lag=0.17):
    """A ripple that lifts the comb from the neck to the tail."""
    for i in range(COMBS):
        crest(ch, i, deep * max(0.0, sin(tau * (turns - lag * i))) ** 1.5)


def raised(ch, f, at, whole, lag=3.5, hold=0.0):
    """The comb raised once: neck first from frame `at`, each stretch `lag` frames behind, `whole` frames up, held and down again."""
    for i in range(COMBS):
        t = f - at - lag * i
        crest(ch, i, held(t, 0.0, 0.35 * whole, 0.35 * whole + hold, whole + hold))


def mouth(ch, v):
    """The orifice: more open (+, up to 1) or more drawn together (-)."""
    ch.add('morph_gape', (max(0.0, v),))
    ch.add('morph_purse', (max(0.0, -v) - min(DRAWN, DRAWN * max(0.0, v) * 1.6),))


def claws(ch, turns, deep=8.0, only=ARMS):
    """The claws feeling about: they close one hand after another, the thumb a little behind."""
    for i, s in enumerate(only):
        a = tau * (turns - 0.23 * i)
        own = 1.0 if not s[1:] else 0.35  # (a hand on the box only shifts its hold)
        ch.add('dig' + s, (own * deep * (0.4 + sin(a)),))
        ch.add('thumb' + s, (own * 0.8 * deep * (0.3 + sin(a - 0.9)),))


def fan(ch, turns, deep=6.0):
    """The tail's web: a slow flap that runs across it, and its ribs drawn a little apart and together."""
    ch.add('fan_flap', (deep * sin(tau * turns),))
    for j, n in enumerate(FANS):
        ch.add(n, (0.5 * deep * sin(tau * (turns - 0.16 * j)), 0.35 * deep * sin(tau * (turns - 0.3) + 0.8 * j)))


# -- what a blow sets going -----------------------------------------------------------------------------------------------------------------


def rung(f, beat=21.0, decay=8.0):
    """A jolt in something soft, `f` frames since: one at its first height, then past rest and back, less each time."""
    if f <= 0.0:
        return 0.0
    first = beat / tau * np.arctan(tau * decay / beat)  # (when the first height is)
    return float(sin(tau * f / beat) * exp(-f / decay) / (sin(tau * first / beat) * exp(-first / decay)))


def runs(ch, f, at, names, by, lag=1.3, beat=21.0, decay=8.0, share=1.0):
    """A jolt that sets out at frame `at` and runs along the channels `names`, each `lag` frames behind the last, by `by` (one turn, or each
    its own), ringing out."""
    by = share * np.asarray(by, float)
    for i, n in enumerate(names):
        ch.add(n, (by if by.ndim == 1 else by[i]) * rung(f - at - lag * i, beat, decay))


def shiver(ch, f, at, deep, share=1.0):
    """What is thin on it set trembling at frame `at` and dying away: the spikes, the fringe, the fan."""
    deep = deep * share
    for k in range(SPIKES):
        v = rung(f - at - 0.35 * ((3 * k) % 7), 9.0 + (k % 3), 7.0)
        ch.add(f'spk{k}', (deep * v, 0.5 * deep * v * (-1) ** k))
        ch.add(f'spt{k}', (1.3 * deep * rung(f - at - 1.8 - 0.35 * ((3 * k) % 7), 9.0 + (k % 3), 8.0), 0.0))
    for j in range(CILS):
        v = rung(f - at - 0.4 * (j % 5), 8.0, 7.0)
        ch.add(f'cil{j}', (0.9 * deep * v, 0.6 * deep * v * (-1) ** j))
    for j, n in enumerate(FANS):
        ch.add(n, (0.8 * deep * rung(f - at - 3.0 - 0.7 * j, 13.0, 9.0), 0.0))


def alive(n, amp=1.0, seed=0.0, beat=24.0):
    """A one-shot's layer: what never rests in it."""
    def layer(f, ch):
        e = amp * envelope(f, n)
        t = f / beat
        swells(ch, 0.5 * t + seed, 0.030 * e)
        cilia(ch, t + seed, 11.0 * e)
        bristle(ch, 0.8 * t + seed, 3.2 * e)
        claws(ch, 0.45 * t + seed, 6.0 * e)
        fan(ch, 0.4 * t + seed, 4.0 * e)
        ch.add('morph_purse', (0.10 * e * sin(tau * 0.6 * t + seed),))
        for i, name in enumerate(UP):
            ch.add(name, (0.0, 0.7 * e * sin(tau * (0.42 * t - 0.09 * i) + seed), 0.6 * e * sin(tau * (0.33 * t - 0.08 * i) + 2.0 * seed)))
        for i, name in enumerate(HIND):  # (its end the most)
            deep = 0.8 + 1.7 * (i / 6.0) ** 1.5
            ch.add(name, (0.45 * e * sin(tau * (0.41 * t - 0.12 * i) + 2.0 * seed), deep * e * sin(tau * (0.36 * t - 0.10 * i) + seed + 1.0), 0.5 * deep * e * sin(tau * (0.36 * t - 0.10 * i) + seed)))
    return layer


def feels(ch, u, beats, side, up, seed, only=('R', 'L')):
    """The front pair of hands adrift before the breast, never in step."""
    for i, s in enumerate(only):
        o = rig_.sign(s)
        ch.add('wrist' + s, (o * side * wander(u, beats, seed + 1.9 * i), up * wander(u - 0.05, beats, seed + 1.9 * i + 0.8), 0.8 * up * wander(u - 0.03, beats, seed + 2.6 * i)))
        ch.add('turn' + s, (9.0 * wander(u - 0.06, beats, seed + 1.9 * i + 0.4),))
        ch.add('flex' + s, (8.0 * wander(u - 0.09, beats, seed + 1.9 * i + 0.9),))
        ch.add('side' + s, (6.0 * wander(u - 0.11, beats, seed + 1.9 * i + 2.0),))


def shown(ch, u, beats, seed, by=1.0):
    """The box held out and turned a little this way and that, so that its bright plate goes from one thing to the next."""
    ch.add('box', (0.010 * by * wander(u, beats, seed), 0.012 * by * wander(u - 0.07, beats, seed + 0.5), 0.016 * by * wander(u, beats, seed + 1.4)))
    ch.add('box_rot', (5.0 * by * wander(u - 0.04, beats, seed + 2.1), 9.0 * by * wander(u - 0.02, beats, seed + 0.3), 3.5 * by * wander(u, beats, seed + 1.1)))


BOX = box_.AT
