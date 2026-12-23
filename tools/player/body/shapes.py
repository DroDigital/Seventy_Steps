"""Cutting and closing meshes for the investigator's body: a clean cut along a field's zero, the loops it leaves, rings drawn out of a loop, sheets and tubes
by rows. Points are (N, 3), triangles (M, 3), wound outward."""
import numpy as np


def clip(P, T, f):
    """What lies where `f` (a number for each point) is above nothing, the triangles across its zero cut there. Returns (P, T, the source triangle of each)."""
    f = np.where(np.abs(f) < 1e-9, 1e-9, f)
    s = f[T] > 0
    n = s.sum(1)
    P = list(map(tuple, P))
    tris, own = [T[n == 3]], [np.flatnonzero(n == 3)]
    made, extra, whose = {}, [], []

    def on(a, b):
        k = (a, b) if a < b else (b, a)
        if k not in made:
            t = f[k[0]] / (f[k[0]] - f[k[1]])
            made[k] = len(P)
            P.append(tuple(np.asarray(P[k[0]]) * (1 - t) + np.asarray(P[k[1]]) * t))
        return made[k]
    for i in np.flatnonzero((n == 1) | (n == 2)):
        t = T[i]
        k = int(np.argmax(s[i])) if n[i] == 1 else int(np.argmin(s[i]))
        a, b, c = int(t[k]), int(t[(k + 1) % 3]), int(t[(k + 2) % 3])
        ab, ac = on(a, b), on(a, c)
        new = [(a, ab, ac)] if n[i] == 1 else [(ab, b, c), (ab, c, ac)]
        extra += new
        whose += [i] * len(new)
    if extra:
        tris.append(np.array(extra))
        own.append(np.array(whose))
    return compact(np.array(P), np.concatenate(tris), np.concatenate(own))


def compact(P, T, own=None):
    used, inv = np.unique(T, return_inverse=True)
    T = inv.reshape(-1, 3)
    good = (T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])
    return (P[used], T[good]) if own is None else (P[used], T[good], own[good])


def loops(T):
    """The mesh's open edges as loops of points, each run so that a ring drawn out of it keeps the winding, the longest first."""
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
    have = set(map(tuple, e))
    nxt = {}
    for a, b in e:
        if (b, a) not in have:
            nxt.setdefault(int(b), []).append(int(a))
    out = []
    while nxt:
        a = next(iter(nxt))
        loop = [a]
        while True:
            to = nxt[loop[-1]]
            b = to.pop()
            if not to:
                del nxt[loop[-1]]
            if b == a or b not in nxt:
                break
            loop.append(b)
        out.append(np.array(loop))
    return sorted(out, key=len, reverse=True)


def drawn(P, T, loop, rings, close=False):
    """Rings (each as many points as the loop) joined on to it one after another; `close`: the last is shut by a point in its middle."""
    n = len(loop)
    P, tris, last = [P], [T], loop
    at = len(P[0])
    for r in rings:
        new = np.arange(at, at + n)
        P.append(np.asarray(r, float))
        at += n
        a, b, c, d = last, np.roll(last, -1), np.roll(new, -1), new
        tris += [np.stack([a, b, c], 1), np.stack([a, c, d], 1)]
        last = new
    if close:
        P.append(np.mean(P[-1], 0, keepdims=True))
        tris.append(np.stack([last, np.roll(last, -1), np.full(n, at)], 1))
    return np.concatenate(P), np.concatenate(tris)


def sheet(rows, cols, turn=False, wrap=False):
    """The triangles of a sheet of `rows` x `cols` points laid row by row (columns run rightward as it is looked at from outside, rows down)."""
    r, c = np.meshgrid(np.arange(rows - 1), np.arange(cols if wrap else cols - 1), indexing='ij')
    a = (r * cols + c).ravel()
    b = (r * cols + (c + 1) % cols).ravel()
    q, s = b + cols, a + cols
    even = ((r + c) % 2 == 0).ravel()[:, None]
    one = np.where(even, np.stack([a, s, b], 1), np.stack([a, s, q], 1))
    two = np.where(even, np.stack([b, s, q], 1), np.stack([a, q, b], 1))
    t = np.concatenate([one, two])
    return t[:, ::-1] if turn else t


def joined(parts):
    """[(P, T), ...] as one, and which each triangle came from."""
    P, T, own, at = [], [], [], 0
    for i, (p, t) in enumerate(parts):
        P.append(p)
        T.append(t + at)
        own.append(np.full(len(t), i))
        at += len(p)
    return np.concatenate(P), np.concatenate(T), np.concatenate(own)


def open_edges(T):
    e = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1)
    _, n = np.unique(e, axis=0, return_counts=True)
    return int((n == 1).sum()), int((n > 2).sum())
