"""
Does any clip carry the body through itself? For every clip (and the rig's extremes), every other frame: the skinned lod 0 posed,
each vertex taken into every other bone's rest frame and measured against that bone's clay. A vertex counts as passing through when
it is deeper than `--depth` inside a bone's clay that it stood clear of (by 0.5 cm) at rest; a bone and its parent or child, and two
bones of one part (PARTS), fold into each other by nature and are not counted. Cloth (a creature's TAILS) is reported apart.

    python3 -I tools/creatures/crossing.py <id> [--depth 0.015] [--step 2] [--only clip,clip]

It reads the creature's last build (build/<id>/mesh.npz) and solves its clips from its module, so a clip changed is measured before
it is built. What it finds is judged, not failed: a fold of flesh pressed (an armpit, a chin) is contact, a limb through a trunk is
not (docs/creature_models/reanimated_corpse.md).
"""

import argparse
import importlib
import os
import sys

import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument('creature')
ap.add_argument('--depth', type=float, default=0.015)
ap.add_argument('--step', type=int, default=2)
ap.add_argument('--only', default='')
a = ap.parse_args()
TOOLS = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [TOOLS, os.path.join(TOOLS, 'creatures')]

import keykit  # noqa: E402
from sdf import dist  # noqa: E402

mod = importlib.import_module(a.creature)
sk = mod.skeleton()
d = np.load(os.path.join(TOOLS, 'build', a.creature, 'mesh.npz'))
pos0, bi, bw = d['pos0'], d['bi0'], d['bw0']
owner = bi[np.arange(len(bi)), bw.argmax(1)].astype(int)
clay = mod.clay()
prims = {}
for p in clay.prims:
    if not p.cut:
        prims.setdefault(sk.index(p.bone), []).append(p)
part_of = {}
for part, bones in getattr(mod, 'PARTS', {}).items():
    for b in (bones if isinstance(bones, (list, tuple)) else [bones]):
        part_of[b] = part
cloth = {t[0] for t in getattr(mod, 'TAILS', [])}
n = len(sk.names)
skip = np.zeros((n, n), bool)
for i, name in enumerate(sk.names):
    skip[i, i] = True
    if sk.parent[i] >= 0:
        skip[i, sk.parent[i]] = skip[sk.parent[i], i] = True
    for j, other in enumerate(sk.names):
        if part_of.get(name, name) == part_of.get(other, other + '?'):
            skip[i, j] = True


def depth_in(b, pts):
    return np.min(np.stack([dist(p, pts) for p in prims[b]], 1), 1)


rest_clear = {b: depth_in(b, pos0) > 0.005 for b in prims}
clips = mod.clips(sk) + ([mod.poses(sk)] if hasattr(mod, 'poses') else [])
for clip in clips:
    if a.only and clip.name not in a.only.split(','):
        continue
    rot, pos, _ = keykit.solve_clip(mod, sk, clip)
    worst, where, worst_cloth, where_cloth = 0.0, '', 0.0, ''
    for f in range(0, clip.frames + (0 if clip.loop else 1), a.step):
        mats = sk.skin_matrices({nm: rot[f, j] for j, nm in enumerate(sk.names)}, {nm: pos[f, j] for j, nm in enumerate(sk.names)})
        posed = sk.skin(pos0, bi, bw, mats)
        for b in prims:
            r = mats[b, :, :3]
            local = (posed - mats[b, :, 3]) @ r + 0.0  # back to the bone's rest frame: R^T (p - t)
            dd = depth_in(b, local)
            bad = (dd < -a.depth) & rest_clear[b] & ~skip[owner, b]
            if not bad.any():
                continue
            k = np.nonzero(bad)[0]
            i = k[np.argmin(dd[k])]
            deep = -float(dd[i])
            is_cloth = sk.names[owner[i]] in cloth or sk.names[b] in cloth
            text = f'{sk.names[owner[i]]} into {sk.names[b]} on frame {f}, {deep * 100:.1f} cm ({int(bad.sum())} vertices; the deepest at rest {np.round(pos0[i], 3).tolist()})'
            if is_cloth:
                if deep > worst_cloth:
                    worst_cloth, where_cloth = deep, text
            elif deep > worst:
                worst, where = deep, text
    print(f'{clip.name:18s} body: {"clear" if not where else where}' + (f'   cloth: {where_cloth}' if where_cloth else ''))
