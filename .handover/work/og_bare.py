import sys, os
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
sys.path[:0] = [R, R + '/creatures', S + '/work']
import numpy as np, bpy  # noqa
from scipy.spatial import cKDTree
import other_gods_flesh as flesh, other_gods_source as source
sack = flesh._sack(); print([getattr(a, 'shape', type(a)) for a in sack])
b = source.made(); print(b.P.shape, b.T.shape, b.UV.shape)
P, T = np.asarray(sack[0]), np.asarray(sack[2])
if T.shape[1] == 4: T = np.concatenate([T[:, [0, 1, 2]], T[:, [0, 2, 3]]])
C = P[T].mean(1); mid = b.P[b.T].mean(1)
d = cKDTree(np.concatenate([b.P, mid])).query(C, workers=-1)[0]
far = d > 0.03; low = far & (C[:, 1] < 1.8)
print('far', far.sum(), 'of', len(C), 'low', low.sum())
A = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1) / 2
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
sel = np.flatnonzero(far); E = np.concatenate([T[sel][:, [0, 1]], T[sel][:, [1, 2]]]); n, lab = connected_components(coo_matrix((np.ones(len(E)), (E[:, 0], E[:, 1])), (len(P),) * 2), directed=False)
l = lab[T[sel, 0]]
for k in sorted(np.unique(l), key=lambda k: -A[sel][l == k].sum())[:14]:
    c = C[sel][l == k]; print('patch %7.0f cm2' % (A[sel][l == k].sum() * 1e4), 'from', c.min(0).round(2), 'to', c.max(0).round(2), 'off up to %.3f' % d[sel][l == k].max())
np.savez(S + '/work/og_sack.npz', P=P, T=T)
