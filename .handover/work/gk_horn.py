import sys, os
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
sys.path[:0] = [R, R + '/creatures', S + '/work']
import numpy as np, bpy  # noqa
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
import tripo, gnoph_keh_body as m
b = tripo.Body('gnoph_keh', m.GROWN); p = m._turn(b.P, m.YAW) - [m.DX, 0.0, m.DZ]; p[:, 1] -= p[:, 1].min()
key = np.round(p / 1e-5).astype(np.int64); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1); wt = inv[b.T]; q = p[first]
head = (q[:, 1] > 1.5) & (q[:, 2] > 0.1) & (np.abs(q[:, 0]) < 0.35)
t = wt[head[wt].all(1)]; e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])
g = coo_matrix((np.linalg.norm(q[e[:, 0]] - q[e[:, 1]], axis=1), (e[:, 0], e[:, 1])), shape=(len(q), len(q))).tocsr()
col = b.colour(q[head])  # places on the body
C = np.zeros((len(q), 3)); C[head] = col
front = np.flatnonzero(head & (q[:, 2] > 0.35))
tip = front[np.argmin(q[front, 0] - q[front, 1] * 0.6 + 10 * (q[front, 1] < 1.75))]
print('tip', q[tip].round(3), C[tip].round(2))
d = dijkstra(g, directed=False, indices=tip); d = np.where(np.isfinite(d), d, 9.0)
for lo in np.arange(0, 0.6, 0.03):
    k = (d >= lo) & (d < lo + 0.03)
    if k.any(): print(f'{lo:.2f} n {k.sum():6d} mid {q[k].mean(0).round(3)} half {((q[k].max(0) - q[k].min(0)) / 2).round(3)} colour {C[k].mean(0).round(2)} ivory {(C[k][:, 0] - C[k][:, 2]).mean():.3f}')
ear = np.flatnonzero(head & (q[:, 0] > 0.17) & (q[:, 1] > 1.62) & (q[:, 2] > 0.25))
if len(ear):
    et = ear[np.argmax(q[ear, 1])]; print('ear tip', q[et].round(3), C[et].round(2))
    d = dijkstra(g, directed=False, indices=et); d = np.where(np.isfinite(d), d, 9.0)
    for lo in np.arange(0, 0.3, 0.02):
        k = (d >= lo) & (d < lo + 0.02)
        if k.any(): print(f'{lo:.2f} n {k.sum():6d} mid {q[k].mean(0).round(3)} half {((q[k].max(0) - q[k].min(0)) / 2).round(3)} colour {C[k].mean(0).round(2)} ivory {(C[k][:, 0] - C[k][:, 2]).mean():.3f}')
