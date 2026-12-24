"""
The pose of 'Umr at-Tawil from his clips' channels (docs/creature_models/umr_at_tawil.md, Phase 19c). He has no limbs to place: a cloth hung from
a crown, a sphere held before it, and two folds of the cloth that are as long as they are and go to where the sphere is.

Channels (metres, or degrees; a side `s` is L or R):
    root, root_rot          all of him moved and turned
    bend                    the cloth's length bent (pitch, yaw, roll), from the hem's root to the neck
    head                    the shrouded head turned (pitch, yaw, roll)
    girth                   how wide the cloth stands round its middle: at the head, the shoulders, the waist, the hem (1: as it hangs)
    flare, sweep, twirl     the skirts lifted outward (degrees at the hem); swept toward (+x, +z); led or trailed round him
    wave (deep, turns)      a wave that runs down them; ruffle (deep, turns): one that goes round them
    lift (12)               each chain of the skirts lifted out by itself
    crown                   how high the top of the cloth is: under its height at rest it is let down, and lies on the floor in a heap (umr_heap.py)
    air                     how much air is under what lies there (1..0)
    sphere, sphere_rot      where the sphere is, and how it is turned
    hold<s>                 whether a fold goes to the sphere (1) or hangs (0)
    way<s>                  the way it comes to the sphere, from the shoulder in
    end<s>, endway<s>       what its end is let down toward when it holds nothing, as far as the cloth goes, and the way it goes there
    long<s>                 how much longer than itself a fold is drawn out
    belly<s>                its middle moved off its line; leave<s>: the way it leaves the cloth; roll<s>: turned about its length
    cup<s>                  how wide its mouth is open (1: as it was made)
    <shape>                 how far a shape under the cloth is pushed out (metres)
    scale_<bone>            swells (scales.py)
"""

from __future__ import annotations

import numpy as np

import umr_rig as rig
from rig import IDENT, euler, qinv, qmul, qnorm, qrot

UP = np.array([0.0, 1.0, 0.0])
REST_Y = np.array(rig.SPINE)
N = 26  # the points a fold's way is told at
FLOOR = 0.035


def unit(v):
    v = np.asarray(v, float)
    return v / max(np.linalg.norm(v), 1e-9)


def smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def of_matrix(m):
    import hastur_cloth
    return hastur_cloth.quats(np.asarray(m, float))


def one(ch, name, default=0.0):
    return float(np.ravel(ch.get(name, default))[0])


def tilt(x, z):
    """The turn that swings what hangs toward (+x, +z) by so many degrees each."""
    a = np.array([x, z], float)
    d = np.linalg.norm(a)
    if d < 1e-6:
        return IDENT
    h = np.radians(d) / 2
    axis = np.array([-a[1], 0.0, a[0]]) / d  # (down turned toward +x is about +z; toward +z, about -x)
    return np.array([*(np.sin(h) * axis), np.cos(h)])


def carry(v, a, b):
    """What stands square to `a` when `a` is turned the shortest way to `b`."""
    return v - (a + b) * (v @ b) / max(1.0 + a @ b, 1e-3)


def between(a, b, t):
    """The way that lies `t` from `a` to `b`, turned evenly."""
    w = np.arccos(np.clip(a @ b, -1.0, 1.0))
    if w < 1e-3:
        return b
    if w > 3.0:  # (opposite: by way of out before him)
        middle = unit(a + b + [0.0, 0.0, 0.6])
        return between(a, middle, 2 * t) if t < 0.5 else between(middle, b, 2 * t - 1)
    return (np.sin((1 - t) * w) * a + np.sin(t * w) * b) / np.sin(w)


