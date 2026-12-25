"""
How Yog-Sothoth's globes move (docs/creature_models/yog_sothoth.md, Phase 20d). Every globe is on its own: where it is, how large it has swollen,
how much light is in it and what it shows. A clip says where they are bid to go and when (`go`, `swell`, `light`, `show`), each globe a little
after the one before it; then every one is carried there as a weight on a spring is, the small quicker than the great, so none arrives as another
does and none stops dead. The small ones keep about their great one and trail it. A blow begins and ends in the drift of the standing body: the
drift runs on under it, out of the pose it begins in and into the one it ends in.
"""

from __future__ import annotations

import numpy as np

import yog_sothoth_globes as g
from keykit import Clip

TAU = 2 * np.pi
LOOP = 480  # frames of the standing drift
G = np.arange(7)
MID = 7
SMALL = np.arange(8, g.COUNT)
SLOW = np.concatenate([0.115 - 0.012 * (g.GREAT[:, 3] - 1.84), [0.2], 0.2 + 0.05 * np.sin(1.7 * np.arange(g.SMALL))])  # each globe's spring, radians a frame
DAMP = 0.62  # (under one: each goes a little past and comes back)
HEFT = 0.55 + 0.45 * np.clip((g.GREAT[:, 1] - 3.0) / 8.0, 0.0, 1.0)  # how freely each great one drifts: those at his foot bear the rest, and are where a blade that finds them finds them
HOPS = 50.0  # a globe that answers this quickly is on no spring: it is where it is bid, at once


