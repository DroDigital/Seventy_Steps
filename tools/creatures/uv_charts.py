"""
A creature's UVs as few, large charts (docs/CREATURE_MODELS.md, "What a full Blender adds"; build.py --alt unwrap=charts): the
body is cut where its parts meet (the shoulder, the wrist, the neck, the hip: where it will sever), each part is laid flat by
Blender's minimum-stretch unwrap (SLIM, 4.3 on), and a part that will not lie flat inside the brief's stretch is cut in two by
the way its faces turn and laid again, until every chart does. The smart projection cuts by angle alone and leaves some three
hundred islands, whose gutters are most of what a page loses.
"""

from __future__ import annotations

import numpy as np

import mesh_ops
from mesh_ops import _drop, _object


def _edges(tris):
    """Each edge's triangles: {(a, b): [triangle, ...]}."""
    out = {}
    for t in range(len(tris)):
        for c in range(3):
            a, b = int(tris[t, c]), int(tris[t, (c + 1) % 3])
            out.setdefault((a, b) if a < b else (b, a), []).append(t)
    return out


def _pieces(label, edge_tris, count):
    """Charts as joined pieces: triangles that share an edge and a label are one chart."""
    parent = np.arange(count)

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x
    for ts in edge_tris.values():
        if len(ts) == 2 and label[ts[0]] == label[ts[1]]:
            parent[find(ts[0])] = find(ts[1])
    return np.unique(np.array([find(t) for t in range(count)]), return_inverse=True)[1]


def _absorb(chart, edge_tris, least):
    """A chart of a few triangles joins the neighbour it shares most edges with: no dust on the page."""
    for _ in range(4):
        size = np.bincount(chart)
        small = size[chart] < least
        if not small.any():
            break
        votes = {}
        for ts in edge_tris.values():
            if len(ts) == 2 and chart[ts[0]] != chart[ts[1]]:
                for a, b in ((ts[0], ts[1]), (ts[1], ts[0])):
                    if small[a] and size[chart[b]] >= size[chart[a]]:
                        votes.setdefault(int(chart[a]), {}).setdefault(int(chart[b]), 0)
                        votes[int(chart[a])][int(chart[b])] += 1
        if not votes:
            break
        for c, v in votes.items():
            chart[chart == c] = max(v, key=v.get)
        chart = np.unique(chart, return_inverse=True)[1]
    return chart


def _stretch(points, tris, cuv):
    """Each triangle's texel density (unscaled) and its pull: the most one edge is stretched against another."""
    a3 = 0.5 * np.linalg.norm(np.cross(points[tris[:, 1]] - points[tris[:, 0]], points[tris[:, 2]] - points[tris[:, 0]]), axis=1)
    e1, e2 = cuv[:, 1] - cuv[:, 0], cuv[:, 2] - cuv[:, 0]
    a2 = 0.5 * np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0])
    l3 = np.stack([np.linalg.norm(points[tris[:, i]] - points[tris[:, (i + 1) % 3]], axis=1) for i in range(3)], 1)
    l2 = np.stack([np.linalg.norm(cuv[:, i] - cuv[:, (i + 1) % 3], axis=1) for i in range(3)], 1)
    per = l2 / np.maximum(l3, 1e-12)
    return a3, np.sqrt(a2 / np.maximum(a3, 1e-14)), per.max(1) / np.maximum(per.min(1), 1e-12)


def _slim(bpy, obj):
    bpy.ops.uv.unwrap(method='MINIMUM_STRETCH', fill_holes=False, correct_aspect=True, margin=0.001, iterations=30)


def _flatten(points, tris, chart, seams, opened, session, each=False, laid=None):
    """Every chart laid flat by the minimum-stretch unwrap. Where Blender gives one up it now and then gives up all (no numbers at
    all), and an operator after that fails: `each` lays every chart on its own instead (the same unwrap, island by island), and only
    one it cannot lay is left without numbers, to be cut again. `laid` ({chart: its rule}): those a creature lays by a rule of its own."""
    if not each:
        return session(points, tris, _slim, seams=seams)
    out = np.full((len(tris), 3, 2), np.nan)
    for c in range(int(chart.max()) + 1):
        of = np.nonzero(chart == c)[0]
        if laid and laid.get(c):
            out[of] = laid[c](points[tris[of]].reshape(-1, 3)).reshape(-1, 3, 2)
            continue
        used, local = np.unique(tris[of], return_inverse=True)
        sub = local.reshape(-1, 3)
        probe = _object(points[used], sub)
        edges = [tuple(sorted(int(used[v]) for v in e.vertices[:])) for e in probe.data.edges]
        _drop(probe)
        try:
            out[of] = session(points[used], sub, _slim, seams=np.array([e in opened for e in edges], bool))
        except RuntimeError:  # (left without numbers: cut again)
            pass
    return out


