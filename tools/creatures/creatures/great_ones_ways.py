"""
How the Great One's clips are keyed, and what never stops in it (docs/creature_models/great_ones.md): a dancer's arms, that lead from the
elbow and end in the fingers; a trunk that turns against its hips; and the air, that hangs its cloth and its hair in its first phase and has
hold of them in its second. The beats, the arms and the hands are keyed with what Hypnos's are (hypnos_ways.py).

    aired(c, turns)          the wave that runs down all that hangs or streams: whole turns of it through the clip
    lived(c, mod)            what never stops: the breath, the hands that finger the air; the drift of a body hung in the sky
    turning((f, deg), ...)   how far round it is, frame by frame
    whirled(c, way)          the whole of it turned about its middle so, its arms with it, and all that hangs on it dragged after and flung out
    spotted(c, way)          and its face kept on you as it goes round, as a dancer keeps hers
    bearing(b, r, up)        an arm held out by the compass: `b` degrees from straight ahead to its own side, `r` out, `up` from the shoulder
    extremes(sk)             the rig at its extremes, for the look at how the skin bends (check.py --clip extremes)
"""

from __future__ import annotations

from math import cos, radians, sin, tau

import numpy as np
from scipy.interpolate import PchipInterpolator

import great_ones as made
from hypnos_ways import _beat, arms, elbows, face, hand, hands, led, palms, smooth, staged, strung, swept  # noqa: F401
from rig import euler, qrot


def aired(c, turns, strong=None):
    """`strong(f)`: the wave's strength a frame in place of the carried."""

    def layer(f, ch):
        beat, much = (float(v) for v in ch.v('wave', (0.0, 0.0)))
        ch['wave'] = np.array([beat + tau * turns * f / c.frames, much if strong is None else strong(f)])
    c.layer(layer)
    return c


def turning(*keys):
    """How far round it is by frame f: through (frame, degrees) without ever going back, + to its left."""
    at, way = zip(*keys)
    through = PchipInterpolator(at, way)
    return lambda f: float(through(min(max(f, at[0]), at[-1])))


def _dragged(way, frames):
    """What a turn does to all that hangs on it: dragged round after it and flung out, each on a spring of its own, so that both come late
    and swing on when the turn has stopped."""
    out, x, v = [], np.zeros(2), np.zeros(2)
    for f in range(frames + 1):
        speed = way(f) - way(f - 1.0)
        pull = np.array([np.clip(0.085 * speed, -1.5, 1.5), min(1.5, 0.085 * abs(speed))])
        v = v * np.array([0.80, 0.84]) + (pull - x) * np.array([0.060, 0.050])
        x = x + v
        out.append(x * [1.0, 1.0 if x[1] > 0.0 else 0.0])
    return np.array(out)


def whirled(c, way, share=1.0):
    """The whole of it turned about its own middle by `way(f)` degrees (`turning`), its arms with it; its feet are stepped round apart
    (great_ones_feet.py). A clip that ends as it is carried ends on whole turns, what hangs let go by its last frames."""
    swings = _dragged(way, c.frames)

    def layer(f, ch):
        yaw = way(f)
        q = euler(0.0, yaw, 0.0)
        ch.add('root_rot', (0.0, yaw, 0.0))
        for s in 'LR':
            for name in ('hang', 'elbow'):
                ch[name + s] = qrot(q, ch.v(name + s))
        i = min(int(f), c.frames - 1)
        ch['spin'] = share * (swings[i] + (swings[i + 1] - swings[i]) * (f - i)) * (1.0 if c.loop else smooth(0, 6, f) * smooth(c.frames, c.frames - 9, f))
    c.layer(layer)
    return c


def spotted(c, way, much=1.0):
    """A dancer's eyes: they stay on you as the body goes from under them, then are whipped round and are on you again."""
    def layer(f, ch):
        off = (way(f) + 180.0) % 360.0 - 180.0
        held = -off * smooth(175.0, 55.0, abs(off)) * much
        ch.add('neck', (0.0, 0.38 * held, 0.0))
        ch.add('head', (0.0, 0.62 * held, 0.0))
    c.layer(layer)
    return c


def bearing(b, r, up):
    a = radians(b)
    return (r * sin(a), up, r * cos(a))


def _still(c, f):
    return 1.0 if c.loop else smooth(0, 12, f) * smooth(c.frames - 1, c.frames - 14, f)


