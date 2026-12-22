"""
The Venusian man-lizard struck off its balance, its leap, and its fall (docs/creature_models/venusian_man_lizard.md). Its suckers hold:
struck hard, its whole body goes back over two stumps that do not move, and sways upright again. To be out of the way it leaps "once on
both stumps". "Dying, it goes over backward on its planted suckers, and the last thing to stop moving is the tentacles."
"""

from __future__ import annotations

from math import pi, sin

import numpy as np

import biped
import venusian_man_lizard_arms as arms
from biped_blow import uncarried
from keykit import Channels, Clip

import venusian_man_lizard_tentacles as grown
from venusian_man_lizard_blade import ARM, follow, held
from venusian_man_lizard_blows import DOWN, _free, _open
from venusian_man_lizard_clips import FEET, MOVES, rest
from venusian_man_lizard_talk import GROW, alive, talk


def flung(peak, frames, pitch, spread):
    """The four ropes flung (pitch: forward and up to minus) and falling back, each bone after the one above."""
    def layer(f, ch):
        for j, k in enumerate(grown.TENTACLES):
            out = (1.0 if k in ('tenA', 'tenC') else -1.0) * (1.0 if k in ('tenC', 'tenD') else 0.4)
            for i, b in enumerate(grown.bones(k)):
                t = (f - 1.1 * i - 0.7 * j) / peak
                if t <= 0.0:
                    continue
                w = sin(0.5 * pi * t) if t < 1.0 else np.exp(-1.1 * (t - 1.0)) * np.cos(1.9 * (t - 1.0))
                w *= min(1.0, max(0.0, (frames - f) / 10.0))
                ch.add(b, (pitch * GROW[i] * w, 0.0, spread * out * GROW[i] * w))
    return layer


LIES = {'tube_at': np.array([0.5, 0.045, -1.02]), 'tube_way': np.array([0.22, 0.0, 1.0]), 'tube_edge': np.array([-1.0, 0.0, 0.0])}  # its tube, slipped from the strap
DROPPED = {'sword_at': np.array([-0.98, 0.03, -0.92]), 'sword_way': np.array([-0.62, 0.0, 0.78]), 'sword_edge': np.array([0.78, 0.0, 0.62])}  # and its sword, flat on the ground
STILL = {  # how each rope lies on the dead breast, bone by bone (pitch: down onto it to plus; roll: to its left to plus)
    'tenA': ((18, 5), (24, 10), (18, 12), (2, 6), (-9, -4), (-8, -12)),
    'tenB': ((20, -7), (22, -9), (20, -2), (0, 8), (-10, 14), (-6, 14)),
    'tenC': ((20, 16), (26, 22), (22, 20), (12, 8), (-4, -4), (-10, -12)),
    'tenD': ((18, -14), (27, -22), (22, -20), (10, -6), (-6, 6), (-9, 12)),
}


def _down(mod, sk, base, keys, lift=0.0):
    """A lying pose's hips raised or lowered so that its back rests on the ground, whatever its arms and what it carried do."""
    loose = [n for n in sk.names if n in ('sword', 'tube', 'pouch') or n.startswith(('fore', 'hand', 'f1', 'f2', 'th', 'ten', 'arm', 'shin', 'foot', 'toe')) and not n.startswith('thigh')]
    ch = Channels({k: np.asarray(v, float) for k, v in {**base, **keys}.items()})
    return dict(keys, hips=np.asarray(keys['hips'], float) + [0.0, lift - biped.lowest(mod, sk, ch, skip=loose), 0.0])


def _fallen(mod, sk, keys, s, way, long=0.94):
    """An arm fallen open: `long` of its length out from its shoulder along `way`, its back on the ground and its palm up."""
    from biped_blow import arm
    from venusian_man_lizard_hold import show
    at = biped.shoulder(mod, sk, keys, s)
    out = at + np.asarray(way, float) / np.linalg.norm(way) * arm(mod) * long
    out[1] = 0.075
    side = 1.0 if s == 'L' else -1.0
    return show(mod, sk, dict(keys, **{'hand' + s: out, 'elbow' + s: (0.2 * side, 1.0, 0.5)}), s, palm=(0.0, 1.0, 0.2))


