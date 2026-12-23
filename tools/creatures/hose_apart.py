"""
Hoses kept out of one another and off the body they hang on (2026-12-22, Ghatanothoa's skirt and trunk, Phase 17b). A limb is posed by
itself (hose.py), so two that lie side by side, or one that is let down upon others, may be laid through each other. Here every limb of a
pose is a line of joints with a girth at each: where two overlap, or one goes into the body, they are pushed apart, each line is brought
back to its own length from its root, what went under the floor is laid on it, and so again, ROUNDS times.

What holds. Where nothing touches nothing is changed. What is done depends on the pose alone, and smoothly (nothing is switched on at a
distance, and of two links that lie along each other the middles are taken), so that a loop closes, a clip begins and ends as its body is
carried and no limb jumps. Which side of each other two limbs pass is a fact of how they grow, not of how near they are: those that
stand in a ring keep their order round it (`beside`), and what lies over others lies over them (`upon`; but for their free ends, `SIDED`,
which only part from it, the shortest way), and one laid through another comes back the way it came. The body is a distance
field of its skin as made, read through its bones (`Field`, `Posed`). Pure numpy; left +x, ahead +z, metres.
"""

from __future__ import annotations

import numpy as np

UP = np.array([0.0, 1.0, 0.0])
ROUNDS = 12
GAP = 0.02  # metres kept between two skins (a limb's girth here is the outermost of its folds)
SIDED = (3.5, 6.0)  # links from its root by which a limb keeps to its own side of another, and from which on it goes by either
EVEN = 0.04  # how much two links that lie along each other are taken to be nearest at their middles


