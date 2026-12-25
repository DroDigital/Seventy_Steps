"""
A body with hoses on it brought to few triangles (build.py's `few`; first the star-spawn's, Phase 17a). The body is collapsed as every
creature's is (mesh_ops.decimate). Its limbs are not: a collapse leaves a smooth hose in slivers as long as it is straight, which fold
when it bends. So each limb is cut from the dense skin where it is wholly its own (`_free`), and given even rings from there to its tip,
set about its own curve (one_skin.Limbs), and the first ring is sewn to the edge the cut left.
"""

from __future__ import annotations

from typing import NamedTuple

import numpy as np


class Cut(NamedTuple):
    """Where a limb is its own, in metres: the skin clear all round it before it is cut (`clear`), and what of the dense skin goes with it:
    nearer its skin than `near` and farther from the body's than `off`."""
    clear: float = 0.17
    near: float = 0.10
    off: float = 0.06


def _free(limbs, off_body, k, clear):
    """How far along limb `k` (in bones) it is clear of the body and of the other limbs all the way round."""
    n = limbs.all[k].n
    for t in np.arange(0.8, n * 0.6, 0.1):
        p, _ = limbs.ring(k, t, 16)
        others = min((limbs.on(p, j)[:, 2].min() for j in range(len(limbs)) if j != k), default=np.inf)
        if min(off_body(p).min(), others) > clear:
            return float(t)
    raise SystemExit(f'{limbs.names[k]} is never clear of the body')


def few(limbs, skin, off_body, rings, target, spare, cut=Cut(), hollow=()):
    """The skin in `target` triangles: points, triangles. `skin`: the dense one (points, quads); `off_body(points)`: how far each is outside
    the body's own; `rings(name)`: points to a ring and rings to a bone of a limb; `spare(points)`: what of the body the collapse keeps more
    of; `hollow`: the limbs that end in an open ring (a trunk's mouth: what closes it is made by hand)."""
    from mesh_ops import decimate
    P, Q = skin
    T = np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]])
    tubes, spent, beyond = [], 0, np.zeros(len(P), bool)
    off = off_body(P)
    for k, x in enumerate(limbs.all):
        sides, rate = rings(x.name)
        t0, t1 = _free(limbs, off_body, k, cut.clear), x.n - (0.0 if x.name in hollow else 0.12)
        rows = np.linspace(t0, t1, int(round((t1 - t0) * rate)) + 1)
        a = limbs.on(P, k)
        beyond |= (a[:, 2] < cut.near) & (off > cut.off) & (a[:, 1] > t0 - 0.12)
        tubes.append((k, rows, sides))
        spent += 2 * sides * (len(rows) - 1) + (0 if x.name in hollow else sides)
    keep = ~beyond[T].all(1)
    used, local = np.unique(T[keep], return_inverse=True)
    p, t = _whole(P[used], local.reshape(-1, 3))
    p, t = _to_rings(limbs, p, t, tubes)
    p, t = decimate(p, t, target - spent, spare=spare(p), first=2.0)
    p, t = _whole(p, t)
    points, tris, at, of = [p], [t], len(p), [np.full(len(t), -1)]
    loops = _loops(t)
    for k, rows, sides in tubes:
        x = limbs.all[k]
        around = [limbs.ring(k, r, sides)[0] for r in rows]
        loop = min(loops, key=lambda l: np.linalg.norm(p[l].mean(0) - around[0].mean(0)))
        near = np.linalg.norm(around[0][:, None] - p[loop][None], axis=2)
        joined = len(loop) == sides and near.min(1).max() < 1e-3  # (the collapse has kept the ring it was given)
        grid = np.arange(at, at + len(rows) * sides).reshape(len(rows), sides)
        if joined:
            grid = np.concatenate([loop[near.argmin(1)][None], np.arange(at, at + (len(rows) - 1) * sides).reshape(-1, sides)])
            around = around[1:]
        tip = x.name not in hollow
        points += around + ([x.joints[-1][None]] if tip else [])
        at += len(around) * sides + tip
        mine = []
        for i in range(len(rows) - 1):
            for j in range(sides):
                a, b, c, d = grid[i, j], grid[i, (j + 1) % sides], grid[i + 1, j], grid[i + 1, (j + 1) % sides]
                mine += [(a, b, c), (b, d, c)] if (i + j) % 2 else [(a, b, d), (a, d, c)]
        if tip:
            mine += [(grid[-1, j], grid[-1, (j + 1) % sides], at - 1) for j in range(sides)]
        if not joined:
            mine += [tuple(v) for v in _sewn(limbs, k, p, loop, grid[0])]
        tris.append(np.array(mine))
        of.append(np.full(len(mine), k))
    points, tris = np.concatenate(points), _outward(limbs, np.concatenate(points), np.concatenate(tris), np.concatenate(of))
    points, tris = _welded(points, tris)
    print(f'  few: {len(tris)} triangles, {spent} of them the limbs\'; the body cut at ' + ', '.join(f'{limbs.names[k]} {r[0]:.1f}' for k, r, _ in tubes), flush=True)
    return points, tris