def smooth(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / np.maximum(b - a, 1e-6), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def held(f, a, b, c, d):
    return smooth(a, b, f) * (1.0 - smooth(c, d, f))


def turned(v, axis, angle):
    """Points `v` (.., 3) turned about unit `axis` by `angle` radians (either may be an array)."""
    axis = np.asarray(axis, float)
    c, s = np.cos(angle)[..., None], np.sin(angle)[..., None]
    return v * c + np.cross(axis, v) * s + axis * (v * axis).sum(-1, keepdims=True) * (1 - c)


_rng = np.random.default_rng(1928)
_PH = _rng.uniform(0, TAU, (7, 3, 3))
_AX = _rng.normal(size=(g.SMALL, 3)) * [0.5, 1.0, 0.5]
_AX /= np.linalg.norm(_AX, axis=1)[:, None]
_WAY = np.array([1, 0, -1, 0, 1, 0, 0, -1])[np.arange(g.SMALL) % 8]  # how many times round its great one in a loop
_WAVER = _rng.uniform(0, TAU, (g.SMALL, 2))


def drift(t, stage=0):
    """The standing body at times `t` (frames of its loop): places (F, G, 3) and sizes (F, G). It closes on itself every LOOP."""
    t = np.asarray(t, float)
    w = TAU * t / LOOP
    F = len(t)
    P, S = np.zeros((F, g.COUNT, 3)), np.ones((F, g.COUNT))
    far = np.array([[0.42, 0.34, 0.36], [0.30, 0.26, 0.30], [0.30, 0.28, 0.30], [0.22, 0.24, 0.34], [0.26, 0.2, 0.3], [0.26, 0.2, 0.3], [0.34, 0.16, 0.42]])
    more = [1.0, 1.15, 1.5][stage]
    for k in range(7):
        for a in range(3):
            ph = _PH[k, a]
            v = np.sin(w + ph[0]) + 0.5 * np.sin(2 * w + ph[1]) + 0.3 * np.sin(3 * w + ph[2])
            v0 = np.sin(ph[0]) + 0.5 * np.sin(ph[1]) + 0.3 * np.sin(ph[2])
            P[:, k, a] = g.HOME[k, a] + more * HEFT[k] * far[k, a] * (v - v0) * 1.15
        S[:, k] = 1.0 + 0.055 * (np.sin(2 * w + k * 2.4) - np.sin(k * 2.4))
    high = P[:, G, 1] - 7.0  # and the whole of him wrings slowly round, his top behind his foot
    ang = 0.20 * (np.sin(w[:, None] - 0.16 * high) + np.sin(0.16 * high)) + 0.07 * (np.sin(2 * w[:, None] + 0.3 * high) - np.sin(0.3 * high))
    P[:, G] = turned(P[:, G], np.array([0.0, 1.0, 0.0]), ang * HEFT)
    lean = 0.35 * (1 - np.cos(w))[:, None] * (P[:, G, 1] / 9.0)  # (the mass always leans a little your way)
    P[:, G, 2] += lean
    P[:, G, 1] = np.maximum(P[:, G, 1], S[:, G] * g.SIZE[G] + 0.03)
    P[:, MID] = g.HOME[MID] + 0.3 * np.stack([np.sin(3 * w), np.sin(2 * w), np.sin(w)], 1)
    host = P[:, g.HOST]
    ang = _WAY[None] * w[:, None] + 0.34 * (np.sin(2 * w[:, None] + _WAVER[:, 0]) - np.sin(_WAVER[:, 0]))
    out = turned(np.broadcast_to(g.OFF, (F, g.SMALL, 3)), _AX, ang)
    bob = 1.0 + 0.07 * (np.sin(3 * w[:, None] + _WAVER[:, 1]) - np.sin(_WAVER[:, 1]))
    P[:, SMALL] = host + out * bob[:, :, None]
    P[:, SMALL, 1] = np.maximum(P[:, SMALL, 1], g.SIZE[SMALL] + 0.03)
    S[:, SMALL] = 1.0 + 0.08 * (np.sin(4 * w[:, None] + _WAVER[:, 0]) - np.sin(_WAVER[:, 0]))
    return P, S


def under(n, stage=0, to=None, home=True):
    """The drift that runs on beneath a clip of `n` frames: out of the pose it begins in, and into the one it ends in."""
    f = np.arange(n + 1)
    a, sa = drift(f, stage)
    if not home:
        return a, sa
    b, sb = drift(f - n, stage if to is None else to)
    w = smooth(0.15 * n, 0.85 * n, f)
    return a + (b - a) * w[:, None, None], sa + (sb - sa) * w[:, None]


class Throng:
    """One clip of the globes."""

    def __init__(self, name, frames, loop=False, stage=0, to=None, home=True, stride=0.0, start=None):
        self.name, self.n, self.loop, self.stage, self.home, self.stride = name, frames, loop, stage, home, stride
        self.to = stage if to is None else to
        self.f = np.arange(frames + 1, dtype=float)
        if loop:
            self.P, self.S = drift(self.f * LOOP / frames, stage)
        else:
            self.P, self.S = under(frames, stage, to, home)
        if start is not None:  # (a link of a chain: the first frame is the last of the one before, `start` its places and sizes)
            w = 1 - smooth(0, 1, self.f)
            self.start = start
            self.P += (start[0] - self.P[0]) * w[:, None, None] * 0
        else:
            self.start = None
        self.L, self.E = np.ones_like(self.S), np.ones_like(self.S)
        self.R, self.RE = np.zeros(frames + 1), np.zeros(frames + 1)  # the disc of the other place: how wide (metres), and what stands in it
        self.ring_at = np.broadcast_to(g.RING_AT, (frames + 1, 3)).copy()
        self.marks, self.sprung, self.tight = [], True, np.ones(g.COUNT)

    # --- bidding ---

    def _w(self, on, off, late):
        """How far each globe is bid, (F, k): from on[0] to on[1], and let go from off[0] to off[1], each `late` frames after."""
        f = self.f[:, None] - late[None, :]
        w = smooth(on[0], on[1], f)
        return w if off is None else w * (1.0 - smooth(off[0], off[1], self.f[:, None] - 0.5 * late[None, :]))

    def go(self, who, to, on, off=None, late=0.0, arc=0.0):
        """Globes `who` bid to `to`: (k, 3), or (F, k, 3). `arc`: how far their way there bows aside, of its length."""
        who = np.atleast_1d(who)
        late = np.broadcast_to(np.asarray(late, float), (len(who),))
        w = self._w(on, off, late)[:, :, None]
        to = np.asarray(to, float)
        to = np.broadcast_to(to, (len(self.f), len(who), 3)) if to.ndim < 3 else to
        way = to - self.P[:, who]
        side = np.cross(way, [0.0, 1.0, 0.0])
        self.P[:, who] += way * w + side * (arc * 4 * w * (1 - w))
        return self

    def add(self, who, by, on, off=None, late=0.0):
        """Globes `who` put out of their way by `by` metres."""
        who = np.atleast_1d(who)
        late = np.broadcast_to(np.asarray(late, float), (len(who),))
        self.P[:, who] += self._w(on, off, late)[:, :, None] * np.asarray(by, float)
        return self

    def shake(self, who, by, w):
        """A tremor: `by` metres, `w` (F,) how strongly."""
        who = np.atleast_1d(who)
        f = self.f[:, None]
        for a in range(3):
            self.P[:, who, a] += by * w[:, None] * np.sin(f * (1.9 + 0.23 * a) + who * 2.1 + a) * 0.7
        return self

    def swell(self, who, to, on, off=None, late=0.0):
        """Their size brought to `to` times what it is."""
        who = np.atleast_1d(who)
        late = np.broadcast_to(np.asarray(late, float), (len(who),))
        w = self._w(on, off, late)
        self.S[:, who] *= 1.0 + (np.asarray(to, float) - 1.0) * w
        return self

    def light(self, who, to, on, off=None, late=0.0):
        """The light in them brought to `to` (0 dark, 1 as they are, 2 full of light)."""
        who = np.atleast_1d(who)
        late = np.broadcast_to(np.asarray(late, float), (len(who),))
        w = self._w(on, off, late)
        self.L[:, who] += (np.asarray(to, float) - self.L[:, who]) * w
        return self

    def show(self, who, to, on, off=None, late=0.0):
        """What stands in them brought to `to` (1 this place, 0 the other)."""
        who = np.atleast_1d(who)
        late = np.broadcast_to(np.asarray(late, float), (len(who),))
        self.E[:, who] += (to - self.E[:, who]) * self._w(on, off, late)
        return self

    def wave(self, from_, at, size, high, speed=0.55, long=10.0):
        """A blow's wave through the globes from `from_`: each thrust away from there as it comes to it, and ringing after."""
        d = self.P[0] - np.asarray(from_, float)
        far = np.linalg.norm(d, axis=1)
        t = self.f[:, None] - at - far[None] / speed
        k = np.where(t > 0, np.sin(TAU * t / (1.9 * long)) * np.exp(-np.maximum(t, 0) / long), 0.0) * (1.0 - smooth(self.n - 10, self.n, self.f))[:, None]
        self.P += (d / np.maximum(far, 0.5)[:, None])[None] * (size * k)[:, :, None]
        self.S *= 1.0 - high * k
        return self

    def turn(self, who, about, degrees, on, off=None, late=0.0, centre=(0.0, 8.0, 0.0)):
        """Globes carried round an axis through `centre`."""
        who = np.atleast_1d(who)
        late = np.broadcast_to(np.asarray(late, float), (len(who),))
        w = self._w(on, off, late)
        self.P[:, who] = turned(self.P[:, who] - centre, np.asarray(about, float), np.radians(degrees) * w) + centre
        return self

    def mark(self, **m):
        self.marks.append(m)
        return self

    def stiff(self, who, k):
        """Globes that answer `k` times as quickly as their size would have them."""
        self.tight[np.atleast_1d(who)] = k
        return self

    # --- what comes of it ---

    def bake(self):
        """Every globe carried after its bidding on its spring. (What a spring lags is given back: it is bid that much sooner.)"""
        if getattr(self, 'done', None) is not None:
            return self.done
        n, P, S = self.n, self.P, np.maximum(self.S, 0.0)
        wn = SLOW * np.minimum(self.tight, 9.0)
        if self.sprung:
            lag = 2 * DAMP / wn
            f = self.f
            Q = np.concatenate([P, S[:, :, None]], 2)  # places and size together
            ahead = np.empty_like(Q)
            for i in range(g.COUNT):
                at = f + lag[i]
                if self.loop:
                    at = at % n
                for a in range(4):
                    ahead[:, i, a] = np.interp(at, f, Q[:, i, a])
            x = Q[0].copy() if self.start is None else np.concatenate([self.start[0], self.start[1][:, None]], 1)
            v = np.zeros_like(x) if self.start is not None else (Q[1] - Q[0])
            out = np.empty_like(Q)
            steps = 4
            for turn in range(4 if self.loop else 1):  # (a loop is run till it closes)
                for i in range(n + 1):
                    if self.loop and i == n:
                        break
                    out[i] = x
                    for s in range(steps):
                        a1 = ahead[i] + (ahead[min(i + 1, n)] - ahead[i]) * (s / steps)
                        acc = wn[:, None] ** 2 * (a1 - x) - 2 * DAMP * wn[:, None] * v
                        v = v + acc / steps
                        x = x + v / steps
            if self.loop:
                out[n] = out[0]
            elif self.home:  # it comes home exactly
                w = smooth(max(n - 16, 0.6 * n), n, f)[:, None, None]
                out = out + (Q - out) * w
            if not self.loop and self.start is None:
                w = 1 - smooth(0, 8, f)[:, None, None]
                out = out + (Q - out) * w
            out[:, self.tight >= HOPS] = Q[:, self.tight >= HOPS]
            P, S = out[:, :, :3], np.maximum(out[:, :, 3], 0.0)
        P = P.copy()
        low = S * g.SIZE + 0.03
        P[:, :, 1] = np.where(S > 0.02, np.maximum(P[:, :, 1], low - 0.35 * np.maximum(low - 2.0, 0)), P[:, :, 1])  # (a great one swollen may bed itself in the floor a little)
        self.done = (P, S)
        return self.done

    def ahead(self, by):
        """The seven great as they will be `by` frames on: past this clip's end, the drift it ends in."""
        P, S = self.bake()
        at = np.arange(self.n + 1) + by
        if self.loop:
            return P[at % self.n][:, G], S[at % self.n][:, G]
        inside = np.minimum(at, self.n)
        PP, SS = P[inside][:, G].copy(), S[inside][:, G].copy()
        over = np.maximum(at - self.n, 0)
        if self.home and over.any():
            a, b = drift(over, self.to)
            on = over > 0
            PP[on], SS[on] = a[on][:, G], b[on][:, G]
        return PP, SS

    def clip(self):
        P, S = self.bake()
        eP, eS = self.ahead(g.LEAD)
        L, E = np.clip(self.L, 0, 2), np.clip(self.E, 0, 1)
        c = Clip(self.name, self.n, self.loop, self.stride)

        def lay(f, ch):
            f = int(f)
            ch['P'] = np.concatenate([P[f] - g.HOME, eP[f] - g.HOME[:7], [self.ring_at[f] - g.RING_AT]])
            for i, n in enumerate(g.NAMES):
                ch['scale_' + n] = np.array([S[f, i], L[f, i], E[f, i]])
            for i, n in enumerate(g.ECHOES):
                ch['scale_' + n] = np.array([eS[f, i], 1.0, 1.0])
            ch['scale_ring'] = np.array([self.R[f], 1.0, self.RE[f]])
        c.layer(lay)
        for m in self.marks:
            c.mark(**m)
        return c


def solve(_sk, ch):
    P = np.asarray(ch['P'])
    return {}, {n: tuple(P[i]) for i, n in enumerate(g.ALL)}, []


def after(act):
    """The places and sizes a clip ends in, for the link that follows it."""
    P, S = act.bake()
    return P[-1].copy(), S[-1].copy()
