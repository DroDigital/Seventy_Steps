"""
What the Crawling Chaos's clips are keyed with (docs/creature_models/nyarlathotep.md, Phase 20e): how it stands, and what never stops. It stoops over whoever
is before it, four of its hands on the floor and six about their own business; none of the ten keeps another's time, and under the hem the small ones are
always going somewhere. Wrists are in the model's space, metres; its left is +x, it faces +z.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

import nyarlathotep_eldritch_pieces as at
from keykit import Clip
from zkauba_kit import GAME, LEAST, bump, held, path, rung, smooth  # noqa: F401

ID = 'nyarlathotep_eldritch'
MOVES = GAME[ID]['moves']
ARMS = range(at.COUNT)
FLOOR = (4, 5, 8, 9)  # the hands it goes on
FREE = (0, 1, 2, 3, 6, 7)
WRIST = 0.255  # a wrist's height over a hand that bears


def hand(a, e, p, n, c=16.0, s=2.0, d=(0.0,) * 6, ride=1.0, fix=0.0, z=1.0):
    """An arm as it is held: its wrist, and the ways its elbow, its fingers and its palm go."""
    return dict(a=a, e=e, p=p, n=n, c=(c,), s=(s,), d=d, ride=(ride,), fix=(fix,), z=(z,))


def down(x, z, p, e, c=20.0, s=7.0):
    """A hand set down on the floor."""
    return hand((x, WRIST, z), e, (p[0], -0.26, p[1]), (0.10 * p[0], -1.0, 0.10 * p[1]), c, s, (4.0, -4.0, 0.0, 2.0, 6.0, 8.0), ride=0.0)


REST = {
    0: hand((1.48, 1.02, 0.90), (0.85, 0.35, -0.45), (0.10, -0.92, 0.38), (-0.72, -0.05, -0.60), 26.0, 3.0, (0.0, -10.0, -2.0, 6.0, 12.0, 16.0)),  # hanging, long
    1: hand((-1.52, 1.66, 1.32), (-0.80, -0.55, -0.25), (-0.10, 0.34, 0.93), (0.34, 0.86, -0.28), 22.0, 6.0, (0.0, -14.0, -4.0, 0.0, 14.0, 0.0)),  # palm up: come
    2: hand((0.96, 2.66, 1.46), (0.90, -0.40, 0.25), (-0.50, 0.86, 0.00), (-0.62, -0.36, -0.70), 30.0, 5.0, (0.0, -8.0, 0.0, 0.0, 12.0, 0.0)),  # at its neck, feeling along the rim
    3: hand((-1.18, 0.98, 1.46), (-0.90, 0.35, -0.20), (0.14, -0.78, 0.60), (0.48, -0.42, -0.76), 34.0, 3.0, (0.0, -6.0, 4.0, 8.0, 10.0, 12.0)),
    4: down(0.72, 1.86, (0.24, 0.97), (0.60, 0.80, 0.0)),
    5: down(-0.58, 1.66, (-0.16, 0.98), (-0.60, 0.80, 0.0)),
    6: hand((0.74, 4.34, 0.60), (-0.10, -0.20, 0.95), (0.86, 0.34, -0.36), (-0.36, -0.10, -0.92), 40.0, 5.0, (0.0, -6.0, 0.0, 0.0, 8.0, 0.0), fix=1.0),  # hooked over the rim, from within
    7: hand((-0.44, 3.62, 0.94), (-0.55, 0.75, 0.30), (-0.16, -0.96, 0.10), (0.05, 0.10, -0.99), 24.0, 4.0, (0.0, -4.0, 2.0, 6.0, 10.0, 14.0), fix=1.0),
    8: down(2.05, 0.04, (0.84, 0.54), (0.10, 1.00, -0.30)),
    9: down(-1.88, 1.06, (-0.62, 0.78), (-0.30, 1.00, -0.10)),
}
KEYS = ('a', 'e', 'p', 'n', 'c', 's', 'd', 'ride', 'fix', 'z')
STOOP = dict(hips=(0.0, 0.0, -0.10), hips_rot=(3.0, 0.0, 0.0), spine=(9.0, 0.0, 0.0), chest=(13.0, 2.0, 0.0), hood=(18.0, 0.0, 5.0))


class Chaos(Clip):
    """A clip of its: what draws it, or an arm of it, small is each bone's own swell too (scales.py)."""

    def at(self, f):
        ch = super().at(f)
        grow = max(float(ch.v('grow', (1.0,))[0]), LEAST)
        import nyarlathotep_eldritch_rig as rig_
        for k in ARMS:
            z = max(float(ch.v(f'z{k}', (1.0,))[0]), LEAST) * grow
            if z != 1.0:
                for b in rig_.arm_bones(k):
                    ch['scale_' + b] = np.full(3, z)
        small = np.maximum(ch.v('creepz', np.ones(at.CREEPERS)), LEAST) * grow
        for j, names in enumerate(rig_.CREEPS):
            for b in names:
                ch['scale_' + b] = np.full(3, small[j])
        face = max(float(ch.v('face_z', (0.0,))[0]), LEAST)
        ch['scale_mask'] = ch['scale_pshent'] = np.full(3, face)
        ch['scale_lobes'] = np.full(3, max(float(ch.v('burns', (0.0,))[0]), LEAST) * grow)
        for b in ('hips', 'spine', 'chest', 'hood', *rig_.TAILS_ALL, *rig_.CAPES, 'whirl'):
            ch['scale_' + b] = ch.v('scale_' + b, (1.0, 1.0, 1.0)) * grow
        return ch


def put(k, w):
    return {f'{n}{k}': np.ravel(np.asarray(v, float)) for n, v in w.items()}


