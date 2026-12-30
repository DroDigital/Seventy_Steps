"""
The tentacle Tripo AI made for Wilbur Whateley, laid straight, for the limbs that come out of the investigator's clothes
(docs/creature_models/outsideness.md). His own model wears it too, but there twenty of them share a corner of one page with a giant's
body, made to be seen from ten metres: beside the investigator's coat, two metres from the eye, that surface lay in blocks. Here the
tentacle has a page to itself. Nothing is painted, shaded or modelled: every texel is the download's own colour at its place, and every
triangle the download's own flesh, collapsed.

    node tools/creatures/glb_plain.mjs <download.glb> <plain.glb>            (the download: docs/creature_models/wilbur_whateley.md, "The tentacle")
    python3 -I tools/creatures/tripo_body.py wilbur_whateley_feeler <plain.glb> --ahead y
    python3 -I tools/creatures/outsideness_feeler.py                         -> tools/creatures/build/outsideness/feeler.json (never committed)
    node tools/creatures/outsideness.mjs                                     cuts the six of it, and writes the model

The page is the tentacle's skin unrolled: around it from left to right, from its root (below) to the inside of its mouth (above) by the way
over its surface. What the tool leaves is, for each level of detail: where each point lies (across, across, and down it: 0 at the cut root, 1 at
the mouth's end), its place on the page, and the triangles; the tentacle's own girth down it; and the page, its colours counted.
"""

from __future__ import annotations

import base64
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, 'creatures')]

import numpy as np  # noqa: E402

import mesh_ops  # noqa: E402
import wilbur_whateley_tentacles as his  # noqa: E402
from tube_dress import Tube, _far  # noqa: E402

DENSE = 60000  # triangles of the tentacle its page is read from
LODS = (2600, 420, 70)  # triangles of one limb at each level of detail
SIZE = 1024  # the page
EDGE = 8  # texels at the page's two sides that show what lies past the seam, for the coarser pages the card makes of it
COLOURS = 255
TURN = 2.0 * np.pi


def around(q):
    """The angle about the line of each point, 0..1."""
    return (np.arctan2(q[:, 1], q[:, 0]) / TURN) % 1.0


def unrolled(place, T):
    """Points for the page: each triangle's three on one side of the seam. New points (index into the old, place around), triangles."""
    corner = place[T]
    wide = np.ptp(corner, axis=1) > 0.5
    shift = (wide[:, None] & (corner < 0.5)).astype(int)
    keys, inverse = np.unique(np.stack([T.reshape(-1), shift.reshape(-1)], 1), axis=0, return_inverse=True)
    return keys[:, 0], place[keys[:, 0]] + keys[:, 1], inverse.reshape(-1, 3)


def across(u):
    """A place around it (0..1, or a little past 1) as a place on the page."""
    return (EDGE + u * (SIZE - 2 * EDGE)) / SIZE


def page(tube, place, up, T):
    """Where on the download each texel lies: the page's triangles filled one by one."""
    old, u, tri = unrolled(place, T)
    at = np.full((SIZE, SIZE, 3), np.nan)
    source = tube.P[old]
    for turn in (-1.0, 0.0, 1.0):  # (what lies past the seam is shown on both sides of it)
        x = (EDGE + (u + turn) * (SIZE - 2 * EDGE)) - 0.5
        y = up[old] * SIZE - 0.5
        for a, b, c in tri:
            x0, x1 = int(np.floor(min(x[a], x[b], x[c]))), int(np.ceil(max(x[a], x[b], x[c])))
            y0, y1 = int(np.floor(min(y[a], y[b], y[c]))), int(np.ceil(max(y[a], y[b], y[c])))
            x0, x1, y0, y1 = max(x0, 0), min(x1, SIZE - 1), max(y0, 0), min(y1, SIZE - 1)
            if x1 < x0 or y1 < y0:
                continue
            area = (x[b] - x[a]) * (y[c] - y[a]) - (x[c] - x[a]) * (y[b] - y[a])
            if abs(area) < 1e-9:
                continue
            gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
            wb = ((gx - x[a]) * (y[c] - y[a]) - (x[c] - x[a]) * (gy - y[a])) / area
            wc = ((x[b] - x[a]) * (gy - y[a]) - (gx - x[a]) * (y[b] - y[a])) / area
            wa = 1.0 - wb - wc
            inside = (wa >= -0.02) & (wb >= -0.02) & (wc >= -0.02)
            at[gy[inside], gx[inside]] = wa[inside, None] * source[a] + wb[inside, None] * source[b] + wc[inside, None] * source[c]
    from scipy.ndimage import distance_transform_edt
    empty = np.isnan(at[:, :, 0])
    near = distance_transform_edt(empty, return_distances=False, return_indices=True)
    print(f'the page: {100 * empty.mean():.1f}% of it filled from beside')
    return at[near[0], near[1]]