def _bend(a, leave, b, arrive, belly, long, slack=0.0, pull=1.0, firm=1.0):
    """A length of cloth from `a` to `b`, points down it: `leave` and `arrive` are the ways it goes at its two ends (the last as far as it is `firm`),
    each as strongly as `pull` has it, its middle moved by `belly` and hung by `slack`."""
    t = np.linspace(0.0, 1.0, N)[:, None]
    reach = min(0.95 * long, 1.15 * float(np.linalg.norm(b - a)) + 0.10)
    h = np.stack([2 * t ** 3 - 3 * t ** 2 + 1, t ** 3 - 2 * t ** 2 + t, -2 * t ** 3 + 3 * t ** 2, t ** 3 - t ** 2])[..., 0]
    p = h[0][:, None] * a + h[1][:, None] * leave * reach * pull + h[2][:, None] * b + h[3][:, None] * arrive * reach * pull * firm
    return p + np.sin(np.pi * t) * (belly - UP * slack)


def _size(p):
    return float(np.linalg.norm(np.diff(p, axis=0), axis=1).sum())


def _halve(test, lo, hi, rounds=18):
    """The most of what `test` allows, between two."""
    for _ in range(rounds):
        mid = 0.5 * (lo + hi)
        lo, hi = (mid, hi) if test(mid) else (lo, mid)
    return lo


def hung(a, leave, to, arrive, belly, long):
    """Where the end of a fold is that holds nothing: toward `to`, and as far as the cloth goes."""
    k = _halve(lambda v: _size(_bend(a, leave, a + (to - a) * v, arrive, belly, long)) < long, 0.1, 3.0)
    return a + (to - a) * k


def curve(a, leave, b, arrive, belly, long, firm=1.0):
    """A fold from `a` to `b`: what of it is over hangs; and if it is too short for its bends, it is drawn straight."""
    if _size(_bend(a, leave, b, arrive, belly, long, 0.0, 1.0, firm)) > long:
        return _bend(a, leave, b, arrive, belly, long, 0.0, _halve(lambda v: _size(_bend(a, leave, b, arrive, belly, long, 0.0, v, firm)) < long, 0.0, 1.0), firm)
    return _bend(a, leave, b, arrive, belly, long, _halve(lambda v: _size(_bend(a, leave, b, arrive, belly, long, v, 1.0, firm)) < long, 0.0, long), 1.0, firm)


