"""
The Dunwich Horror's carried pose, what never rests in it, and its creep (docs/creature_models/dunwich_horror.md). "all a-tossin' an'
openin' an' shuttin'": every clip, the idle too, has each trunk writhe in a wave of its own down its length and toss at its root, and
each maw open and shut in a time of its own; the ropes of the egg writhe (two morphs a quarter wave apart, so the squirm travels along
them). A clip that does not loop has all this eased in from its first frames and out over its last, so it opens and closes on the carried
pose. The legs creep in travelling waves from front to back, each leg in it by where it stands, the left side half a wave from the
right: a leg half shuts as it lifts (its fan folded in, its foot drawn up into its shin: `shut<i>`) and treads out wide.
"""

from __future__ import annotations

from math import cos, pi, sin, tau

import numpy as np

import dunwich_horror_limbs as limbs
from dunwich_horror_morphs import MORPHS

TRUNK_REST = (0.0, 0.0, 0.0, 0.0)  # each trunk carried as it lies at rest (dunwich_horror_rig.py), no two alike: (lift, swing, curl, roll) degrees past that
MAW_HALF = 0.5  # each maw carried half open
MAW_SHUT, MAW_OPEN = 0.38, 1.22  # its lip's swell shut and wide open
FAN_IN = 0.12  # what a shut foot loses of its breadth (the fan itself keeps limbs.SHUT of its)
TOSS = 6.5  # degrees each trunk's bone writhes
EASE = 12  # frames a clip that does not loop eases its life in, and out

# each leg's place in the creep, a share of the cycle: a wave from front to back along each side, the right half a wave from the left, and each leg let
# off it by as little as keeps its fan from treading on the next one's as they pass (walking, running and turning; found by search, 2026-12-24)
PHASE = np.array([0.00, 0.16, 0.16, 0.37, 0.54, 0.53, 0.60, 0.17, 0.11, 0.91, 0.69, 0.78, 0.03, 0.28, 0.38, 0.56, 0.07, 0.94, 0.92, 0.89])


def carried():
    b = {'lean': np.zeros(3), 'lift': np.zeros(3), 'slump': np.zeros(1), 'look': np.zeros(3), 'brow': np.zeros(1), 'gape': np.zeros(1)}
    for i, leg in enumerate(limbs.LEGS):
        b[f'sole{i}'] = np.array(leg['ground'], float)
        b[f'shut{i}'] = np.zeros(1)
    for j in range(limbs.NTRUNKS):
        b[f'trunk{j}'] = np.array(TRUNK_REST)
        b[f'tw{j}'] = np.zeros(2 * limbs.TRUNK_BONES)
        b[f'reach{j}'] = np.ones(1)
        b[f'maw{j}'] = np.array([MAW_HALF])
        b[f'lead{j}'] = np.zeros(1)
    for k in range(limbs.NROPES):
        b[f'rope{k}'] = np.zeros(2 * limbs.ROPE_BONES)
    for name in MORPHS:
        b['morph_' + name] = np.zeros(1)
    return b


