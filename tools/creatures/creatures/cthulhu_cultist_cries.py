"""
The cultist's cries (docs/CREATURE_MODELS.md §8; data/foeMovesLesser.ts), what it does from afar on the mind. The chant: the ring's
"well-drilled chorus of hoarse voices" ("The Call of Cthulhu", II), which it cannot pronounce; its arms go up and out to the sky, the
knife's point up, and it sways from its left to its right as the ring moved, its mouth at the words, its head thrown back. The howl:
the frenzy's "howls and squawking ecstasies"; it sinks, drawing its breath, then rears up with its chest flung out, its arms thrown
down and back and its head back, and bellows until it shakes. Each takes the mind over the game's window for it (`sanity`), and its
feet stay where they stand.
"""

from __future__ import annotations

from math import cos, pi, sin, tau

import numpy as np

import biped
from biped_blow import held
from keykit import Clip

from cthulhu_cultist_clips import GAME, mutter


def _feet(c):
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, c.frames)


def cultist_chant(sk, mod):
    m = GAME['moves']['cultist_chant']
    f, (s0, s1) = m['frames'], m['sanity']['window']
    b = mod.base(sk, hang=False)
    c = Clip('cultist_chant', f, base=b)
    rest = held(b)
    c.key(0, **rest)
    lift = lambda keys, l, r: dict(keys, handL=biped.shoulder(mod, sk, keys, 'L') + l, handR=biped.shoulder(mod, sk, keys, 'R') + r)  # noqa: E731
    open_ = dict(rest, hips=(0.0, 0.02, -0.02), hips_rot=(-4, 0, 0), spine=(-4, 0, 0), chest=(-8, 0, 0), neck=(-6, 0, 0), head=(-14, 0, 0), jaw=(10, 0, 0),
                 elbowL=(0.9, -0.3, -0.3), elbowR=(-0.9, -0.3, -0.3), wristL=(-30, 0, 0), wristR=(-50, 0, 0), curlL=(10,), thumbL=(0,), curlR=(84,), thumbR=(48,))
    c.key(s0 * 0.45, ease='smooth', **lift(open_, [0.36, -0.06, 0.18], [-0.34, -0.02, 0.2]))  # the arms come up and out before it
    raised = dict(open_, chest=(-12, 0, 0), neck=(-10, 0, 0), head=(-24, 0, 0), jaw=(16, 0, 0), elbowL=(1.0, -0.2, -0.2), elbowR=(-1.0, -0.2, -0.2))
    c.key(s0 - 4, ease='smooth', **lift(raised, [0.34, 0.38, 0.12], [-0.32, 0.4, 0.14]))  # up and out to the sky, the knife's point up
    c.key(s1 + 2, ease='smooth', **lift(raised, [0.36, 0.36, 0.1], [-0.34, 0.38, 0.12]))
    c.key(s1 + 16, ease='smooth', **lift(dict(open_, head=(-6, 0, 0), jaw=(6, 0, 0)), [0.3, -0.16, 0.14], [-0.28, -0.14, 0.18]))
    c.key(f, ease='smooth', **rest)

    def chant(fr, ch):  # through the chant: it sways from its left to its right twice as the ring moved, its mouth at the words
        on = min(1.0, max(0.0, (fr - s0 + 10) / 10), max(0.0, (s1 + 12 - fr) / 12))
        u = (fr - s0 + 10) / (s1 - s0 + 22)
        sway = sin(tau * 2 * u) * on
        ch.add('hips', (0.04 * sway, -0.01 * on * (0.5 + 0.5 * cos(tau * 4 * u)), 0.0))
        ch.add('hips_rot', (0, 4 * sway, 4 * sway))
        ch.add('spine', (0, 2 * sway, -3 * sway))
        ch.add('chest', (0, 3 * sway, -5 * sway))
        ch.add('head', (3 * on * sin(tau * fr / 15.0), -6 * sway, 6 * sway))
        ch.add('jaw', (16 * mutter(fr, s0 - 6, s1 - s0 + 14, every=9), 0, 0))
        ch.add('curlL', (30 * on * (0.5 + 0.5 * sin(tau * fr / 20.0)),))
    c.layer(chant)
    c.mark(cry=s0 - 6)
    _feet(c)
    return c


def cultist_howl(sk, mod):
    m = GAME['moves']['cultist_howl']
    f, (s0, s1) = m['frames'], m['sanity']['window']
    b = mod.base(sk, hang=False)
    c = Clip('cultist_howl', f, base=b)
    rest = held(b)
    c.key(0, **rest)
    set_ = lambda keys, l, r: dict(keys, handL=biped.shoulder(mod, sk, keys, 'L') + l, handR=biped.shoulder(mod, sk, keys, 'R') + r)  # noqa: E731
    sunk = dict(rest, hips=(0.0, -0.08, 0.02), hips_rot=(10, 0, 0), spine=(8, 0, 0), chest=(10, 0, 0), neck=(4, 0, 0), head=(8, 0, 0), jaw=(4, 0, 0),
                elbowL=(0.8, -0.2, -0.6), elbowR=(-0.8, -0.2, -0.6), curlL=(50,), curlR=(84,), thumbR=(48,))
    c.key(s0 * 0.7, ease='smooth', **set_(sunk, [0.1, -0.46, 0.18], [-0.1, -0.44, 0.22]))  # it sinks, drawing its breath
    flung = dict(rest, hips=(0.0, 0.03, -0.05), hips_rot=(-8, 0, 0), spine=(-8, 0, 0), chest=(-16, 0, 0), neck=(-12, 0, 0), head=(-30, 4, 4), jaw=(40, 0, 0),
                 clavL=(0, 0, 6), clavR=(0, 0, 8), elbowL=(0.6, -0.6, -0.5), elbowR=(-0.6, -0.6, -0.5), curlL=(-6,), thumbL=(-8,), curlR=(84,), thumbR=(48,),
                 wristL=(30, 0, 0), wristR=(20, 0, 0))
    c.key(s0 - 2, ease='in', **set_(flung, [0.26, -0.44, -0.22], [-0.26, -0.42, -0.2]))  # reared up, the chest out, the arms thrown down and back
    c.key(s1, ease='smooth', **set_(dict(flung, head=(-34, -4, -4), jaw=(36, 0, 0)), [0.28, -0.42, -0.24], [-0.28, -0.4, -0.22]))
    c.key(s1 + 12, ease='out', **set_(dict(sunk, hips=(0.0, -0.04, 0.0), head=(4, -4, 4), jaw=(14, 0, 0)), [0.12, -0.44, 0.12], [-0.12, -0.42, 0.18]))
    c.key(f, ease='smooth', **rest)

    def howl(fr, ch):  # while it howls: it shakes with it, the jaw quivering, the fists clenching
        if s0 - 2 < fr < s1 + 4:
            on = sin(pi * (fr - s0 + 2) / (s1 - s0 + 6)) ** 0.5
            ch.add('jaw', (5 * on * sin(tau * fr * 11 / 60), 0, 0))
            ch.add('head', (3 * on * sin(tau * fr * 7 / 60), 3 * on * sin(tau * fr * 2.7 / 60), 0))
            ch.add('chest', (2 * on * sin(tau * fr * 11 / 60), 0, 0))
            ch.add('curlL', (60 * on * (0.5 + 0.5 * sin(tau * fr * 3.1 / 60)),))
    c.layer(howl)
    c.mark(cry=s0 - 2)
    _feet(c)
    return c


def cries():
    return (cultist_chant, cultist_howl)
