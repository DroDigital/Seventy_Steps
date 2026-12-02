"""
Measures a creature's mesh, page and weights made the build's way and the other ways of mesh_alt.py, and draws the folds posed at
their extremes (docs/CREATURE_MODELS.md, "What a full Blender adds"). Run in a Blender with scipy and Pillow, or with pip's bpy:

    python3 -I tools/creatures/stage_report.py ghoul mesh [--ways base,joints,rings,quadriflow,mmg] [--out sheet.png]
    python3 -I tools/creatures/stage_report.py ghoul weights [--ways clay,smooth,heat] [--out sheet.png]
    python3 -I tools/creatures/stage_report.py ghoul page ghoul ghoul@u_pack ...        (work folders build.py --work kept)

A fold's numbers: `err` how far the posed mesh lies from the posed clay (the dense mesh skinned the same way: what the budget costs
at the bend); `crease` the sharpest turn between two faces there; `girth kept` how far the hide near the joint still is from it,
against rest (blended matrices draw a fold thinner; dual quaternions would not). Each fold is posed as far as the creature's own clips turn it.
"""

from __future__ import annotations

import argparse
import importlib
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, 'creatures')]

import numpy as np  # noqa: E402
from PIL import Image, ImageDraw  # noqa: E402

import mesh_alt  # noqa: E402
import mesh_ops  # noqa: E402
import preview  # noqa: E402
import sdf  # noqa: E402
import weights_alt  # noqa: E402
from rig import qmul, qrot, quat  # noqa: E402

FOLDS = {'elbow': 'foreL', 'knee': 'shinL', 'shoulder': 'armL', 'jaw': 'jaw'}


def extremes(mod, sk):
    """Each fold at the furthest its own clips turn it: {label: (bone, its turn there, degrees, clip, frame)}."""
    import keykit
    best = {}
    for clip in mod.clips(sk):
        rot = keykit.solve_clip(mod, sk, clip)[0]
        for label, bone in FOLDS.items():
            turn = np.degrees(2 * np.arccos(np.clip(np.abs(rot[:, sk.index(bone), 3]), 0, 1)))
            f = int(turn.argmax())
            if label not in best or turn[f] > best[label][2]:
                best[label] = (bone, rot[f, sk.index(bone)].copy(), float(turn[f]), clip.name, f)
    return best


def fold(sk, bone):
    """A joint and the plane across it."""
    i = sk.index(bone)
    a, b = sk.head[i] - sk.head[sk.parent[i]], sk.tail[bone] - sk.head[i]
    n = a / np.linalg.norm(a) + b / np.linalg.norm(b)
    return sk.head[i], n / np.linalg.norm(n)


def below(sk, bone):
    out, i = [], sk.index(bone)
    for j in range(len(sk.names)):
        k = j
        while k >= 0 and k != i:
            k = sk.parent[k]
        if k == i:
            out.append(j)
    return out


def skin_dq(sk, points, bi, bw, rot):
    """The same weights blended as dual quaternions: what a shader that keeps a fold's volume would draw (the game's blends matrices)."""
    wq, wp = sk.world(rot)
    real = np.array(wq)
    move = np.array([wp[i] - qrot(wq[i], sk.head[i]) for i in range(len(sk.names))])
    dual = 0.5 * np.array([qmul(np.append(move[i], 0.0), real[i]) for i in range(len(sk.names))])
    r, d = real[bi], dual[bi]  # (N, 4, 4)
    sign = np.where((r * r[:, :1]).sum(-1, keepdims=True) < 0, -1.0, 1.0)
    r, d = (r * sign * bw[..., None]).sum(1), (d * sign * bw[..., None]).sum(1)
    length = np.linalg.norm(r, axis=1, keepdims=True)
    r, d = r / length, d / length
    u, w = r[:, :3], r[:, 3:]
    t = 2 * (w * d[:, :3] - d[:, 3:] * u + np.cross(u, d[:, :3]))
    return points + 2 * np.cross(u, np.cross(u, points) + w * points) + t


def welded(pos, tris):
    """The mesh's points with a seam's doubles made one, so its edges are the body's."""
    _, first, inverse = np.unique(np.round(pos / 1e-5).astype(np.int64), axis=0, return_index=True, return_inverse=True)
    return first, inverse.reshape(-1)[tris]


def creases(p, t, at, reach):
    """The turn, in degrees, between each pair of faces that share an edge near `at`."""
    fn = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    fn /= np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-12)
    seen, out = {}, []
    for f in np.nonzero(np.linalg.norm(p[t].mean(1) - at, axis=1) < reach)[0]:
        for c in range(3):
            key = tuple(sorted((int(t[f, c]), int(t[f, (c + 1) % 3]))))
            if key in seen:
                out.append(np.degrees(np.arccos(np.clip(fn[f] @ fn[seen[key]], -1, 1))))
            seen[key] = f
    return np.array(out or [0.0])


