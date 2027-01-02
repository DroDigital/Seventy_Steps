import sys, os
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
sys.path[:0] = [R, R + '/creatures', S + '/work']
import numpy as np, bpy  # noqa
import great_ones_body as body, great_ones_cloth as cloth, mesh_ops
g = body.gowned(); P = g.P
print('gown', P.shape, P.min(0).round(3), P.max(0).round(3))
N = mesh_ops.normals(P, g.T)
a = np.degrees(np.arctan2(P[:, 0], P[:, 2] - 0.03)) % 360; r = np.hypot(P[:, 0], P[:, 2] - 0.03)
out = (N[:, 0] * P[:, 0] + N[:, 2] * (P[:, 2] - 0.03)) / np.maximum(r, 1e-9)
for deg in range(0, 360, 20):
    m = (np.abs((a - deg + 180) % 360 - 180) < 1.5) & (P[:, 1] < 0.75)
    y = P[m, 1]; rr = r[m]; o = out[m]
    line = []
    for lo in np.arange(0.0, 0.5, 0.03):
        k = (y >= lo) & (y < lo + 0.03)
        if k.any():
            j = np.argmax(np.where(k, rr, -1)); line.append(f'{lo:.2f}:{rr[j]:.2f}/{o[j]:+.1f}')
        else: line.append(f'{lo:.2f}: --')
    print(deg, ' '.join(line))
