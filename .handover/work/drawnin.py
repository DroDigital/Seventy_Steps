"""python3 -I drawnin.py [asset ...]: small triangles that show a fifth or a half of the picture they should (wear_fit.py `_specks`), where the picture about them is not plain: how many, how much of the creature's outside, and how many lie in its head's third"""
import sys, os, glob
S = '/tmp/claude-0/s/094454384426/scratchpad'; sys.path[:0] = [S + '/work', '/home/user/Seventy_Steps/tools/creatures']
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
import numpy as np, see, s7m
from scipy.ndimage import uniform_filter
names = sys.argv[1:] or sorted(os.path.basename(f)[:-4] for f in glob.glob(S + '/worn/*.s7m'))
for name in names:
    try: P, T, UV, img, *rest = see.thing(name)
    except Exception as e: print(name, 'no', str(e)[:60]); continue
    meta, _ = s7m.unpack(open(f'{S}/worn/{name}.s7m', 'rb').read())
    if 'sheet' not in meta: continue
    W, H = meta['sheet']['size']; h, w = img.shape[:2]; k = w / W
    tri = P[T]; A = np.linalg.norm(np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]), axis=1) / 2
    q = UV * [W, H]; a = np.abs((q[:, 1, 0] - q[:, 0, 0]) * (q[:, 2, 1] - q[:, 0, 1]) - (q[:, 2, 0] - q[:, 0, 0]) * (q[:, 1, 1] - q[:, 0, 1])) / 2
    d = np.sqrt(a / np.maximum(A, 1e-12)); mid = UV.mean(1)
    x, y = mid[:, 0] * W, (1 - mid[:, 1]) * H
    L = img[..., :3] @ np.array([.299, .587, .114]); 
    bad = np.zeros(len(T), bool)
    for p in meta['sheet']['pieces']:
        on = np.flatnonzero((x >= p['at'][0]) & (x < p['at'][0] + p['size'][0]) & (y >= p['at'][1]) & (y < p['at'][1] + p['size'][1]))
        if len(on) < 10: continue
        o = on[np.argsort(d[on])]; c = np.cumsum(A[o]); med = d[o[np.searchsorted(c, c[-1] / 2)]]
        small = on[(d[on] < 0.35 * med) & (A[on] < 4 * 0.0072 ** 2) & (A[on] > 0.3 * 0.0072 ** 2)]
        if not len(small): continue
        r = 7; box = uniform_filter(L, r * 2 + 1); sq = uniform_filter(L * L, r * 2 + 1); sd = np.sqrt(np.maximum(sq - box * box, 0))
        s = sd[np.clip((y[small] * k).astype(int), 0, h - 1), np.clip((x[small] * k).astype(int), 0, w - 1)]
        bad[small[s > 14]] = True
    top = P[:, 1].max(); head = tri.mean(1)[:, 1] > 0.8 * top
    print('%-28s %5d of %6d  %.2f %% of it, %4d in the top fifth, %5.0f cm2' % (name, bad.sum(), len(T), 100 * A[bad].sum() / A.sum(), (bad & head).sum(), A[bad].sum() * 1e4), flush=True)