def _welded(p, t):
    """The mesh with what lies at one place made one point, and no triangle left that has shrunk to a line (where a strip was sewn to a ring
    the collapse had kept but for a point)."""
    _, first, at = np.unique(p.round(6), axis=0, return_index=True, return_inverse=True)
    t = first[at.ravel()][t]
    t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 2] != t[:, 0])]
    used, local = np.unique(t, return_inverse=True)
    return p[used], local.reshape(-1, 3)


def _to_rings(limbs, p, t, tubes):
    """The dense body with a strip sewn from each cut's edge to its limb's first ring, so the collapse carries the one into the other."""
    loops = _loops(t)
    points, tris, at = [p], [t], len(p)
    for k, rows, sides in tubes:
        ring, _ = limbs.ring(k, rows[0], sides)
        loop = min(loops, key=lambda l: np.linalg.norm(p[l].mean(0) - ring.mean(0)))
        strip = _sewn(limbs, k, p, loop, np.arange(at, at + sides))
        points.append(ring)
        at += sides
        tris.append(_wound_like(t, strip))
    return np.concatenate(points), np.concatenate(tris)


def _wound_like(t, strip):
    """A strip wound as the mesh it is sewn to: where they share an edge, each goes along it the other way."""
    have = {(int(x[c]), int(x[(c + 1) % 3])) for x in t for c in range(3)}
    same = sum((int(x[c]), int(x[(c + 1) % 3])) in have for x in strip for c in range(3))
    back = sum((int(x[(c + 1) % 3]), int(x[c])) in have for x in strip for c in range(3))
    return strip[:, ::-1] if same > back else strip


def _whole(p, t):
    """The mesh's largest piece, with no triangle laid on another and no point that two sheets of the skin share."""
    from tripo_field import largest
    _, back, n = np.unique(np.sort(t, 1), axis=0, return_inverse=True, return_counts=True)
    t = t[n[back.ravel()] == 1]
    corner = np.arange(3 * len(t)).reshape(-1, 3)
    parent = np.arange(3 * len(t))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x
    seen = {}
    for i, tri in enumerate(t):  # (two triangles that share an edge share both its points: their corners are one)
        for c in range(3):
            a, b = int(tri[c]), int(tri[(c + 1) % 3])
            k = (min(a, b), max(a, b))
            ends = {a: corner[i, c], b: corner[i, (c + 1) % 3]}
            if k in seen:
                for v in k:
                    parent[find(ends[v])] = find(seen[k][v])
            else:
                seen[k] = ends
    root = np.array([find(x) for x in range(3 * len(t))])
    keep, at = np.unique(root, return_inverse=True)
    return largest(p[t.ravel()[keep]], at.reshape(-1, 3))


def _loops(t):
    """The edges left open, in loops: [the points round each, in order]."""
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])
    key = {}
    for a, b in e:
        k = (min(a, b), max(a, b))
        key[k] = key.get(k, 0) + 1
    nxt = {}
    for (a, b), n in key.items():
        if n == 1:
            nxt.setdefault(a, []).append(b)
            nxt.setdefault(b, []).append(a)
    out, seen = [], set()
    for s in nxt:
        if s in seen:
            continue
        loop, prev, here = [s], None, s
        seen.add(s)
        while True:
            on = [q for q in nxt[here] if q != prev and q not in seen]
            if not on:
                break
            prev, here = here, on[0]
            loop.append(here)
            seen.add(here)
        if len(loop) > 2:
            out.append(np.array(loop))
    return out


def _sewn(limbs, k, p, loop, around):
    """The strip between an open edge and a limb's first ring (`around`: its points' numbers), both walked round the limb the same way."""
    sides = len(around)
    turn = limbs.on(p[loop], k)[:, 4]
    order = np.argsort(turn)
    loop, turn = loop[order], turn[order]
    ring = np.arange(sides) / sides
    out = []
    i = j = 0
    m = len(loop)
    while i < m or j < sides:
        a, b = loop[i % m], around[j % sides]
        next_i = turn[i % m] + i // m if i < m else np.inf
        ti = (turn[(i + 1) % m] + (i + 1) // m) if i < m else np.inf
        tj = (ring[(j + 1) % sides] + (j + 1) // sides) if j < sides else np.inf
        if ti <= tj and next_i < np.inf:
            out.append((a, loop[(i + 1) % m], b))
            i += 1
        else:
            out.append((a, around[(j + 1) % sides], b))
            j += 1
    return np.array(out)


def _outward(limbs, p, t, of):
    """The limbs' triangles (`of`: which limb each is of, -1 the body's, which are so already) wound to face away from their limb's middle."""
    t = t.copy()
    mid = p[t].mean(1)
    n = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    for k in range(len(limbs)):
        i = np.flatnonzero(of == k)
        line = limbs.line(k)[0]
        near = line[np.linalg.norm(mid[i][:, None] - line[None], axis=2).argmin(1)]
        back = i[((mid[i] - near) * n[i]).sum(1) < 0]
        t[back] = t[back][:, ::-1]
    return t