def nearest(p, t, queries):
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    tree = BVHTree.FromPolygons([Vector(v) for v in p], [tuple(int(i) for i in f) for f in t])
    return np.array([tree.find_nearest(Vector(q))[3] for q in queries])


def picture(p, t, at, size=270, span=1.1, view='left'):
    """The posed body about a joint, its faces lit and its edges drawn."""
    nrm = mesh_ops.normals(p, t)
    img, _, tri_at, _ = preview.raster(p, t, view, size * 2, span, tuple(at), preview.lambert(nrm, floor=0.5) * 0.86)
    look, right, up = preview.frame(view)
    rel = p - at
    xy = np.stack([(rel @ right / span + 0.5) * size * 2, (0.5 - rel @ up / span) * size * 2], 1)
    draw = ImageDraw.Draw(img)
    for f in np.unique(tri_at[tri_at >= 0]):
        a, b, c = xy[t[f]]
        draw.line([tuple(a), tuple(b), tuple(c), tuple(a)], fill=(28, 30, 34), width=1)
    return img.resize((size, size), Image.LANCZOS)


def sheet(rows, names, path, size=270):
    out = Image.new('RGB', (size * len(FOLDS) + 86, size * len(rows)), (40, 44, 48))
    draw = ImageDraw.Draw(out)
    for r, (row, name) in enumerate(zip(rows, names)):
        draw.text((6, r * size + 8), name, fill=(230, 230, 220))
        for c, img in enumerate(row):
            out.paste(img, (86 + c * size, r * size))
    for c, name in enumerate(FOLDS):
        draw.text((92 + c * size, 6), name, fill=(230, 230, 220))
    out.save(path)


def measure(mod, sk, clay, dense, ways, out):
    """`ways`: name -> (points, triangles, bones, weights). A line of numbers for each, and the folds drawn."""
    dp, dt = dense
    dbi, dbw, _ = sk.weights(dp, clay)
    folds = extremes(mod, sk)
    print('folds, each at the furthest its clips turn it: ' + ', '.join(f'{k} {v[2]:.0f} degrees ({v[3]} frame {v[4]})' for k, v in folds.items()))
    rows = []
    for name, (p, t, bi, bw) in ways.items():
        first, wt = welded(p, t)
        wp, wbi, wbw = p[first], bi[first], bw[first]
        far = nearest(p, t, dp[::3])
        e = np.sort(np.concatenate([wt[:, [0, 1]], wt[:, [1, 2]], wt[:, [2, 0]]]), 1)
        angles = []
        for c in range(3):
            u, v = wp[wt[:, (c + 1) % 3]] - wp[wt[:, c]], wp[wt[:, (c + 2) % 3]] - wp[wt[:, c]]
            angles.append(np.degrees(np.arccos(np.clip((u * v).sum(1) / np.maximum(np.linalg.norm(u, axis=1) * np.linalg.norm(v, axis=1), 1e-12), -1, 1))))
        print(f'{name:11s} {len(t)} triangles, {len(p)} vertices for {len(wp)} points; from the clay {far.mean() * 1000:.1f} mm on average, {np.percentile(far, 99) * 1000:.0f} mm at the 99th, '
              f'{far.max() * 1000:.0f} mm at worst; {100 * (np.min(angles, 0) < 15).mean():.0f}% slivers (an angle under 15 degrees)')
        row = []
        for label, (bone, q, deg, clip, frame) in folds.items():
            rot, (at, n) = {bone: q}, fold(sk, bone)
            reach = 1.5 * mesh_alt._girth(dp, [(bone, at, n)])[0]
            mats = sk.skin_matrices(rot)
            posed, ideal = sk.skin(wp, wbi, wbw, mats), sk.skin(dp, dbi, dbw, mats)
            near = np.linalg.norm(dp - at, axis=1) < reach
            err = nearest(posed, wt, ideal[near])
            ends = wp[e]
            mid, along = ends.mean(1), ends[:, 1] - ends[:, 0]
            by = np.linalg.norm(mid - at, axis=1) < reach
            length = np.linalg.norm(along[by], axis=1)
            across = np.abs(along[by] @ n) / np.maximum(length, 1e-12) < np.sin(np.radians(20))
            far_side = np.zeros(len(sk.names))
            far_side[below(sk, bone)] = 1.0
            w = (wbw * far_side[wbi]).sum(1)
            mixed = (w > 0.1) & (w < 0.9) & (np.linalg.norm(wp - at, axis=1) < 2 * reach)
            s = (wp[mixed] - at) @ n
            step = np.abs(w[e[:, 0]] - w[e[:, 1]])[by]
            cr = creases(posed, wt, at, reach)
            by_v = np.linalg.norm(wp - at, axis=1) < reach
            rest = np.maximum(np.linalg.norm(wp[by_v] - at, axis=1), 1e-9)
            kept = np.linalg.norm(posed[by_v] - at, axis=1) / rest
            kept_dq = np.linalg.norm(skin_dq(sk, wp, wbi, wbw, rot)[by_v] - at, axis=1) / rest
            print(f'   {label:8s} {int((np.linalg.norm(wp - at, axis=1) < reach).sum()):3d} points within {reach * 100:.0f} cm; {100 * length[across].sum() / max(length.sum(), 1e-9):.0f}% of its edges run round the limb; '
                  f'posed, err {np.sqrt((err ** 2).mean()) * 1000:.1f} mm rms, {err.max() * 1000:.0f} mm worst; crease {np.percentile(cr, 95):.0f} deg at the 95th, {cr.max():.0f} worst; '
                  f'girth kept {100 * kept.mean():.0f}% on average, {100 * np.percentile(kept, 5):.0f}% at its thinnest ({100 * np.percentile(kept_dq, 5):.0f}% as dual quaternions); weights fall over {(np.ptp(s) if len(s) else 0) * 100:.0f} cm, {step.max() if len(step) else 0:.2f} at most across an edge')
            row.append(picture(posed, wt, at))
        rows.append(row)
    if out:
        sheet(rows, list(ways), out)
        print(out)


