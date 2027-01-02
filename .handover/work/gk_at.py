import sys, os
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
sys.path[:0] = [R, R + '/creatures', S + '/work']
import numpy as np, bpy  # noqa
import gnoph_keh_body as m, tube_dress
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
b = m.made(); n = b.mids[0][1][0]; tris = b.T[(b.T < n).all(1)]; p = m.raw().P
q, t = tube_dress._weld(p, tris); back = cKDTree(q).query(p)[1]
e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]]]); label = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(q), len(q))), directed=False)[1]
print('shells', np.sort(np.bincount(label))[::-1][:8])
leg = np.insert(np.asarray(m.LEG['L'], float), 2, m.HOCK['L'], axis=0)
far = tube_dress._far(q, t, int(np.linalg.norm(q - leg[-1], axis=1).argmin()))[back]
c = np.array([float(v) for v in sys.argv[1].split(',')]); near = np.flatnonzero(np.linalg.norm(p - c, axis=1) < float(sys.argv[2]))
print(len(near), 'points; over the skin', np.round(np.percentile(far[near], [0, 10, 50, 90, 100]), 2), 'labels', np.unique(label[back[near]], return_counts=True))
print('of', np.round(np.percentile(m._smooth(m.LEG_ENDS[1], m.LEG_ENDS[0], far[near]), [0, 10, 50, 90, 100]), 2))
