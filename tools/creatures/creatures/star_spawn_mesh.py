"""
The star-spawn's few triangles (build.py's `few`). The body is collapsed as every creature's is (mesh_ops.decimate). The arms are not:
a collapse leaves a smooth hose in slivers as long as it is straight, which fold when it bends. So each arm is cut from the dense skin
where it is wholly its own (`_free`), and given even rings from there to its tip, set about its own curve (star_spawn_flesh.py), and the
first ring is sewn to the edge the cut left.
"""

from __future__ import annotations

import numpy as np

import star_spawn_arms as arms
import star_spawn_flesh as flesh

RINGS = {arms.FRONT: (9, 3.0), arms.SIDE: (6, 2.6), arms.HIND: (6, 2.6), arms.TAIL: (6, 2.6)}  # points to a ring, and rings to a bone
CLEAR = 0.17  # metres of skin between an arm and all else before it is its own


def _ring(k, t, n):
    """Ring `t` (in bones) of arm `k`: `n` points on its skin, the first on the middle of its back; and their turns round it."""
    _, (P, own, T, down, way, gone) = flesh._lines()
    of = np.flatnonzero(own == k)
    at = lambda a: np.array([np.interp(t, T[of], a[of, i]) for i in range(3)])  # noqa: E731
    c, d, v = at(P), at(way), at(down)
    d /= np.linalg.norm(d)
    v -= d * (v @ d)
    v /= np.linalg.norm(v)
    turn = np.arange(n) / n
    a = (turn - 0.5) * 2 * np.pi
    out = np.cos(a)[:, None] * v + np.sin(a)[:, None] * np.cross(d, v)
    name = arms.NAMES[k]
    g = float(arms.girth(name, t / arms.kind(name)['n']))
    b = np.stack([np.full(n, float(k)), np.full(n, t), np.full(n, g), np.full(n, g), turn, np.full(n, np.interp(t, T[of], gone[of]))], 1)
    return c + out * (g * flesh._relief_at(b))[:, None], turn


def _free(k):
    """How far along arm `k` (in bones) it is clear of the body and of the other arms all the way round."""
    n = arms.kind(arms.NAMES[k])['n']
    for t in np.arange(0.8, n * 0.6, 0.1):
        p, _ = _ring(k, t, 16)
        others = np.min([flesh.on_arm(p, j)[:, 2] for j in range(len(arms.NAMES)) if j != k], 0)
        if min(flesh.off_body(p).min(), others.min()) > CLEAR:
            return float(t)
    raise SystemExit(f'{arms.NAMES[k]} is never clear of the body')


def few(target, spare):
    """The skin in `target` triangles: points, triangles. `spare(points)`: what of the body the collapse keeps more of."""
    from mesh_ops import decimate
    P, Q = flesh.shaped()
    T = np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]])
    tubes, spent, beyond = [], 0, np.zeros(len(P), bool)
    off = flesh.off_body(P)
    for k, name in enumerate(arms.NAMES):
        n = arms.kind(name)['n']
        sides, rate = RINGS[name[:-1]]
        t0 = _free(k)
        rows = np.linspace(t0, n - 0.12, int(round((n - 0.12 - t0) * rate)) + 1)
        a = flesh.on_arm(P, k)
        beyond |= (a[:, 2] < 0.10) & (off > 0.06) & (a[:, 1] > t0 - 0.12)
        tubes.append((k, rows, sides))
        spent += 2 * sides * (len(rows) - 1) + sides
    keep = ~beyond[T].all(1)
    used, local = np.unique(T[keep], return_inverse=True)
    p, t = _whole(P[used], local.reshape(-1, 3))
    p, t = _to_rings(p, t, tubes)
    p, t = decimate(p, t, target - spent, spare=spare(p), first=2.0)
    p, t = _whole(p, t)
    points, tris, at, of = [p], [t], len(p), [np.full(len(t), -1)]
    loops = _loops(t)
    for k, rows, sides in tubes:
        name = arms.NAMES[k]
        rings = [_ring(k, r, sides)[0] for r in rows]
        loop = min(loops, key=lambda l: np.linalg.norm(p[l].mean(0) - rings[0].mean(0)))
        near = np.linalg.norm(rings[0][:, None] - p[loop][None], axis=2)
        joined = len(loop) == sides and near.min(1).max() < 1e-3  # (the collapse has kept the ring it was given)
        grid = np.arange(at, at + len(rows) * sides).reshape(len(rows), sides)
        if joined:
            grid = np.concatenate([loop[near.argmin(1)][None], np.arange(at, at + (len(rows) - 1) * sides).reshape(-1, sides)])
            rings = rings[1:]
        points += rings + [arms.rest(name)[-1][None]]
        at += len(rings) * sides + 1
        mine = []
        for i in range(len(rows) - 1):
            for j in range(sides):
                a, b, c, d = grid[i, j], grid[i, (j + 1) % sides], grid[i + 1, j], grid[i + 1, (j + 1) % sides]
                mine += [(a, b, c), (b, d, c)] if (i + j) % 2 else [(a, b, d), (a, d, c)]
        mine += [(grid[-1, j], grid[-1, (j + 1) % sides], at - 1) for j in range(sides)]
        if not joined:
            mine += [tuple(x) for x in _sewn(k, p, loop, grid[0])]
        tris.append(np.array(mine))
        of.append(np.full(len(mine), k))
    points, tris = np.concatenate(points), _outward(np.concatenate(points), np.concatenate(tris), np.concatenate(of))
    points, tris = _welded(points, tris)
    print(f'  few: {len(tris)} triangles, {spent} of them the arms\'; the body cut at ' + ', '.join(f'{arms.NAMES[k]} {r[0]:.1f}' for k, r, _ in tubes), flush=True)
    return points, tris


def _welded(p, t):
    """The mesh with what lies at one place made one point, and no triangle left that has shrunk to a line (where a strip was sewn to a ring
    the collapse had kept but for a point)."""
    _, first, at = np.unique(p.round(6), axis=0, return_index=True, return_inverse=True)
    t = first[at.ravel()][t]
    t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 2] != t[:, 0])]
    used, local = np.unique(t, return_inverse=True)
    return p[used], local.reshape(-1, 3)


def _to_rings(p, t, tubes):
    """The dense body with a strip sewn from each cut's edge to its arm's first ring, so the collapse carries the one into the other."""
    loops = _loops(t)
    points, tris, at = [p], [t], len(p)
    for k, rows, sides in tubes:
        ring, _ = _ring(k, rows[0], sides)
        loop = min(loops, key=lambda l: np.linalg.norm(p[l].mean(0) - ring.mean(0)))
        strip = _sewn(k, p, loop, np.arange(at, at + sides))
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


def _sewn(k, p, loop, around):
    """The strip between an open edge and an arm's first ring (`around`: its points' numbers), both walked round the arm the same way."""
    sides = len(around)
    turn = flesh.on_arm(p[loop], k)[:, 4]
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


def _outward(p, t, of):
    """The arms' triangles (`of`: which arm each is of, -1 the body's, which are so already) wound to face away from their arm's middle."""
    _, (P, own, *_more) = flesh._lines()
    t = t.copy()
    mid = p[t].mean(1)
    n = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    for k in range(len(arms.NAMES)):
        i = np.flatnonzero(of == k)
        line = P[own == k]
        near = line[np.linalg.norm(mid[i][:, None] - line[None], axis=2).argmin(1)]
        back = i[((mid[i] - near) * n[i]).sum(1) < 0]
        t[back] = t[back][:, ::-1]
    return t