def lived(c, mod, share=None):
    """What never stops, laid under a clip: it comes in after its first frames and is gone by its last."""
    hung = int(round(mod.STAGE[0]))

    def layer(f, ch):
        e = _still(c, f) * (share(f) if share else 1.0)
        b = _beat(c, f, 170 if not hung else 120, 0.4)
        ch['morph_breath'] = ch.v('morph_breath', (0.0,)) + e * (0.5 + 0.5 * b)
        ch.add('chest', (-0.8 * e * b, 0.0, 0.5 * e * _beat(c, f - 14, 230, 2.0)))
        ch.add('clavL', (0.0, 0.0, 1.0 * e * _beat(c, f - 8, 170, 0.4)))
        ch.add('clavR', (0.0, 0.0, -1.0 * e * _beat(c, f - 15, 170, 0.4)))
        ch.add('head', (0.7 * e * _beat(c, f - 20, 170, 0.4), 0.0, 0.7 * e * _beat(c, f, 230, 3.1)))
        for s, m, seed in (('L', 1.0, 0.0), ('R', -1.0, 2.2)):
            wide = 0.022 if hung else 0.012
            ch.add('hang' + s, wide * e * np.array([0.7 * m * _beat(c, f, 210, seed + 1.0), 1.2 * _beat(c, f, 150, seed), _beat(c, f, 240, seed + 0.6)]))
            ch.add('wrist' + s, e * np.array([5.0 * _beat(c, f - 12, 150, seed), 2.0 * _beat(c, f, 240, seed + 2.0), 3.0 * m * _beat(c, f, 210, seed + 1.4)]))
            own = np.array([(5.0 if hung else 4.0) * _beat(c, f - 11 * i, 140, seed) for i in range(4)])
            ch['fingers' + s] = ch.v('fingers' + s, np.zeros(4)) + e * own
        if hung:  # hung in the sky: the whole of it rises and sinks and leans a little on the air, the legs last
            up, lean = _beat(c, f, 150, 1.0), _beat(c, f, 260, 2.6)
            ch.add('hips', (0.030 * e * lean, 0.034 * e * up, 0.018 * e * _beat(c, f, 220, 0.3)))
            ch.add('hips_rot', (1.4 * e * _beat(c, f - 10, 220, 0.3), 1.6 * e * _beat(c, f, 300, 1.2), -1.4 * e * lean))
            for s, late in (('L', 16), ('R', 30)):
                ch.add('print' + s, e * np.array([0.030 * _beat(c, f - late, 260, 2.6), 0.034 * _beat(c, f - late, 150, 1.0), 0.030 * _beat(c, f - late, 220, 0.3)]))
                ch.add('tip' + s, (4.0 * e * _beat(c, f - late - 8, 150, 1.0),))
    c.layer(layer)
    return c


def extremes(sk):
    """The rig at its extremes: a clip of a frame a pose."""
    from keykit import Clip
    made.STAGE[0] = 0
    b = made.base(sk)
    home = {s: np.array(b['print' + s], float) for s in 'LR'}
    up = dict(**arms(L=(0.18, 1.22, 0.10), R=(0.10, 1.26, -0.05)), **elbows(L=(1.0, 0.0, -0.3), R=(1.0, 0.0, -0.3)))
    poses = [
        {}, up,
        {**arms(L=(-0.10, -0.10, 1.25), R=(0.05, 0.20, 1.24)), **elbows(L=(0.7, -0.6, 0.0), R=(0.7, -0.6, 0.0)), **hands(fingers=(70, 75, 80, 85), thumb=30)},
        {**arms(L=(1.28, 0.05, -0.10), R=(1.20, 0.10, -0.45)), **elbows(L=(0.0, -0.5, -1.0), R=(0.0, -0.5, -1.0))},
        {**arms(L=(-0.55, -0.30, 0.42), R=(-0.50, -0.42, 0.50)), **elbows(L=(0.9, -0.5, 0.2), R=(0.9, -0.5, 0.2))},
        {'hips': (0.0, -0.70, 0.02), 'spine': (6, 0, 0), 'bowL': (0.9, 0.0), 'bowR': (0.9, 0.0), 'tipL': (12.0,), 'tipR': (12.0,)},
        {'printL': home['L'] + [0.05, 1.05, 0.95], 'tipL': (30.0,), 'hips': (0.0, -0.05, -0.1), 'chest': (-8, 0, 0)},
        {'printR': home['R'] + [-0.05, 0.75, -1.35], 'tipR': (60.0,), 'hips': (0.05, -0.10, 0.1), 'chest': (10, 0, 0)},
        {'spine': (12, 24, 6), 'chest': (10, 26, 8), 'neck': (0, 14, 0), 'head': (-6, 26, 0)},
        {'neck': (-16, -14, 6), 'head': (-24, -20, 8), 'jaw': (26, 0, 0), 'morph_round': (0.6,)},
    ]
    c = Clip('extremes', len(poses), base=b)
    used = {k for p in poses for k in p}
    for f, keys in enumerate(poses):
        c.key(f, ease='hold', **{k: np.atleast_1d(np.asarray(keys.get(k, b.get(k, np.zeros(3))), float)) for k in used})
    return c