def _smooth(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def _nearest(a, b, c, d):
    """Where the segments a-b and c-d are nearest: how far along each, and the points; drawn a little to their middles, so that it is one place
    and moves smoothly even where they lie along each other."""
    u, v, w = b - a, d - c, a - c
    uu, vv, uv = (u * u).sum(-1), (v * v).sum(-1), (u * v).sum(-1)
    uw, vw = (u * w).sum(-1) - 0.5 * EVEN * uu, (v * w).sum(-1) + 0.5 * EVEN * vv
    uu, vv = np.maximum(uu * (1.0 + EVEN), 1e-12), np.maximum(vv * (1.0 + EVEN), 1e-12)
    s = np.clip((uv * vw - vv * uw) / (uu * vv - uv * uv), 0.0, 1.0)
    t = np.clip((uv * s + vw) / vv, 0.0, 1.0)
    s = np.clip((uv * t - uw) / uu, 0.0, 1.0)
    return s, t, a + u * s[..., None], c + v * t[..., None]


def _sided(links):
    """How far each link from a limb's root keeps to its own side (`SIDED`)."""
    return 1.0 - _smooth((np.arange(links) + 0.5 - SIDED[0]) / (SIDED[1] - SIDED[0]))


def _parted(apart, reach, way, side_way, sided):
    """The push that brings two skins `reach` apart whose nearest points lie `apart`: along `way`, the shortest; or, as far as they are `sided`, so
    that the second comes to lie on the side `side_way` of the first, though it has gone through it."""
    far, side = np.linalg.norm(apart, axis=1), (apart * side_way).sum(1)
    room = np.sqrt(np.maximum(reach ** 2 - np.maximum(far ** 2 - side ** 2, 0.0), 0.0))
    near = 1.0 - _smooth((-side / reach - 1.0) / 2.0)  # (past it by more than touching it, less and less: what is far off has not crossed it)
    back = (near * _smooth(2.0 * room / reach) * np.maximum(room - side, 0.0))[:, None] * side_way
    wrong = (sided * (1.0 - _smooth(side / (0.4 * reach))))[:, None]
    return (1.0 - wrong) * np.maximum(reach - far, 0.0)[:, None] * way + wrong * back


class Limbs:
    """Limbs of one kind: joints (A, n + 1, 3), girth at each (A, n + 1), the length of a link (A,), the least height of each joint (A, n + 1),
    and how freely each joint gives (n + 1,): its root not at all."""

    def __init__(self, joints, girth, step, low, gives):
        self.p, self.r, self.step = np.array(joints, float), np.asarray(girth, float), np.asarray(step, float)
        self.low, self.gives = np.asarray(low, float), np.asarray(gives, float)
        self._clear()

    def _clear(self):
        self.push, self.weight = np.zeros_like(self.p), np.zeros(self.p.shape[:2])

    def take(self, limb, link, share, push):
        """Pushes (N, 3) on the limbs `limb` (N,), `share` of the way along their links `link`: held till `move`. The joints at the link's two ends go
        as far as moves that place by the push, each by its nearness to it: one at the far end not at all."""
        both = share ** 2 + (1.0 - share) ** 2
        for k, w in ((link, (1.0 - share) / both), (link + 1, share / both)):
            one = push * w[:, None]
            size = np.linalg.norm(one, axis=-1)
            np.add.at(self.push, (limb, k), one * size[:, None])
            np.add.at(self.weight, (limb, k), size)

    def move(self):
        """Every joint goes the mean of what pushed it (the harder, the more it counts); each limb is brought back to its length, from its
        root, and laid on the floor where it went under. True if any was pushed."""
        if not self.weight.any():
            return False
        p = self.p + self.push / np.maximum(self.weight, 1e-12)[..., None] * self.gives[None, :, None]
        for k in range(1, p.shape[1]):
            for _ in range(2):  # (what the floor lifts is brought to its length again)
                d = p[:, k] - self.p[:, k - 1]
                p[:, k] = self.p[:, k - 1] + d * (self.step / np.maximum(np.linalg.norm(d, axis=1), 1e-9))[:, None]
                p[:, k, 1] = np.maximum(p[:, k, 1], self.low[:, k])
            self.p[:, k] = p[:, k]
        self._clear()
        return True

    def ways(self):
        d = np.diff(self.p, axis=1)
        return d / np.maximum(np.linalg.norm(d, axis=2, keepdims=True), 1e-9)


def beside(limbs, ring, middle, gap=GAP):
    """Neighbours in the ring (`ring`: their numbers in order of bearing) pushed apart: two that touch, the shortest way; and where one has
    crossed the other, back the way it came, round `middle`."""
    p, r, n = limbs.p, limbs.r, limbs.p.shape[1] - 1
    one, two = np.asarray(ring), np.roll(ring, -1)
    i, j = (k.ravel() for k in np.meshgrid(np.arange(n), np.arange(n), indexing='ij'))
    k = (i > 2) | (j > 2)  # (their first links leave the body side by side)
    i, j = i[k], j[k]
    a, b = np.repeat(one, len(i)), np.repeat(two, len(i))
    i, j = np.tile(i, len(one)), np.tile(j, len(one))
    s, t, x, y = _nearest(p[a, i], p[a, i + 1], p[b, j], p[b, j + 1])
    reach = r[a, i] + (r[a, i + 1] - r[a, i]) * s + r[b, j] + (r[b, j + 1] - r[b, j]) * t + gap
    apart = y - x
    out = 0.5 * (x + y) - middle
    size = np.maximum(np.hypot(out[:, 0], out[:, 2]), 1e-6)
    round_ = np.stack([out[:, 2] / size, np.zeros(len(out)), -out[:, 0] / size], 1)
    lies = _smooth(1.0 - (np.minimum(x[:, 1], y[:, 1]) - reach) / 0.5)[:, None]  # (on the floor they part along it)
    way = apart * (1.0 - lies) + apart * [1.0, 0.0, 1.0] * lies
    way = way / np.maximum(np.linalg.norm(way, axis=1, keepdims=True), 1e-9)
    push = _parted(apart, reach, way, round_, np.ones(len(a)))
    m = np.abs(push).max(1) > 1e-7
    limbs.take(a[m], i[m], s[m], -0.5 * push[m])
    limbs.take(b[m], j[m], t[m], 0.5 * push[m])


def uppers(p, middle):
    """The way each link's upper side faces (A, n, 3): as it leaves the body, up; and carried on from there along the limb, so that of one that
    rises on end it is the side toward the body, and of one laid along the ground it is up, whichever way it goes."""
    d = np.diff(p, axis=1)
    d /= np.maximum(np.linalg.norm(d, axis=2, keepdims=True), 1e-9)
    out = (p[:, 0] - middle) * [1.0, 0.0, 1.0]
    out /= np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-6)
    v = (d[:, 0] * out).sum(1)[:, None] * UP - d[:, 0, 1][:, None] * out
    v -= d[:, 0] * (v * d[:, 0]).sum(1)[:, None]
    up = [v / np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-9)]
    for k in range(1, d.shape[1]):
        a, b = d[:, k - 1], d[:, k]
        up.append(up[-1] - ((up[-1] * b).sum(1) / np.maximum(1.0 + (a * b).sum(1), 0.05))[:, None] * (a + b))
    return np.stack(up, 1)