def stagger(sk, mod):
    """Thrown back over its planted stumps, the arms flung out for a hold; the suckers keep it; it sways forward past upright, and stands."""
    f = MOVES['stagger']['frames']
    b = mod.base(sk, hang=False)
    c = Clip('stagger', f, base=b)
    r = {k: v for k, v in rest(b).items() if k not in ARM}
    c.key(0, **r)
    back = dict(r, hips=(0.02, -0.05, -0.15), hips_rot=(-13, 5, 3), spine=(-5, 2, 0), chest=(-9, 5, -3), neck=(6, -4, 0), head=(-12, -5, 4), jaw=(14, 0, 0))
    back = _open(mod, sk, back, (0.44, -0.24, 0.22), (0.0, -0.7, 0.7), curl=2.0)
    c.key(7, ease='out', **back)
    c.key(12, ease='smooth', **dict(back, hips=(0.02, -0.06, -0.13), head=(-4, -6, 2), jaw=(8, 0, 0)))
    over = dict(r, hips=(-0.01, -0.04, 0.05), hips_rot=(6, -3, -1), spine=(3, 0, 0), chest=(4, -3, 1), neck=(-2, 2, 0), head=(-3, 3, -1), jaw=(3, 0, 0))
    c.key(23, ease='smooth', **over)
    c.key(f, ease='smooth', **r)
    follow(c, mod, sk, [(7, (-0.68, 1.26, 0.14), (-0.5, 0.45, 0.75), DOWN, 'out'), (13, (-0.67, 1.2, 0.12), (-0.5, 0.25, 0.85), DOWN), (24, (-0.48, 0.96, 0.24), (-0.12, -0.05, 1.0), DOWN)],
           let=(2.0, 5.0))
    for a in FEET:
        c.plant(a, 0, f)
    c.layer(flung(7.0, f, -17.0, 11.0)).layer(talk(f, loop=False, loud=0.8, quick=1.8))
    return c.layer(alive(f, loop=False, blinks=(4, 20), sniff=0.6))


def evade(sk, mod):
    """It leaps once on both stumps: down on them, off the ground, the stumps drawn up and the ropes left behind it, and down again on both
    at once, flat, sinking into it."""
    m = MOVES['evade']
    f = m['frames']
    b = mod.base(sk, hang=False)
    c = Clip('evade', f, base=b)
    r = rest(b)
    arms_ = lambda keys, out, up, on: _free(mod, sk, _free(mod, sk, keys, 'L', (0.17 + out, -0.6 + up, 0.22 + on)), 'R', (0.16 + out, -0.62 + up, 0.17 + on))  # noqa: E731
    c.key(0, **r)
    c.key(2, ease='out', **arms_(dict(r, hips=(0.0, -0.12, -0.02), hips_rot=(7, 0, 0), chest=(5, 0, 0), neck=(-3, 0, 0), head=(-5, 0, 0)), 0.03, 0.0, -0.1))
    c.key(6, ease='out', **arms_(dict(r, hips=(0.0, 0.17, 0.0), hips_rot=(-2, 0, 2), chest=(-3, 0, 1), neck=(0, 0, 0), head=(2, 0, 0)), 0.16, 0.14, 0.02))
    c.key(9, ease='smooth', **arms_(dict(r, hips=(0.0, 0.2, -0.01), hips_rot=(8, 0, 0), chest=(5, 0, 0), neck=(-1, 0, 0), head=(0, 0, 0)), 0.2, 0.2, 0.0))
    c.key(14, ease='in', **arms_(dict(r, hips=(0.0, -0.04, 0.01), hips_rot=(4, 0, -1), chest=(2, 0, 0), neck=(-2, 0, 0), head=(-2, 0, 0)), 0.12, 0.08, -0.02))
    c.key(18, ease='out', **arms_(dict(r, hips=(0.0, -0.17, 0.03), hips_rot=(10, 0, 0), chest=(7, 0, 0), neck=(-3, 0, 0), head=(3, 0, 0)), 0.06, 0.0, 0.02))
    c.key(f, ease='smooth', **r)
    up = {0: (0.0, 0.0), 2: (0.0, 0.0), 4: (0.07, 26.0), 6: (0.26, 30.0), 9: (0.42, 10.0), 11.5: (0.26, -6.0), 14: (0.0, 0.0), f: (0.0, 0.0)}
    fs = sorted(up)

    def feet(t, ch):
        for s, late in (('L', 0.0), ('R', 0.5)):
            u = max(0.0, min(float(f), t - late))
            y, tip = (float(np.interp(u, fs, [up[k][i] for k in fs])) for i in (0, 1))
            ch.add('foot' + s, (0.03 * y * (1 if s == 'L' else -1), y, 0.16 * y))
            ch.add('foot' + s + '_rot', (tip, 0.0, 0.0))
            ch.add('toe' + s, (max(0.0, tip) * 0.6,))
    c.layer(feet)

    def ropes(t, ch):  # left behind going up, thrown up coming down
        w = min(1.0, max(0.0, (f - t) / 8.0))
        for j, k in enumerate(grown.TENTACLES):
            for i, bone in enumerate(grown.bones(k)):
                u = t - 0.7 * i - 0.4 * j
                p = float(np.interp(u, (0, 5, 12, 17, 26), (0.0, 7.0, -17.0, 6.0, 0.0)))
                ch.add(bone, (p * GROW[i] * w, 0.0, -0.3 * p * GROW[i] * w * (1 if k in ('tenA', 'tenC') else -1)))
    c.mark(footL=14, footR=15)
    return c.layer(ropes).layer(alive(f, loop=False, blinks=(15,), sniff=0.5))