def gaps(tris, uv, size, step=0.25):
    """Islands, and how near two of them come on the page, in texels."""
    from scipy.spatial import cKDTree
    cuv = uv[tris]
    island = mesh_ops.islands_of(tris, cuv)
    pts, label = [], []
    for c in range(3):
        a, b = cuv[:, c] * size, cuv[:, (c + 1) % 3] * size
        for f in np.linspace(0, 1, 9):
            pts.append(a + (b - a) * f)
            label.append(island)
    pts, label = np.concatenate(pts), np.concatenate(label)
    dist, idx = cKDTree(pts).query(pts, k=24)
    other = label[idx] != label[:, None]
    return int(island.max()) + 1, float(np.where(other, dist, np.inf).min())


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('creature')
    ap.add_argument('what', choices=['mesh', 'weights', 'page'])
    ap.add_argument('works', nargs='*')
    ap.add_argument('--ways')
    ap.add_argument('--out')
    a = ap.parse_args()
    mod = importlib.import_module(a.creature)
    sk, clay = mod.skeleton(), mod.clay()
    if a.what == 'page':
        for work in a.works or [a.creature]:
            d = np.load(os.path.join(HERE, 'build', work, 'mesh.npz'))
            st = json.load(open(os.path.join(HERE, 'build', work, 'page.json')))
            count, gap = gaps(d['tris0'], d['uv0'], mod.PAGE)
            first, _ = welded(d['pos0'], d['tris0'])
            print(f"{work:22s} {st['used'] * 100:.0f}% of the page used, {st['texels_per_metre']:.0f} texels to the metre, {count} islands (nearest two {gap:.1f} texels apart), "
                  f"{len(d['pos0'])} vertices for {len(first)} points, density {st['least']:.2f} to {st['most']:.2f} of the median, worst pull {st['worst_pull']:.2f}")
        return
    field, origin = sdf.field_of(clay, 0.012)
    points, quads = sdf.surface_nets(field, origin, 0.012)
    dense = mesh_ops.decimate(points, quads, 10 ** 9, smooth=2)
    target = mod.TRIS[0] - getattr(mod, 'EXTRA_TRIS', 0)
    ways = {}
    if a.what == 'mesh':
        for way in (a.ways or 'base,joints,rings,quadriflow,mmg').split(','):
            p, t = mesh_ops.decimate(points, quads, target, smooth=2) if way == 'base' else mesh_alt.decimate(way, points, quads, target, sk, clay, smooth=2)
            bi, bw, _ = sk.weights(p, clay)
            ways[way] = (p, t, bi, bw)
    else:
        p, t = mesh_ops.decimate(points, quads, target, smooth=2)
        bi, bw, _ = sk.weights(p, clay)
        for way in (a.ways or 'clay,smooth,heat').split(','):
            ways[way] = (p, t, bi, bw) if way == 'clay' else (p, t, *weights_alt.weights(way, sk, p, t, bi, bw, np.ones(len(p), bool)))
    measure(mod, sk, clay, dense, ways, a.out)


if __name__ == '__main__':
    main()
