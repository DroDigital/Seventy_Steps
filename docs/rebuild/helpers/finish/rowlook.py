"""rowlook.py <whole_plain.glb>: the connected pieces of a row along z: middle, extent, area, height."""
import sys
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
sys.path.insert(0, '$S/wt/finish/tools/props')
from glb import Glb
pos, tris, n = [], [], 0
for m in Glb(sys.argv[1]).meshes():
    pos.append(m['pos']); tris.append(m['tris'] + n); n += len(m['pos'])
pos, tris = np.concatenate(pos), np.concatenate(tris)
_, back = np.unique(np.round(pos, 5), axis=0, return_inverse=True)
back = back.reshape(-1)
t = back[tris]
k = back.max() + 1
a = np.concatenate([t[:, 0], t[:, 1]]); b = np.concatenate([t[:, 1], t[:, 2]])
piece = connected_components(coo_matrix((np.ones(len(a), bool), (a, b)), (k, k)), directed=False)[1][back]
area = np.linalg.norm(np.cross(pos[tris[:, 1]] - pos[tris[:, 0]], pos[tris[:, 2]] - pos[tris[:, 0]]), axis=1) / 2
much = np.bincount(piece[tris[:, 0]], area)
for i in np.argsort(-much)[:40]:
    p = pos[piece == i]
    lo, hi = p.min(0), p.max(0)
    print(i, 'area %.4f' % much[i], 'x %.3f..%.3f y %.3f..%.3f z %.3f..%.3f' % (lo[0], hi[0], lo[1], hi[1], lo[2], hi[2]))
# where the row is empty
h, e = np.histogram(pos[tris].mean(1)[:, 2], 240, weights=area)
empty = h < 1e-7
run = []
for i, v in enumerate(empty):
    if v: run.append(i)
    elif run:
        print('gap z %.3f..%.3f' % (e[run[0]], e[run[-1] + 1])); run = []