def smooth(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def ease(c, f):
    """How much of the life a clip carries at frame f: whole in a loop; in a clip that does not, eased in and out over its ends."""
    if c.loop:
        return 1.0
    return smooth(f / EASE) * smooth((c.frames - f) / EASE)


def life(c, amount=1.0, toss=1.0, maws=1.0, calm=None):
    """Lays what never rests on clip `c` (scaled by `amount`; the trunks' tossing by `toss`, the maws' working by `maws`): periods that go
    a whole number of times into the clip, so a loop closes. `calm` (from, to): frames the trunks writhe least (a blow's aimed maws)."""
    F = c.frames

    def calmed(f):
        if not calm:
            return 1.0
        a, b = calm
        return 1.0 - 0.85 * smooth((f - a + 8) / 8) * smooth((b + 8 - f) / 8)

    def turns(per):  # a whole number of cycles in the clip, about `per` frames each
        return max(1, round(F / per))

    def layer(f, ch):
        e = ease(c, f) * amount
        if e <= 0.0:
            return
        u = f / F
        for j in range(limbs.NTRUNKS):
            n1, n2 = turns(96 + 13 * (j % 5)), turns(140 + 17 * (j % 3))
            p1, p2 = 1.7 * j + 0.4, 2.3 * j + 1.1
            tw = np.zeros((limbs.TRUNK_BONES, 2))
            for k in range(limbs.TRUNK_BONES):
                tw[k, 0] = TOSS * sin(tau * n1 * u + p1 - 0.85 * k)
                tw[k, 1] = TOSS * 0.8 * sin(tau * n2 * u + p2 - 0.7 * k)
            t = e * toss * calmed(f)
            ch.add(f'tw{j}', (tw * t).ravel())
            ch.add(f'trunk{j}', np.array([5.0 * sin(tau * n2 * u + p1), 4.0 * sin(tau * n1 * u + p2), 0.0, 6.0 * sin(tau * n1 * u + p1 + 1.0)]) * t)
            nm = turns(70 + 11 * ((j * 7) % 6))
            ch.add(f'maw{j}', [0.5 * sin(tau * nm * u + 2.9 * j) * e * maws])
        for k in range(limbs.NROPES):  # the loose ropes feel about them, each in its own time
            n1, n2 = turns(80 + 11 * (k % 4)), turns(110 + 13 * (k % 5))
            ch.add(f'rope{k}', np.array([[10.0 * sin(tau * n1 * u + 2.1 * k - 0.9 * i), 9.0 * sin(tau * n2 * u + 1.3 * k - 0.8 * i)] for i in range(limbs.ROPE_BONES)]).ravel() * e * toss)
        nq = turns(90)
        ch.add('morph_quiver', [0.8 * sin(tau * nq * u) * e])
        ch.add('morph_quiver2', [0.8 * cos(tau * nq * u) * e])
        nb = turns(240)
        ch.add('lift', np.array([0.0, 0.05 * sin(tau * nb * u), 0.0]) * e)
        ch.add('lean', np.array([0.8 * sin(tau * nb * u + 1.0), 0.6 * sin(tau * nb * u), 0.7 * sin(tau * nb * u + 2.0)]) * e)
    c.layer(layer)
    return c


def swells(c):
    """The last layer of every clip: each fan's, foot's and maw's swell from its channels (`shut<i>`, `maw<j>`), the bones' own (scales.py)."""
    def layer(f, ch):
        for i in range(limbs.NLEGS):
            s = float(np.clip(np.asarray(ch.get(f'shut{i}', 0.0)).ravel()[0], 0.0, 1.0))
            fan = 1.0 - (1.0 - limbs.SHUT) * s
            ch[f'scale_sole{i}'] = np.array([fan, 1.0, fan])
            ch[f'scale_foot{i}'] = np.array([1.0 - FAN_IN * s, 1.0 - limbs.DRAW * s, 1.0 - FAN_IN * s])
        for j in range(limbs.NTRUNKS):
            o = float(np.clip(np.asarray(ch.get(f'maw{j}', MAW_HALF)).ravel()[0], 0.0, 1.0))
            ch[f'scale_{limbs.MAWS[j]}'] = np.full(3, MAW_SHUT + (MAW_OPEN - MAW_SHUT) * o)
    c.layer(layer)
    return c


def _hermite(t):
    return t * t * (3 - 2 * t)


def _shut(s):
    """How shut a leg is at share `s` of its swing: folding as it lifts, shut through the air, open wide again as it treads."""
    return smooth(s / 0.3) * smooth((1.0 - s) / 0.3)


def tread(i, v, duty, stride, angle, lift):
    """Leg i at share `v` of its own cycle: (where its sole's middle is, how shut it is). In its stance (`v` < `duty`) it is held on the
    ground as the body goes `stride` metres ahead and turns `angle` radians to its left a cycle; then it swings forward through the air."""
    g = np.array(limbs.LEGS[i]['ground'], float)
    if v < duty:
        k, up, s = 0.5 - v / duty, 0.0, 0.0
    else:
        s = (v - duty) / (1.0 - duty)
        k, up = -0.5 + _hermite(s), lift * sin(pi * s)
    a, dz = angle * duty * k, stride * duty * k
    ca, sa = cos(a), sin(a)
    return np.array([g[0] * ca + g[2] * sa, up, -g[0] * sa + g[2] * ca + dz]), _shut(s) if v >= duty else 0.0


def gait(c, duty, lift, angle=0.0, sway=1.0, wide=None):
    """The creep laid on clip `c` (a loop: its `stride` metres a cycle ahead, or `angle` radians a cycle round to its left): each leg
    by its phase, its landing marked (its sole's anchor: render/models/modelSteps.ts lays a print, raises dust and is heard there) and,
    walking, its stance planted (keykit's check: nothing slides). `wide`: how many metres further out than at rest a leg treads, by leg."""
    F = c.frames

    def layer(f, ch):
        u = f / F
        for i in range(limbs.NLEGS):
            v = (u - PHASE[i]) % 1.0
            p, s = tread(i, v, duty, c.stride if not angle else 0.0, angle, lift)
            ch[f'sole{i}'] = p + limbs.LEGS[i]['out'] * (wide or {}).get(i, 0.0)
            ch[f'shut{i}'] = np.array([s])
        ch.add('lift', np.array([0.0, -0.04 * cos(2 * tau * u), 0.0]) * sway)
        ch.add('lean', np.array([3.0, 0.0, 1.2 * sin(tau * u)]) * sway if not angle else np.array([0.0, 2.0, 1.2 * sin(tau * u)]) * sway)
    c.layer(layer)
    c.mark(**{f'sole{i}': int(round(PHASE[i] * F)) % F for i in range(limbs.NLEGS)})
    if not angle:
        for i in range(limbs.NLEGS):
            a = int(np.ceil(PHASE[i] * F)) + 1
            c.plant(f'sole{i}', a, a + int(np.floor(duty * F)) - 2)
    return c
