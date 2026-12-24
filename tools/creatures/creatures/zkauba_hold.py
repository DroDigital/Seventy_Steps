"""
How Zkauba's hands are told what to do, in either body (docs/creature_models/zkauba.md, Phase 19a): the Silver Key levelled along a way and turned as in
a lock, feet that step rather than slide, and what goes on in him whatever else he does.
"""

from __future__ import annotations

import numpy as np

from zkauba_kit import bump, held, smooth


def unit(v):
    v = np.asarray(v, float)
    return v / (np.linalg.norm(v) or 1.0)


def levelled(key, way, up, roll=0.0):
    """Which way the fingers point and the palm faces for a hand to hold the key (its bit's way in the hand's own frame: `key`, along a, f, p)
    along `way`, the palm toward `up`, and turned `roll` degrees about it as in a lock."""
    e1 = unit(key)
    e2 = unit(np.array([0.0, 0.0, 1.0]) - e1[2] * e1)
    w1 = unit(way)
    side = unit(np.asarray(up, float) - (np.asarray(up, float) @ w1) * w1)
    r = np.radians(roll)
    w2 = np.cos(r) * side + np.sin(r) * np.cross(w1, side)
    turn = np.outer(w1, e1) + np.outer(w2, e2) + np.outer(np.cross(w1, w2), np.cross(e1, e2))
    return turn[:, 1], turn[:, 2]


def puts(c, h, held_, tip, way, up, roll, much, gives=1.0):
    """What hand `h` holds (`held_`: its way and its end from the wrist, both in the hand's own frame along a, f, p) led through a clip by its end:
    `tip`, `way`, `roll` and how far the hand is given to it, `much`, are functions of the frame, told of the whole of him and not of his breast;
    `gives`: how far the elbow goes where the wrist is bent least, not where it was told."""
    along, end = (np.asarray(v, float) for v in held_)

    def leads(f, ch):
        k = float(np.ravel(much(f))[0])
        if k <= 0.0:
            return
        point, palm = levelled(along, np.ravel(way(f)), up, float(np.ravel(roll(f))[0]))
        palm = unit(palm - point * (palm @ point))
        a = np.cross(point, palm) * (1.0 if h[-1] == 'R' else -1.0)
        at = np.ravel(tip(f)) - (end[0] * a + end[1] * point + end[2] * palm)
        ch['hand' + h] = ch.v('hand' + h) * (1.0 - k) + at * k
        ch['tie' + h] = ch.v('tie' + h, (1.0,)) * (1.0 - k)
        ch['yield' + h] = np.array([k * gives])
        ch['point' + h] = unit(ch.v('point' + h)) * (1.0 - k) + point * k
        ch['palm' + h] = unit(ch.v('palm' + h)) * (1.0 - k) + palm * k
    return c.layer(leads)


class Feet:
    """Steps keyed into a clip: each foot is lifted, carried and set down, and stands where it is until it goes again."""

    def __init__(self, c, base, meta, much=30.0):
        self.c, self.meta, self.much = c, meta, much
        self.at = {s: np.asarray(base['foot' + s], float) for s in 'LR'}
        self.turn = {s: np.asarray(base[f'foot{s}_rot'], float) for s in 'LR'}
        for s in 'LR':
            c.key(0, 'smooth', **{'foot' + s: self.at[s], f'foot{s}_rot': self.turn[s], 'meta' + s: (meta,), 'toe' + s: (0.0, 0.0, 0.0)})

    def step(self, s, start, end, to, yaw=None, lift=0.07, point=16.0):
        a, b = self.at[s], np.asarray(to, float)
        ta = self.turn[s]
        tb = ta if yaw is None else np.array([0.0, yaw, 0.0])
        m = 0.5 * (start + end)
        k = {'foot': 'foot' + s, 'rot': f'foot{s}_rot', 'meta': 'meta' + s, 'toe': 'toe' + s}
        self.c.key(start, 'smooth', **{k['foot']: a, k['rot']: ta, k['meta']: (self.meta,), k['toe']: (0.0, 0.0, 0.0)})
        self.c.key(start + 0.28 * (end - start), 'smooth', **{k['foot']: a + 0.12 * (b - a) + [0.0, 0.45 * lift, 0.0], k['rot']: ta + [point, 0.0, 0.0], k['toe']: (-point, 0.0, 0.0)})
        self.c.key(m, 'smooth', **{k['meta']: (self.meta - self.much,)})
        self.c.key(start + 0.62 * (end - start), 'smooth', **{k['foot']: a + 0.70 * (b - a) + [0.0, lift, 0.0], k['rot']: 0.4 * ta + 0.6 * tb + [0.2 * point, 0.0, 0.0], k['toe']: (0.0, 0.0, 0.0)})
        self.c.key(end, 'in', **{k['foot']: b, k['rot']: tb, k['meta']: (self.meta,)})
        self.at[s], self.turn[s] = b, tb
        return self


class Points:
    """Steps of one who goes on the balls of his feet: `on_ball(side, pitch, x, z, yaw)` says where the ankle is; `carried` how high his heels are."""

    def __init__(self, c, on_ball, carried, meta, stance):
        self.c, self.on_ball, self.carried, self.meta, self.at = c, on_ball, carried, meta, dict(stance)
        for s, at in self.at.items():
            self._set(0, s, at, carried, 0.0, meta)

    def _set(self, f, s, at, pitch, lift, meta, ease='smooth', toe=0.0):
        x, z, yaw = at
        self.c.key(f, ease, **{'foot' + s: self.on_ball(s, pitch, x, z, yaw) + [0.0, lift, 0.0], f'foot{s}_rot': (pitch, yaw, 0.0), 'toe' + s: (toe - pitch, 0.0, 0.0), 'meta' + s: (meta,)})

    def step(self, s, start, end, x, z, yaw=None, lift=0.13):
        """The foot plucked up at `start` and set down on its points at `end`, its ball `x` out and `z` ahead of where it was made."""
        a = np.asarray(self.at[s], float)
        b = np.array([x, z, a[2] if yaw is None else yaw], float)
        n = end - start
        self._set(start, s, a, self.carried, 0.0, self.meta)
        self._set(start + 0.25 * n, s, a + 0.10 * (b - a), self.carried + 22.0, 0.55 * lift, self.meta - 16.0, toe=14.0)
        self._set(start + 0.60 * n, s, a + 0.68 * (b - a), self.carried + 14.0, lift, self.meta - 20.0, toe=10.0)
        self._set(end, s, b, self.carried + 7.0, 0.0, self.meta, 'in')
        self._set(min(end + 4, self.c.frames), s, b, self.carried, 0.0, self.meta)
        self.at[s] = tuple(b)
        return self


def shivers(f, start, end, beat=3.1):
    """A strain that builds and shakes: -1..1 within the frames, nought outside them."""
    return float(np.sin(2 * np.pi * f / beat) * smooth(start, end, f) * (1.0 - smooth(end, end + 2.0, f)))


def eased(f, n, on=8.0):
    """One through the middle of a one-shot, nought at its ends."""
    return held(f, 0.0, on, n - on, n)


def twitch(f, *beats):
    """The sum of small starts, each (frame, half its length, how much)."""
    return sum(k * bump(f, at - w, at + w) for at, w, k in beats)
