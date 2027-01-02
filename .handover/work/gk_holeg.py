import sys, os
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
sys.path[:0] = [R, R + '/creatures', S + '/work']
import numpy as np, bpy  # noqa
import gnoph_keh_body as m, tube_dress
b = m.raw(); q, t = tube_dress._weld(b.P, b.T)
c = np.array([0.546, 1.256, -0.179]); a = np.radians(50 + 7.5); out = np.array([np.sin(a), 0, np.cos(a)])
print(len(q), 'welded'); near = np.linalg.norm(q - c, axis=1) < 0.09
on = near[t].any(1); T = t[on]
nr = np.cross(q[T[:, 1]] - q[T[:, 0]], q[T[:, 2]] - q[T[:, 0]]); mid = q[T].mean(1)
r = np.linalg.norm((mid - c) - np.outer((mid - c) @ out, out), axis=1); d = (mid - c) @ out
for lo, hi in ((0, .005), (.005, .01), (.01, .015), (.015, .02), (.02, .025), (.025, .03), (.03, .04), (.04, .05), (.05, .06)):
    s = (r >= lo) & (r < hi)
    if s.any(): print('r %.3f-%.3f: %4d tris, depth %s' % (lo, hi, s.sum(), np.round(np.percentile(d[s], [0, 10, 50, 90, 100]), 3)), 'facing', np.round((nr[s] @ out / np.linalg.norm(nr[s], axis=1)).mean(), 2))
