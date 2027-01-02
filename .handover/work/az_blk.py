import sys, os
S = '/tmp/claude-0/s/094454384426/scratchpad'; os.environ['NUMBA_CACHE_DIR'] = S + '/work/numba'
sys.path[:0] = [S + '/work', '/home/user/Seventy_Steps/tools/creatures', '/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np
import azathoth_throats as t
q = np.array([[-1.678, 12.419, -12.982], [-2.415, 9.778, -13.266], [0.349, 13.77, -12.967], [-3.337, 8.856, -10.373]])
print('behind', t.behind(q).round(2), 'swallowed', t.swallowed(q).round(2))
tree, without = t._seen()
d, i = tree.query(q, k=8)
for k in range(4): print(q[k], d[k].round(2), without[i[k]].astype(int))
import azathoth_wear, azathoth_paint
print([n for n in dir(azathoth_wear) if not n.startswith('__')])
