"""
Seams that open a tube (docs/CREATURE_MODELS.md, "What the ghoul's faults taught": seams along the spine and the inner limbs). A chart
cut where the parts meet is, for a limb or a trunk, a tube with a hole at each end; Blender's minimum-stretch unwrap cannot lay a
tube flat and gives it up (its corners left at nothing, or not numbers at all). Each such chart is opened along the side its
creature names (`SEAMS`: a part's name and the way its seam faces: the inner side of a limb, the back of a trunk), by the cheapest
run of edges from one hole to the next until every hole is joined, edges that face that way costing least. Then it lies flat as
one piece.
"""

from __future__ import annotations

import heapq

import numpy as np


def _loops(chart_tris, tris):
    """A chart's boundary edges grouped into loops: [[vertex, ...], ...] (the vertices of each)."""
    count = {}
    for t in chart_tris:
        for c in range(3):
            a, b = int(tris[t, c]), int(tris[t, (c + 1) % 3])
            key = (a, b) if a < b else (b, a)
            count[key] = count.get(key, 0) + 1
    edges = [e for e, n in count.items() if n == 1]
    parent = {}

    def find(x):
        parent.setdefault(x, x)
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x
    for a, b in edges:
        parent[find(a)] = find(b)
    loops = {}
    for a, b in edges:
        loops.setdefault(find(a), set()).update((a, b))
    return [sorted(v) for v in loops.values()]


def tube_seams(points, tris, chart, toward):
    """Edges to cut so that each chart named in `toward` ({chart: the way its seam should face}) is opened from hole to hole: a set of
    (a, b) with a < b."""
    fn = np.cross(points[tris[:, 1]] - points[tris[:, 0]], points[tris[:, 2]] - points[tris[:, 0]])
    fn /= np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-12)
    cut = set()
    for c, way in toward.items():
        of = np.nonzero(chart == c)[0]
        loops = _loops(of, tris)
        if len(loops) < 2:
            continue
        way = np.asarray(way, float) / np.linalg.norm(way)
        graph = {}
        for t in of:
            for k in range(3):
                a, b = int(tris[t, k]), int(tris[t, (k + 1) % 3])
                facing = float(fn[t] @ way)  # (an edge's cost by the faces beside it: least where they face the seam's way)
                cost = np.linalg.norm(points[a] - points[b]) * (1.0 + 2.0 * (1.0 - facing))
                for x, y in ((a, b), (b, a)):
                    graph.setdefault(x, {})
                    graph[x][y] = min(graph[x].get(y, np.inf), cost)
        joined = set(loops[0])
        left = [set(v) for v in loops[1:]]
        while left:  # from all that is joined, the cheapest way to a hole not yet joined
            best = {v: 0.0 for v in joined}
            back = {}
            heap = [(0.0, v) for v in joined]
            heapq.heapify(heap)
            reached = None
            while heap:
                d, v = heapq.heappop(heap)
                if d > best.get(v, np.inf):
                    continue
                if any(v in hole for hole in left):
                    reached = v
                    break
                for w, cost in graph.get(v, {}).items():
                    if d + cost < best.get(w, np.inf):
                        best[w], back[w] = d + cost, v
                        heapq.heappush(heap, (d + cost, w))
            if reached is None:
                break
            hole = next(h for h in left if reached in h)
            left.remove(hole)
            v = reached
            while v in back:
                u = back[v]
                cut.add((u, v) if u < v else (v, u))
                joined.add(u)
                v = u
            joined |= hole
    return cut
