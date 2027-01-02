import sys, time
R = '/home/user/Seventy_Steps/tools'
sys.path[:0] = [R + '/creatures', R + '/creatures/creatures']
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
import tripo
t0 = time.time()
b = tripo.Body('elder_thing', 2.38)
p, t = b.welded()
print('welded', p.shape, t.shape, round(time.time() - t0, 1))
n = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
c, of = connected_components(coo_matrix((np.ones(3 * len(t), np.int8), (np.r_[t[:, 0], t[:, 1], t[:, 2]], np.r_[t[:, 1], t[:, 2], t[:, 0]])), shape=(len(p), len(p))), directed=False)
size = np.bincount(of)
big = np.argsort(-size)[:12]
print('shells', c, [(int(size[k]), np.round(p[of == k].min(0), 2).tolist(), np.round(p[of == k].max(0), 2).tolist()) for k in big])
# the barrel's axis and its radius by height
for y in np.arange(0.24, 1.86, 0.12):
    q = p[np.abs(p[:, 1] - y) < 0.006]
    a = np.degrees(np.arctan2(q[:, 0], q[:, 2])); r = np.hypot(q[:, 0], q[:, 2])
    print(round(y, 2), [round(float(np.quantile(r[np.abs((a - k + 180) % 360 - 180) < 4], 0.1)), 3) if (np.abs((a - k + 180) % 360 - 180) < 4).any() else None for k in range(-180, 180, 30)])
np.savez('elder_weld.npz', p=p, t=t, of=of)