class Poser:
    def __init__(self, sk):
        self.sk = sk
        self.at = {n: i for i, n in enumerate(sk.names)}
        self.rest = [np.asarray(h, float) for h in sk.head]
        self.frame = {s: rig.fold_frame(s) for s in rig.SIDES}
        self.radius = np.array([[np.hypot(*self.rest[self.at[n]][[0, 2]]) for n in rig.skirt(i)] for i in range(rig.CHAINS)])
        self.out = np.stack([np.sin(rig.ANGLES), np.zeros(rig.CHAINS), np.cos(rig.ANGLES)], 1)
        self.side = np.stack([np.cos(rig.ANGLES), np.zeros(rig.CHAINS), -np.sin(rig.ANGLES)], 1)

    # -- placing a bone --------------------------------------------------------------------------------------------------------------

    def _own(self, name, own, by=None):
        i = self.at[name]
        q, p = self.world[self.sk.parent[i]]
        off = self.rest[i] - self.rest[self.sk.parent[i]] + (0.0 if by is None else by)
        self.rot[name] = own
        if by is not None:
            self.pos[name] = np.asarray(by, float)
        self.world[i] = (qnorm(qmul(q, own)), p + qrot(q, off))

    def _there(self, name, q, p):
        """A bone turned to `q` in his own space and set at `p`."""
        i = self.at[name]
        up = self.sk.parent[i]
        uq, upat = self.world[up]
        rest = self.rest[i] - self.rest[up]
        self.rot[name] = qnorm(qmul(qinv(uq), q))
        self.pos[name] = qrot(qinv(uq), np.asarray(p, float) - upat) - rest
        self.world[i] = (q, np.asarray(p, float))

    def carried(self, bone, p):
        q, at = self.world[self.at[bone]]
        return at + qrot(q, np.asarray(p, float) - self.rest[self.at[bone]])

    # -- the cloth ------------------------------------------------------------------------------------------------------------------

    def _girth(self, ch, y):
        g = np.broadcast_to(np.asarray(ch.get('girth', 1.0), float).ravel(), (4,)) if np.size(ch.get('girth', 1.0)) in (1, 4) else np.ones(4)
        return np.interp(y, [0.30, 1.30, 2.25, 2.80], g[::-1])

    def _spine(self, ch):
        bend, head = ch.v('bend'), ch.v('head')
        n = len(rig.SPINES)
        share = np.array([0.0, 0.10, 0.17, 0.20, 0.20, 0.18, 0.15])
        for k, name in enumerate(rig.SPINES):
            if k < n - 1:
                self._own(name, euler(*(bend * share[k])))
            else:
                self._own(name, euler(*head))
            g = self._girth(ch, REST_Y[k])
            if abs(g - 1.0) > 1e-4:
                ch['scale_' + name] = np.array([g, 1.0, g])

    def _shapes(self, ch):
        for n, (_, _, way) in rig.SHAPES.items():
            by = one(ch, n)
            self._own(n, IDENT, unit(way) * by if abs(by) > 1e-6 else None)

    def _skirts(self, ch):
        q0, p0 = self.world[self.at[rig.SKIRT_AT]]
        flare, sweep, twirl = one(ch, 'flare'), ch.v('sweep', (0.0, 0.0)), one(ch, 'twirl')
        deep, turns = ch.v('wave', (0.0, 0.0))[:2]
        ruff, round_ = ch.v('ruffle', (0.0, 0.0))[:2]
        lift = np.broadcast_to(np.asarray(ch.get('lift', 0.0), float).ravel(), (rig.CHAINS,))
        j = np.arange(rig.LINKS)
        down = np.array([0.18, 0.42, 0.66, 0.86, 1.0])  # (how much of what the hem does each link does)
        wave = deep * down * np.sin(2 * np.pi * (turns - 0.11 * j))
        for i in range(rig.CHAINS):
            a = rig.ANGLES[i]
            own = ruff * down * np.sin(2 * np.pi * (round_ + 3 * i / rig.CHAINS - 0.09 * j))
            out = flare * down + lift[i] * down + own + 0.6 * wave
            p, up = None, q0
            for k, n in enumerate(rig.skirt(i)):
                b = self.at[n]
                g = self._girth(ch, self.rest[b][1])
                x = out[k] * np.sin(a) + sweep[0] * down[k] + twirl * down[k] * np.cos(a) + 0.8 * wave[k] * np.sin(1.3)
                z = out[k] * np.cos(a) + sweep[1] * down[k] - twirl * down[k] * np.sin(a) + 0.8 * wave[k] * np.cos(1.3)
                q = qmul(q0, tilt(x, z))
                here = self.rest[b] * [g, 1.0, g]
                if k == 0:
                    p = p0 + qrot(q0, here - self.rest[self.at[rig.SKIRT_AT]])
                else:
                    was = self.rest[self.at[rig.skirt(i)[k - 1]]] * [before, 1.0, before]
                    p = p + qrot(up, here - was)
                if abs(g - 1.0) > 1e-4:
                    ch['scale_' + n] = np.array([g, 1.0, g])
                    self._there(n, q, p)
                elif k and abs(before - 1.0) > 1e-4 or k == 0 and abs(g - 1.0) > 1e-4:
                    self._there(n, q, p)
                else:
                    self._own(n, qmul(qinv(self.world[self.sk.parent[b]][0]), q))
                up, before = q, g

    def _under(self, p):
        """How high what lies under a place is: the floor, and on it, once the cloth is down, the heap of it."""
        if self.fallen <= 1e-4:
            return FLOOR
        import umr_heap
        return FLOOR + umr_heap.high(p, self.fallen)

    # -- the sphere, and the folds ----------------------------------------------------------------------------------------------------

    def _sphere(self, ch):
        self._there('sphere', euler(*ch.v('sphere_rot')), ch.v('sphere', rig.SPHERE))
        self._own('light', IDENT)
        self._own('aura', IDENT)
        for n in rig.NIMBUS:
            self._own(n, euler(*ch.v(n)))

    def _fold(self, ch, s):
        x = rig.SIDES[s]
        bone = 'sp5'
        turn = self.world[self.at[bone]][0]
        root = self.carried(bone, rig.fold_root(s))
        middle = self.world[self.at['sphere']][1]
        hold = float(np.clip(one(ch, 'hold' + s, 1.0), 0.0, 1.0))
        arrive = unit(ch.v('way' + s, (-0.70 * x, 0.42, 0.58)))
        grip = middle - arrive * 0.015
        free = self.carried(bone, ch.v('end' + s, (0.42 * x, 0.95, 0.42)))
        freeway = qrot(turn, unit(ch.v('endway' + s, (0.05 * x, -1.0, 0.05))))
        leave = qrot(turn, unit(ch.v('leave' + s, (0.62 * x, -0.66, 0.42))))
        length = rig.FOLD * one(ch, 'long' + s, 1.0)
        belly = ch.v('belly' + s)
        free[1] = max(free[1], float(self._under(free[None])[0]) if self.fallen > 1e-4 else FLOOR)  # (nothing is let down through the floor: along it)
        free = hung(root, leave, free, freeway, belly, length)
        near, far = np.linalg.norm(grip - root), np.linalg.norm(free - root)
        end = root + between(unit(free - root), unit(grip - root), hold) * (far + (near - far) * np.clip(hold, 0.0, 1.0) ** 2)  # (it swings down from what it held, drawn out as it goes)
        arrive = between(freeway, arrive, hold)
        way = curve(root, leave, end, arrive, belly, length, 1.0 - 0.6 * np.sin(np.pi * hold))  # (letting go, its end only trails)
        way[:, 1] = np.maximum(way[:, 1], self._under(way))
        run = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(way, axis=0), axis=1))])
        joints = np.stack([np.interp(np.linspace(0.0, run[-1], rig.FOLDS + 1), run, way[:, c]) for c in range(3)], 1)
        was = unit([0.72 * x, -0.12, 0.68])  # (a fold is turned as it would be swung out from him, forward: the one way it never goes is in through him and back)
        off = qrot(turn, carry(unit([0.15 * x, 0.0, 1.0]), -UP, was))
        was = qrot(turn, was)
        roll = np.radians(x * one(ch, 'roll' + s))
        cup = one(ch, 'cup' + s, 1.0)
        for k, n in enumerate(rig.fold(s)):
            along = unit(joints[k + 1] - joints[k])
            off, was = unit(carry(off, was, along)), along  # (and carried down it without a turn of its own)
            a = roll * (k + 0.5) / rig.FOLDS
            face = off * np.cos(a) + np.cross(along, off) * np.sin(a)
            m = np.stack([np.cross(along, face), along, face], 1) @ self.frame[s].T
            self._there(n, of_matrix(m), joints[k])
            if cup != 1.0 and k >= rig.FOLDS - 2:
                f = self.frame[s]
                wide = 1.0 + (cup - 1.0) * (0.5 if k == rig.FOLDS - 2 else 1.0)
                ch['scale_' + n] = 1.0 + (wide - 1.0) * (1.0 - f[:, 1] ** 2)

    def solve(self, ch):
        """(each bone's turn, each moved bone's place, what could not be done)."""
        self.rot, self.pos, self.world = {}, {}, {}
        self.rot['root'], self.pos['root'] = euler(*ch.v('root_rot')), ch.v('root')
        self.world[self.at['root']] = (IDENT, np.zeros(3))  # (all the rest is worked out in his own space, and the root carries that)
        self._spine(ch)
        self._shapes(ch)
        self._skirts(ch)
        self.fallen = float(np.clip(rig.CROWN - one(ch, 'crown', rig.CROWN), 0.0, rig.CROWN - 0.12))
        if self.fallen > 1e-4:
            import umr_heap
            self.held = {n: self.world[self.at[n]] for n in rig.SKIRTS}  # (where each hung, before what holds them is let down)
            umr_heap.lay(self, ch, self.fallen)
        self._sphere(ch)
        for s in rig.SIDES:
            self._fold(ch, s)
        return self.rot, self.pos, []
