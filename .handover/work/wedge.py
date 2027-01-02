"""python3 -I wedge.py <asset> <x0,x1,y0,y1,z0,z1 shares of the height> "<test of r,g,b 0..1>": the triangles there of such a colour: number, corners, area, colour, where on the sheet, and the original's own colour there."""
import sys
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
sys.path[:0] = [S + '/work', R, R + '/creatures']
import numpy as np
from see import thing
name, box, test = sys.argv[1:4]
P, T, UV, img, marks, height = thing(name)
b = np.array([float(v) for v in box.split(',')]) * height
c = P[T].mean(1)
H, W = img.shape[:2]
at = np.einsum('k,tkd->td', np.full(3, 1 / 3), UV) * [W, H]
rgb = img[np.clip((H - at[:, 1]).astype(int), 0, H - 1), np.clip(at[:, 0].astype(int), 0, W - 1)][:, :3] / 255
r, g, bl = rgb.T
ok = np.all((c > b[[0, 2, 4]]) & (c < b[[1, 3, 5]]), 1) & eval(test, {'r': r, 'g': g, 'b': bl, 'np': np})
area = 0.5 * np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1)
print(name, 'height', height, 'of', len(T), 'triangles', ok.sum(), 'such; area cm2', (area[ok].sum() * 1e4).round(1))
for t in np.flatnonzero(ok)[np.argsort(-area[ok])][:30]:
    print(t, 'mid', np.round(c[t] / height, 3).tolist(), 'cm2', round(area[t] * 1e4, 2), 'rgb', (rgb[t] * 255).astype(int).tolist(), 'uv px', np.round(UV[t] * [W, H]).astype(int).tolist())
