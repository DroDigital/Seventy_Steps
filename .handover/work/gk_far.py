import sys, os, time
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
sys.path[:0] = [R, R + '/creatures', S + '/work']
import numpy as np, bpy  # noqa
import tube_dress as t, gnoph_keh_body as m
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
b = m.raw(); t0 = time.time(); P, T = t._weld(b.P, b.T); print(len(P), 'points', round(time.time() - t0, 1), 's')
e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]]]); lab = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(P), len(P))), directed=False)[1]
c = np.sort(np.bincount(lab))[::-1]; print('pieces', len(c), 'largest', c[:8])
tree = cKDTree(P)
def at(q): return int(tree.query(q)[1])
out = {}
for s in 'LR':
    for limb, chain in (('arm', m.ARM[s]), ('leg', m.LEG[s])):
        t0 = time.time(); d = t._far(P, T, at(chain[-1])); out[limb + s] = d
        print(limb, s, round(time.time() - t0, 1), 's; at its joints', [round(float(np.median(d[tree.query_ball_point(np.array(q), 0.09)][lambda v: v >= 0] if False else [x for x in d[tree.query_ball_point(np.array(q), 0.12)] if x >= 0] or [-1])), 2) for q in chain])
marks = {'shoulder top': (.40, 1.62, -.03), 'armpit': (.34, 1.22, -.08), 'flank': (.30, 1.10, -.15), 'breast side': (.30, 1.30, .15), 'neck side': (.25, 1.50, .2), 'back': (.25, 1.40, -.35), 'hump': (0, 1.80, -.15), 'hip side': (.30, .85, -.25), 'groin': (.05, .80, -.15), 'rump': (.10, .90, -.42), 'belly': (0, 1.0, -.05), 'elbow': (.60, 1.10, -.33)}
for k, q in marks.items():
    row = []
    for s, sx in (('L', 1), ('R', -1)):
        i = at((q[0] * sx, q[1], q[2]))
        row.append(f"{s}: arm {out['arm' + s][i]:.2f} leg {out['leg' + s][i]:.2f} (at {np.round(P[i], 2)})")
    print(k, '|', ' | '.join(row))
np.savez(S + '/work/gk_far.npz', P=P, **out)