def death(sk, mod):
    """Struck, it goes rigid; then over backward like a felled post, the suckers holding to the ground: its knees give, it sits, it is down
    on its back with its stumps still planted before it, and the arms fall open. The ropes go on for a while: they rise and turn, one
    after another, slower, and the last of them is laid down."""
    f = MOVES['death']['frames']
    b = mod.base(sk, hang=False)
    c = Clip('death', f, base=b)
    r = {k: v for k, v in rest(b).items() if k not in ARM}
    c.key(0, **r)
    struck = dict(r, hips=(0.0, 0.0, -0.04), hips_rot=(-5, 3, 1), spine=(-4, 0, 0), chest=(-8, 4, -2), neck=(-4, 0, 0), head=(-14, 6, -3), jaw=(16, 0, 0))
    c.key(6, ease='out', **_open(mod, sk, struck, (0.34, -0.36, 0.3), (0.0, -0.6, 0.8), curl=2.0))
    tip = dict(r, hips=(0.01, -0.14, -0.33), hips_rot=(-30, 3, 1), spine=(-3, 0, 0), chest=(-4, 3, -2), neck=(8, 0, 0), head=(14, 4, -2), jaw=(12, 0, 0),
               kneeL=(0.3, 0.6, 1.0), kneeR=(-0.3, 0.6, 1.0))
    c.key(17, ease='in', **_open(mod, sk, dict(tip, elbowL=(0.7, 0.4, -0.6)), (0.46, -0.1, 0.34), (0.3, -0.4, 0.9), curl=4.0))
    sat = dict(tip, hips=(0.02, -0.72, -0.66), hips_rot=(-52, 3, 2), chest=(4, 3, -2), neck=(14, 0, 0), head=(18, 4, -2), kneeL=(0.35, 1.0, 0.7), kneeR=(-0.35, 1.0, 0.7))
    c.key(27, ease='linear', **_open(mod, sk, dict(sat, elbowL=(0.6, 0.8, -0.3)), (0.5, -0.02, 0.24), (0.4, -0.7, 0.6), curl=10.0))
    flat = uncarried(mod, dict(r, hips=(0.03, -0.9, -0.8), hips_rot=(-86, 4, 3), spine=(-2, 0, 0), chest=(-3, 2, 0), neck=(0, 4, 2), head=(-4, 12, 5), jaw=(18, 0, 0),
                               kneeL=(0.5, 1.0, 0.4), kneeR=(-0.4, 1.0, 0.4), curlL=(24.0,), curlR=(34.0,), thumbR=(10.0,)), 1.0, hips=False)
    flat = _down(mod, sk, b, flat)
    flat = _fallen(mod, sk, _fallen(mod, sk, dict(flat, loose=(0.0,)), 'L', (0.86, -0.2, -0.42)), 'R', (-0.95, -0.2, 0.02), long=0.88)
    laid = dict(flat)
    flat = {k: v for k, v in flat.items() if k not in ARM}
    open_ = [k for k in flat if k in ('handL', 'elbowL', 'bendL', 'curlL', 'thumbL', 'clavL')]
    c.key(37, ease='in', **{k: v for k, v in flat.items() if k not in open_})
    c.key(37, ease='smooth', **{k: flat[k] for k in open_})  # (its arms fall open as it goes over, not as it lands)
    c.key(42, ease='out', **dict(flat, hips=np.asarray(flat['hips'], float) + [0.0, 0.025, 0.0], chest=(4, 2, 0), head=(8, 12, 5)))
    c.key(49, ease='in', **flat)
    c.key(62, ease='smooth', **dict(flat, kneeL=(0.75, 0.9, 0.3), head=(-6, 20, 8), jaw=(12, 0, 0)))
    c.key(f, ease='smooth', **dict(flat, kneeL=(0.85, 0.85, 0.25), head=(-6, 22, 9), jaw=(10, 0, 0)))
    follow(c, mod, sk, [(6, (-0.6, 1.22, 0.24), (-0.3, 0.35, 0.9), DOWN, 'out'), (18, (-0.78, 1.18, -0.02), (-0.6, 0.6, 0.5), (0.0, -0.5, 1.0)), (28, (-0.83, 0.61, -0.7), (-0.85, 0.45, 0.1), (0.0, 0.0, 1.0), 'linear'),
                        (37, *held(mod, sk, laid), 'in')], end=laid, let=(2.0, 8.0), still=37)
    c.key(0, sword_on=(0.0,), **DROPPED).key(26, ease='hold', sword_on=(0.0,)).key(36, ease='in', sword_on=(1.0,))
    slung = dict(zip(('tube_at', 'tube_way', 'tube_edge'), (arms.TUBE_AT, arms.TUBE_WAY, (-1.0, 0.0, 0.0))))
    c.key(0, tube_on=(0.0,), **slung).key(14, ease='hold', tube_on=(0.0,)).key(34, ease='in', tube_on=(1.0,), **LIES)

    def last(t, ch):  # the ropes: thrown up as it falls, then turning on in the air, each stilled later than the one before, and laid down
        for j, k in enumerate(grown.TENTACLES):
            stop = (52, 59, 67, 77)[j]
            for i, bone in enumerate(grown.bones(k)):
                u = t - 1.2 * i
                fall = float(np.interp(u, (0, 8, 20, 36), (0.0, -8.0, -14.0, 4.0)))
                live = float(np.interp(t, (0, 10, 40, stop), (0.0, 0.8, 1.0, 0.0)))
                a = 2 * pi * (t / 60.0) * (1.5 - 0.5 * min(1.0, t / 70.0)) - 0.8 * i + 1.7 * j
                lay = float(np.interp(u, (26, stop - 6), (0.0, 1.0)))
                lay = lay * lay * (3 - 2 * lay)
                own = np.asarray(ch.v(bone), float) + [fall * GROW[i], 0.0, 0.0]
                rest_ = np.array([STILL[k][i][0], 0.0, STILL[k][i][1]], float)
                ch[bone] = own + (rest_ - own) * lay + np.array([11.0 * sin(a) - 5.0 * lay, 0.0, 10.0 * sin(a + 1.3)]) * live * GROW[i]
    c.layer(last)
    return c.layer(alive(f, loop=False, blinks=(5,), sniff=0.3))


def made():
    return (stagger, evade, death)