def main():
    from PIL import Image
    from scipy.spatial import cKDTree
    tube = Tube(his.TENTACLE, his.SOURCE_HEIGHT, light=DENSE, cut=his.CUT)
    down = tube.u * tube.length + tube.e
    whole = float(down.max())
    straight = np.stack([tube.x, tube.y, down / whole], 1)
    root = int(np.argmin(down))
    over = _far(tube.P, tube.T, root)
    ring = np.nonzero(down < 0.02 * whole)[0]  # (the way over the skin from the whole of its cut end, not from one side of it)
    over = np.min([_far(tube.P, tube.T, int(k)) for k in ring[:: max(1, len(ring) // 16)]], axis=0)
    up = np.clip(over / over.max(), 0.0, 1.0)
    place = around(straight)
    print(f'the tentacle: {whole:.3f} m along, {over.max():.3f} m over its skin, its mouth the last {tube.mouth_length:.3f}')

    src = page(tube, place, up, tube.T)
    rgb = (np.clip(tube.colour(src), 0.0, 1.0) * 255 + 0.5).astype(np.uint8)[::-1]  # (the file's rows run top first)
    counted = Image.fromarray(rgb).quantize(COLOURS, method=Image.Quantize.MEDIANCUT, kmeans=4, dither=Image.Dither.NONE)
    palette = np.array(counted.getpalette()[: COLOURS * 3], np.uint8).reshape(-1, 3)
    texels = np.array(counted, np.uint8)

    metres = straight * [1.0, 1.0, whole]
    tree = cKDTree(metres)
    lods = []
    for many in LODS:
        P, T = mesh_ops.decimate(metres, tube.T, many)
        P, T = np.asarray(P, float), np.asarray(T, int)
        d, near = tree.query(P, k=4)
        w = 1.0 / np.maximum(d, 1e-6)
        height = (up[near] * w).sum(1) / w.sum(1)
        old, u, tri = unrolled(around(P), T)
        lods.append({'at': np.round(np.stack([P[old, 0], P[old, 1], P[old, 2] / whole], 1), 6).reshape(-1).tolist(),
                     'uv': np.round(np.stack([across(u), height[old]], 1), 6).reshape(-1).tolist(), 'one': old.tolist(), 'index': tri.reshape(-1).tolist()})
        print(f'{len(T)} triangles, {len(old)} points')
    edges = np.linspace(0.0, 1.0, 41)
    r = np.hypot(straight[:, 0], straight[:, 1])
    girth = [float(r[(straight[:, 2] >= a) & (straight[:, 2] <= b)].mean()) for a, b in zip(edges[:-1], edges[1:])]
    work = os.path.join(HERE, 'build', 'outsideness')
    os.makedirs(work, exist_ok=True)
    Image.fromarray(palette[texels]).save(os.path.join(work, 'page.png'))
    with open(os.path.join(work, 'feeler.json'), 'w') as f:
        json.dump({'long': whole, 'mouth': tube.mouth_length / whole, 'girth': girth, 'lods': lods, 'size': SIZE, 'palette': palette.reshape(-1).tolist(), 'texels': base64.b64encode(texels.tobytes()).decode()}, f)
    print('girth', [round(g, 4) for g in girth])


if __name__ == '__main__':
    main()
