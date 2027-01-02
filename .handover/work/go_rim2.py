import sys, os
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
sys.path[:0] = [R, R + '/creatures', S + '/work']
import numpy as np, bpy  # noqa
import great_ones_body as body, great_ones_wear as w
from mends import great_ones as m
low, top = m.rim((body.gowned().P - body.MOVE) / body.K, m.MIDDLE)
for d in range(0, 360, 15): print(d, 'low %.3f top %.3f m' % (low[d // 3] * 4.25, top[d // 3] * 4.25), end=' | ' if d % 60 != 45 else '\n')
u = np.arange(24) / 24; print(w._to_the_rim(u, np.ones(24)).round(3))
s = w.shells.sheet('skirt'); a, b = s.grid(360, 200); raw = s.source().P[s.of(a, w._to_the_rim(a, b))].reshape(200, 360, 3); e = w._evened(raw, True)
print('put between their neighbours', (np.abs(raw - e).max(2) > 0).sum(), 'of', 200 * 360, 'in the last 40 rows', (np.abs(raw - e).max(2) > 0)[160:].sum(), 'skirt closed', s.closed)