def unwrap(points, tris, part, boost=None, rounds=14, least=4, low=0.62, high=1.8, pull=1.7, toward=None, laid=None):
    """The corners' UVs (unpacked). `part`: a label for each triangle, the charts to begin from. `toward` ({label: a direction}):
    the parts that are tubes, opened along the side they face (uv_seams.py) so each lies flat whole. `laid` ({label: a rule, points ->
    their places on the flat}): charts laid by a rule of the creature's own and let be however they stretch, as a ribbon by its length and
    breadth, whose ruffles would else cut it to bits. A rule of None is Blender's own unwrap, let be too: a face kept whole."""
    from mesh_alt import _uv_session
    probe = _object(points, tris)
    mesh_edges = [tuple(sorted(e.vertices[:])) for e in probe.data.edges]
    _drop(probe)
    edge_tris = _edges(tris)
    fn = np.cross(points[tris[:, 1]] - points[tris[:, 0]], points[tris[:, 2]] - points[tris[:, 0]])
    area = 0.5 * np.linalg.norm(fn, axis=1)
    fn /= np.maximum(2 * area[:, None], 1e-12)
    chart = _absorb(_pieces(part, edge_tris, len(tris)), edge_tris, least)
    opened = set()
    if toward:
        import uv_seams
        named = {c: toward[int(np.bincount(part[chart == c]).argmax())] for c in range(int(chart.max()) + 1) if int(np.bincount(part[chart == c]).argmax()) in toward}
        opened = uv_seams.tube_seams(points, tris, chart, named)
    freed = False
    for turn in range(rounds):
        seams = np.array([len(edge_tris[e]) != 2 or chart[edge_tris[e][0]] != chart[edge_tris[e][1]] or e in opened for e in mesh_edges], bool)
        mostly = [int(np.bincount(part[chart == c]).argmax()) for c in range(int(chart.max()) + 1)] if laid else []
        let = {c: laid[label] for c, label in enumerate(mostly) if label in laid}
        cuv = _flatten(points, tris, chart, seams, opened, _uv_session, each=bool(toward), laid=let)
        a3, density, aniso = _stretch(points, tris, cuv)
        cut, off = [], np.zeros(len(tris), bool)
        broken = ~np.isfinite(cuv).all(axis=(1, 2))  # a chart Blender's unwrap could not solve is left with no place on the page: cut it again
        for c in range(int(chart.max()) + 1):
            of = np.nonzero(chart == c)[0]
            if broken[of].any():
                cut.append(c)
                off[of] = True
                continue
            if len(of) < 2 or c in let:
                continue
            order = np.argsort(density[of])
            median = density[of][order][np.searchsorted(np.cumsum(a3[of][order]), a3[of].sum() / 2)]
            more = float(np.mean(boost[of])) if boost is not None else 1.0
            ratio = density[of] / max(median, 1e-12)
            # a chart given more texels has less room to stretch: its bounds drawn in toward its median by its boost, never to nothing;
            # one given fewer has more, its bounds let out by as much. (Until 2026-12-12 the ratio itself was multiplied by the boost,
            # which at 1.8 put half of every such chart over the bound on every round, so a boosted head ended freed into one-triangle
            # slivers; until 2026-12-19 it still was for a boost under 1, which at 0.4 put nearly all of Lilith's wings over it:
            # docs/DECISIONS.md)
            bad = (ratio < 1.0 - (1.0 - low) / more) | (ratio > 1.0 + (high - 1.0) / more)
            if bad.any() or np.percentile(aniso[of], 97) > pull:
                cut.append(c)
                off[of[bad | (aniso[of] > pull)]] = True
        print(f'  charts: {int(chart.max()) + 1}, {len(cut)} still stretched', flush=True)
        if not cut or freed:
            break
        if turn >= rounds - 2:  # what no cut has mended: the few triangles still stretched are set free, each a chart of its own
            chart[off] = int(chart.max()) + 1 + np.arange(int(off.sum()))
            chart = np.unique(chart, return_inverse=True)[1]  # (a chart all set free leaves no number empty behind it)
            freed = True
            continue
        nxt = int(chart.max()) + 1
        for c in cut:  # in two by the way its faces turn: a limb into two shells, a shell into two strips
            of = np.nonzero(chart == c)[0]
            centred = fn[of] - np.average(fn[of], axis=0, weights=area[of])
            axis = np.linalg.eigh((centred * area[of, None]).T @ centred)[1][:, -1]
            side = centred @ axis > 0
            if side.all() or not side.any():
                continue
            chart[of[side]] = nxt
            nxt += 1
        chart = _absorb(_pieces(chart, edge_tris, len(tris)), edge_tris, least)
    assert np.isfinite(cuv).all(), 'a chart Blender could not lay flat was never mended'
    # each chart set apart on the unpacked page: Blender lays each in the unit square, and where two charts share a point at the same
    # place there (a freed triangle's corner at (0, 0)) the packer (mesh_ops.islands_of) would read them as one island and size them
    # together, the small one at many times its texels (2026-12-07)
    return cuv + np.stack([2.0 * chart, np.zeros(len(chart))], 1)[:, None, :]
