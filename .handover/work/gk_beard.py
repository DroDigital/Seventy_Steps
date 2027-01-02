import sys, os
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
sys.path[:0] = [R, R + '/creatures', S + '/work']
import numpy as np, bpy  # noqa
import gnoph_keh_body as m
p = m.raw().P
for y in np.arange(1.00, 1.42, 0.03):
    on = (abs(p[:, 1] - y) < 0.01) & (abs(p[:, 0] - 0.08) < 0.22) & (p[:, 2] > 0)
    h = np.histogram(p[on, 2], np.arange(0.0, 0.85, 0.05))[0]
    print('y %.2f' % y, ' '.join('%5d' % v for v in h), ' x of z>.35: %.2f..%.2f' % ((p[on & (p[:, 2] > 0.35), 0].min(), p[on & (p[:, 2] > 0.35), 0].max()) if (on & (p[:, 2] > 0.35)).any() else (0, 0)))
