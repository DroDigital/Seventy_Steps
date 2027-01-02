import sys, os
S = '/tmp/claude-0/s/094454384426/scratchpad'; os.environ['NUMBA_CACHE_DIR'] = S + '/work/numba'
sys.path[:0] = [S + '/work', '/home/user/Seventy_Steps/tools/creatures', '/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np
import azathoth as mod, azathoth_wear, azathoth_throats as t
import wear_bodies
b = wear_bodies.of('azathoth', mod, None)
print(type(b), type(b.laid))
q = np.array([[-1.678, 12.419, -12.982], [-2.415, 9.778, -13.266], [0.349, 13.77, -12.967], [-3.337, 8.856, -10.373]])
n = q - np.array([1.3, 9.5, -8.0]); n /= np.linalg.norm(n, axis=1)[:, None]
for of in (None, 4, 5, 6, 7):
    k = b.laid.look(q, n, None if of is None else np.full(4, of))
    print(of, 'source', k.source, 'far', np.round(k.far, 3))
import wear_sheet
from wear_anew import Seen
s = Seen('azathoth_dome')
k = b.laid.look(q, n, np.full(4, 4))
print('uv', k.uv.round(3).tolist(), 'colour', s(k.uv, np.ones(4)).round(0).tolist())
pic = wear_sheet.original('azathoth_dome'); print(pic.shape, (pic.max(-1) < 3).mean())
print('laid.ours' , b.laid.ours(q))
# all over the dome: how much of it is ours
c = b.laid.sources[4]
r = np.random.default_rng(1).choice(len(c.L), 4000)
print('of the dome swallowed', b.laid.ours(c.L[r]).mean(), t.behind(c.L[r]).max())
g = c.L[r][b.laid.ours(c.L[r])]
print(g.min(0) if len(g) else None, g.max(0) if len(g) else None)
import hashlib, inspect
print(wear_sheet.original)
