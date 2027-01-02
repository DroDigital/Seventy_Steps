import sys, os
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
sys.path[:0] = [R, R + '/creatures', S + '/work']
import numpy as np, bpy  # noqa
import gnoph_keh_body as m, tube_dress
from scipy.spatial import cKDTree
b = m.made(); n = b.mids[0][1][0]; tris = b.T[(b.T < n).all(1)]; p = m.raw().P
q, t = tube_dress._weld(p, tris); back = cKDTree(q).query(p)[1]
for s in 'LR':
    leg = np.insert(np.asarray(m.LEG[s], float), 2, m.HOCK[s], axis=0)
    far = tube_dress._far(q, t, int(np.linalg.norm(q - leg[-1], axis=1).argmin()))[back]
    of = m._smooth(m.LEG_ENDS[1], m.LEG_ENDS[0], far); d = np.min([m._segment(p, a, c) for a, c in zip(leg[:-1], leg[1:])], axis=0)
    side = m.SIDES[s]
    low = (p[:, 1] < 0.85) & (of < 0.9) & (d < 0.26) & (p[:, 0] * side > 0)
    cell = np.floor(p[low] / 0.08).astype(int); u, inv, c = np.unique(cell, axis=0, return_inverse=True, return_counts=True); inv = inv.reshape(-1)
    print(s, 'low points not wholly leg', int(low.sum()))
    for k in np.argsort(-c)[:14]:
        g = np.flatnonzero(low)[inv == k]; print('  %6d at (%.2f %.2f %.2f) over the skin %.2f, of %.2f, off the chain %.2f' % ((c[k],) + tuple(p[g].mean(0)) + (far[g].mean(), of[g].mean(), d[g].mean())))