def rest():
    """Every channel the clips key, as it stands."""
    out = {k: np.asarray(v, float) for k, v in STOOP.items()}
    out.update(sweep=np.zeros(2), bell=np.zeros(1), twirl=np.zeros(1), capeL=np.zeros(2), capeR=np.zeros(2), root_rot=np.zeros(3), stand=np.zeros(3))
    out.update(creep=np.zeros(3 * at.CREEPERS), creepc=np.zeros(at.CREEPERS), creepz=np.ones(at.CREEPERS), grow=np.ones(1), face_z=np.zeros(1), burns=np.zeros(1), scale_hood=np.ones(3))
    for k in ARMS:
        out.update(put(k, REST[k]))
    return out


def shot(name, **tracks):
    """A clip played once, from how it stands and back to it: each track a list of (frame, value[, ease])."""
    c = Chaos(name, MOVES[name]['frames'] if name in MOVES else tracks.pop('frames'), base=rest())
    return led(c, **tracks)


def led(c, **tracks):
    for channel, keys in tracks.items():
        for f, v, *ease in [(0, c.base[channel]), *keys, (c.frames, c.base[channel])]:
            c.key(f, *ease, **{channel: np.ravel(np.asarray(v, float))})
    return c


def looped(name, n, stride=0.0):
    return Chaos(name, n, loop=True, stride=stride, base=rest())


def arm(c, k, *keys, end=True, leaves=0):
    """An arm led through ways of holding it: (frame, {what differs from how it is carried}[, ease]), from how it is carried (left at frame `leaves`) and back."""
    was = dict(REST[k])
    way = [(0, {}), *([(leaves, {})] if leaves else []), *keys, *([(c.frames, {})] if end else [])]
    for f, w, *ease in way:
        c.key(f, *(ease or ['smooth']), **put(k, {**was, **{n: (v if np.ndim(v) else (v,)) for n, v in w.items()}}))
    return c


def turns(c, per):
    """How far round a thing that takes about `per` frames has gone at a frame (radians): a whole number of times in a clip."""
    per = c.frames / max(1, round(c.frames / per))
    return lambda f: tau * f / per


def _go(t, ph):
    """A beat that begins at nought, whatever its place among the others."""
    return sin(t + ph) - sin(ph)


PER = (170.0, 210.0, 140.0, 190.0, 230.0, 160.0, 250.0, 180.0, 200.0, 150.0)  # frames each arm takes to go about: none keeps another's time


def lives(c, much=1.0, arms=ARMS, floor=1.0):
    """What never stops: every arm about its own business, its fingers one after another; the cloth breathing with nobody in it; the small hands at the hem.
    `much`: how much of it, a number or of the frame; `floor`, of the hands that bear (their fingers only)."""
    beats = {k: (turns(c, PER[k]), turns(c, PER[k] * 0.62)) for k in ARMS}
    slow, slower = turns(c, 210.0), turns(c, 420.0)
    creeps = [turns(c, 60.0 + 7.0 * (j % 5)) for j in range(at.CREEPERS)]

    def layer(f, ch):
        m = much(f) if callable(much) else much
        for k in arms:
            t, u = beats[k][0](f), beats[k][1](f)
            if k in FREE:
                r = 0.10 if k < 4 else 0.035
                ch.add(f'a{k}', (r * m * _go(t, 1.1 * k), 0.8 * r * m * _go(u, 0.7 * k), r * m * _go(t, 2.3 + 0.6 * k)))
                ch.add(f'p{k}', (0.10 * m * _go(u, k), 0.08 * m * _go(t, 1.9 * k), 0.06 * m * _go(u, 2.0 + k)))
                ch.add(f'd{k}', [m * 13.0 * _go(u, 0.8 * k - 0.75 * i) for i in range(6)])
                ch.add(f's{k}', (2.5 * m * _go(t, k),))
            else:
                ch.add(f'd{k}', [m * floor * (3.0 if i == 0 else 9.0) * max(0.0, _go(2 * u, 0.9 * k - 0.8 * i)) * -1.0 for i in range(6)])  # (drumming on the floor)
        ch.add('hips', (0.030 * m * _go(slower(f), 0.0), 0.014 * m * _go(slow(f), 0.6), 0.022 * m * _go(slow(f), 1.8)))
        ch.add('spine', (1.1 * m * _go(slow(f), 0.4), 1.2 * m * _go(slower(f), 0.9), 1.2 * m * _go(slower(f), 0.3)))
        ch.add('chest', (1.3 * m * _go(slow(f), 0.0), 2.4 * m * _go(slower(f), 0.4), 1.4 * m * _go(slower(f), 2.0)))
        ch.add('bell', (1.3 * m * _go(slow(f), 1.2),)).add('sweep', (1.6 * m * _go(slower(f), 1.1), 1.4 * m * _go(slow(f), 2.2)))
        ch.add('capeL', (1.6 * m * _go(slow(f), 0.5), 2.0 * m * _go(slower(f), 1.0))).add('capeR', (1.6 * m * _go(slow(f), 2.5), 2.0 * m * _go(slower(f), 2.6)))
        off, bend = np.reshape(ch['creep'], (-1, 3)).copy(), np.asarray(ch['creepc'], float).copy()
        for j, t in enumerate(creeps):
            d = at.creeper(j)[1]
            off[j] += d * 0.055 * m * _go(t(f), j) + [0.0, 0.020 * m * max(0.0, _go(t(f), j + 1.6)), 0.0]
            bend[j] += 15.0 * m * _go(t(f), j + 0.7)
        ch['creep'], ch['creepc'] = off.ravel(), bend
    return c.layer(layer)
