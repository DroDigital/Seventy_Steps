import sys, os
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
sys.path[:0] = [R, R + '/creatures', S + '/work']
import numpy as np, bpy  # noqa
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
import tripo, gnoph_keh_body as m
b = tripo.Body('gnoph_keh', m.GROWN); p = m._turn(b.P, m.YAW) - [m.DX, 0.0, m.DZ]; p[:, 1] -= p[:, 1].min()
print(len(p), len(b.T))
# weld for connectivity
key = np.round(p / 1e-5).astype(np.int64); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1); wt = inv[b.T]
for s, sx in (('L', 1.0), ('R', -1.0)):
    ax = p[first][:, 0] * sx
    ok = (ax > 0.40) & (p[first][:, 1] < 1.34)
    t = wt[ok[wt].all(1)]
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]]])
    lab = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(first), len(first))), directed=False)[1]
    big = np.bincount(lab[t[:, 0]]).argmax(); mine = np.flatnonzero((lab == big))
    q = p[first][mine]
    print(s, len(q), q.min(0).round(3), q.max(0).round(3))
    for y in np.arange(1.30, 0.22, -0.06):
        k = np.abs(q[:, 1] - y) < 0.02
        if k.sum() > 20:
            c = (q[k].min(0) + q[k].max(0)) / 2; r = (q[k].max(0) - q[k].min(0)) / 2
            print(f'  y {y:.2f} n {k.sum():6d} mean {q[k].mean(0).round(3)} mid {c.round(3)} half {r.round(3)}')
