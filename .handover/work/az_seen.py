"""Which places of Azathoth behind a mouth's lips are seen from without, and which only through the mouth."""
import sys, time
sys.path[:0] = ['/home/user/Seventy_Steps/tools/creatures', '/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np
import bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector
import s7m, wear
import azathoth_rig as rig_, azathoth_whole as whole, azathoth_paint as paint
S = '/tmp/claude-0/s/094454384426/scratchpad'
meta, blob = s7m.unpack(open(S + '/bare/azathoth.s7m', 'rb').read())
lod = wear.level(meta, blob, 0, 0.0)
P, T = lod['pos'].astype(float), lod['tris'].reshape(-1, 3)
print(len(P), len(T), P.min(0), P.max(0))
tree = BVHTree.FromPolygons([tuple(p) for p in P], [tuple(int(i) for i in t) for t in T])
c = P[T].mean(1)
n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
area = np.linalg.norm(n, axis=1) / 2
n = n / np.maximum(2 * area, 1e-9)[:, None]
sw = paint.swallowed(c)
part = lod['part'][T[:, 0]]
names = [x[0] for x in whole.laid()]
print(names, np.unique(part))
m = sw > 0.5
print('swallowed triangles', m.sum(), 'area share', area[m].sum() / area.sum())
yaw = np.radians(np.arange(0, 360, 15.0)); 
eyes = np.array([[d * np.sin(a), h, d * np.cos(a)] for d, h in ((22.0, 3.0), (32.0, 3.5), (32.0, 14.0)) for a in yaw])
t = time.time()
out = np.zeros(len(T)); thro = np.zeros(len(T))
frames = [rig_.mouth_frame(k) for k in range(len(rig_.MOUTHS))]
for i in np.flatnonzero(sw > 0.02):
    o = c[i] + n[i] * 0.02
    d = eyes - o
    L = np.linalg.norm(d, axis=1); d = d / L[:, None]
    for j in np.flatnonzero(d @ n[i] > 0.05):
        hit = tree.ray_cast(Vector(o), Vector(d[j]), L[j])
        if hit[0] is not None:
            continue
        through = False
        for at, mm, big in frames:
            a, b = (o - at) @ mm.T / big + [0, 0.5, 0], (d[j]) @ mm.T / big
            if abs(b[2]) < 1e-9: continue
            s = (0.16 - a[2]) / b[2]
            if s > 0:
                q = a + b * s
                if np.hypot(q[0] / 0.30, (q[1] - 0.56) / 0.34) < 1.1:
                    through = True
        if through: thro[i] += 1
        else: out[i] += 1
print('took', time.time() - t)
np.savez(S + '/work/az_seen.npz', out=out, thro=thro, sw=sw, c=c, area=area, part=part)
vis = out > 0
for nm, mk in (('seen from without', (out > 0) & m), ('only through a mouth', (out == 0) & (thro > 0) & m), ('both', (out > 0) & (thro > 0) & m), ('never seen', (out == 0) & (thro == 0) & m)):
    print(nm, mk.sum(), 'm2 %.1f' % area[mk].sum())
for k in np.unique(part[m]):
    q = m & (part == k)
    print(names[k] if k < len(names) else k, 'without %.1f m2, only mouth %.1f, both %.1f' % (area[q & (out > 0) & (thro == 0)].sum(), area[q & (out == 0) & (thro > 0)].sum(), area[q & (out > 0) & (thro > 0)].sum()))