def upon(over, limbs, held, middle, gap=GAP, gives=0.35):
    """A limb that lies over the others (`over`, one of its kind) and those under it pushed apart: to their upper sides, and out; `held` (A,) of
    the way of each of the others (1 lying as it is carried, 0 thrown about in the air, which it only touches). They give `gives` of it,
    and the more the less it can: where one stands on end outside it, it has the body behind it."""
    p, q, n, m = limbs.p, over.p[0], limbs.p.shape[1] - 1, over.p.shape[1] - 1
    a, i, j = (k.ravel() for k in np.meshgrid(np.arange(len(p)), np.arange(n), np.arange(3, m), indexing='ij'))
    s, t, x, y = _nearest(p[a, i], p[a, i + 1], q[j], q[j + 1])
    reach = limbs.r[a, i] + (limbs.r[a, i + 1] - limbs.r[a, i]) * s + over.r[0, j] + (over.r[0, j + 1] - over.r[0, j]) * t + gap
    apart = y - x
    out = (x - middle) * [1.0, 0.0, 1.0]
    out /= np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-6)
    lift = uppers(p, middle)[a, i]
    inward = np.clip(-(lift * out).sum(1), 0.0, 1.0)[:, None]
    lift = lift + 0.45 * np.maximum(lift[:, 1:2], 0.0) * out
    lift /= np.maximum(np.linalg.norm(lift, axis=1, keepdims=True), 1e-6)
    way = apart / np.maximum(np.linalg.norm(apart, axis=1, keepdims=True), 1e-9)
    push = _parted(apart, reach, way, lift, _sided(n)[i] * np.asarray(held, float)[a])
    k = np.abs(push).max(1) > 1e-7
    give = (gives + (1.0 - gives) * inward[k]) if k.any() else 0.0
    over.take(np.zeros(int(k.sum()), int), j[k], t[k], (1.0 - give) * push[k])
    limbs.take(a[k], i[k], s[k], -give * push[k])


class Field:
    """What is known of a body on a grid of points `size` apart from `low` on: how far each is outside its skin (inside, under nought), or how
    much of it each of its bones holds (values (X, Y, Z) or (X, Y, Z, B))."""

    def __init__(self, low, size, values):
        self.low, self.size, self.f = np.asarray(low, float), float(size), np.asarray(values, np.float32)
        self.shape = np.array(self.f.shape[:3])
        self.flat = self.f.reshape(int(self.shape.prod()), -1)
        self.next = np.array([(a * self.shape[1] + b) * self.shape[2] + c for a in (0, 1) for b in (0, 1) for c in (0, 1)])

    def _corners(self, x):
        g = np.clip((x - self.low) / self.size, 0.0, self.shape - 1.001)
        i = g.astype(int)
        return self.flat[((i[:, 0] * self.shape[1] + i[:, 1]) * self.shape[2] + i[:, 2])[:, None] + self.next], g - i

    def at(self, x):
        """The values there (N, B)."""
        c, f = self._corners(x)
        for k in range(3):  # (one way after another)
            half = c.shape[1] // 2
            c = c[:, :half] + (c[:, half:] - c[:, :half]) * f[:, k, None, None]
        return c[:, 0].astype(float)

    def slope(self, x):
        """The first of the values there (N,), and the way it grows (N, 3)."""
        c, (u, v, w) = (lambda c, f: (c[:, :, 0].astype(float), f.T))(*self._corners(x))
        c = c.reshape(-1, 2, 2, 2)
        z, dz = c[..., 0] + (c[..., 1] - c[..., 0]) * w[:, None, None], c[..., 1] - c[..., 0]
        y, dy = z[..., 0] + (z[..., 1] - z[..., 0]) * v[:, None], z[..., 1] - z[..., 0]
        ez = dz[..., 0] + (dz[..., 1] - dz[..., 0]) * v[:, None]
        way = np.stack([y[:, 1] - y[:, 0], dy[:, 0] + (dy[:, 1] - dy[:, 0]) * u, ez[:, 0] + (ez[:, 1] - ez[:, 0]) * u], 1)
        return y[:, 0] + (y[:, 1] - y[:, 0]) * u, way


