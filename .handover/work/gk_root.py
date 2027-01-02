"""the middle limbs' roots: how far their cut edge lies from the first joint, how it moves, and the longest edges there against the generated ones"""
import sys, os
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
sys.path[:0] = [R, R + '/creatures', S + '/work']
import numpy as np, bpy  # noqa
import gnoph_keh_body as m
b = m.made()
P, T = b.P, b.T
for side, at, w, held in b.mids:
    n = len(P)
    inv = np.full(n, -1); inv[at] = np.arange(len(at))
    t = T[(inv[T] >= 0).all(1)]
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])
    L = np.linalg.norm(P[e[:, 0]] - P[e[:, 1]], axis=1)
    b0 = np.asarray(m.MID[0]) * [m.SIDES[side], 1, 1]
    print(side, 'points', len(at), 'tris', len(t), 'edge length median %.4f 99.9%% %.4f most %.4f' % (np.median(L), np.percentile(L, 99.9), L.max()), 'edges > 3 cm', int((L > 0.03).sum()))
    long = e[L > 0.03]
    if len(long):
        mid = P[long].mean(1); print('   where', np.round(mid.min(0), 2), np.round(mid.max(0), 2), 'median', np.round(np.median(mid, 0), 2), 'held', np.round(np.percentile(held[inv[long]], [0, 50, 100]), 2))
