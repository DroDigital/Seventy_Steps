"""python3 -I unlit.py <thing> ... : the unlit light (0-255) of what is seen of each from eight sides: 10/50/90/99 per cent, and per piece of its sheet"""
import sys, os
S = '/tmp/claude-0/s/094454384426/scratchpad'; sys.path[:0] = [S + '/work', '/home/user/Seventy_Steps/tools/creatures']
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
import numpy as np, see
for name in sys.argv[1:]:
    P, T, UV, img, marks, height = see.thing(name); all_ = []
    for a in range(0, 360, 45):
        im = np.asarray(see.shot(P, T, UV, img, float(a), None, 420, None, height, False)).astype(float)
        on = im[..., 3] > 0 if im.shape[2] == 4 else np.abs(im - 58).sum(-1) > 2
        rgb = im[on][:, :3]; all_.append(rgb @ [0.299, 0.587, 0.114])
    v = np.concatenate(all_); print('%-40s %s  spread %.1f' % (name, np.percentile(v, [10, 50, 90, 99]).round(1), v.std()))