class Posed:
    """A body with its bones in a pose: its skin's distance `field` and its bones' `shares` of it, both as made, their joints then (`heads`), and
    their `turns` (B, 3, 3), `places` (B, 3) and `swells` (B, 3) now. It is nowhere more than `reach` metres (level) from `middle`."""

    def __init__(self, field, shares, heads, turns, places, swells, middle, reach):
        self.field, self.shares, self.heads, self.turns, self.places, self.swells = field, shares, heads, turns, places, swells
        self.middle, self.reach = middle, reach

    def near(self, x):
        return np.hypot(x[:, 0] - self.middle[0], x[:, 2] - self.middle[2]) < self.reach

    def out(self, x):
        """How far each point is outside the skin, and the way out."""
        back = np.einsum('bji,nbj->nbi', self.turns, x[:, None] - self.places[None]) / self.swells[None] + self.heads[None]
        at = back.mean(1)
        for _ in range(2):
            w = self.shares.at(at)
            at = (w[:, :, None] * back).sum(1)
        v, way = self.field.slope(at)
        way = np.einsum('nb,bij,nj->ni', w, self.turns, way)
        return v, way / np.maximum(np.linalg.norm(way, axis=1, keepdims=True), 1e-9)


def off(limbs, body, least, gap=GAP, balls=(), under=None):
    """The limbs pushed out of the body (`Posed`), and of `balls` in it (middle, size). `least`: links from its root at which a limb begins to be
    kept out, and is wholly: it grows out of the body there. `under`: links by which one that grows from beneath the body's bulges is pushed
    out and down only, not up over them, and from which on it goes the shortest way."""
    p, n = limbs.p, limbs.p.shape[1] - 1
    t = np.arange(np.ceil(2 * least[0]), 2 * n + 1) / 2.0
    k = np.minimum(t.astype(int), n - 1)
    s = t - k
    x = p[:, k] + (p[:, k + 1] - p[:, k]) * s[None, :, None]
    r = (limbs.r[:, k] + (limbs.r[:, k + 1] - limbs.r[:, k]) * s) * _smooth((t - least[0]) / (least[1] - least[0]))
    a, j = np.nonzero(np.ones(x.shape[:2], bool))
    x, r, k, s = x.reshape(-1, 3), r.ravel(), k[j], s[j]
    m = body.near(x)
    if not m.any():
        return
    x, r, a, k, s = x[m], r[m], a[m], k[m], s[m]
    low = np.zeros(len(x)) if under is None else 1.0 - _smooth((k + s - under[0]) / (under[1] - under[0]))
    out = (x - body.middle) * [1.0, 0.0, 1.0]
    out /= np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-6)

    def push(into, way):
        m = (into > 0.0) & (r > 0.0)
        if m.any():
            w, o, d = low[m, None], out[m], way[m]
            to = d - w * np.maximum(d[:, 1:2], 0.0) * UP + 0.5 * w * o
            to /= np.maximum(np.linalg.norm(to, axis=1, keepdims=True), 1e-6)
            limbs.take(a[m], k[m], s[m], (into[m] / np.maximum((to * d).sum(1), 0.5))[:, None] * to)
    v, way = body.out(x)
    push(r + gap - v, way)
    for c, size in balls:
        d = x - c
        far = np.maximum(np.linalg.norm(d, axis=1), 1e-6)
        push(r + size + gap - far, d / far[:, None])
