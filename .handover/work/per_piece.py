"""python3 -I per_piece.py <asset> ...: the light (0-255) of each piece of a dressed creature's sheet beside the old page's at the same places: 10/50/90/99 per cent"""
import sys, os
S = '/tmp/claude-0/s/094454384426/scratchpad'; sys.path[:0] = [S + '/work', '/home/user/Seventy_Steps/tools/creatures']
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
import numpy as np, see, s7m
from scipy.spatial import cKDTree
rng = np.random.default_rng(3)
def points(P, T, UV, img, many):
    tri = P[T]; n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); A = np.linalg.norm(n, axis=1); k = rng.choice(len(T), many, p=A / A.sum())
    b = rng.dirichlet((1, 1, 1), many); q = np.einsum('nk,nkd->nd', b, tri[k]); uv = np.einsum('nk,nkd->nd', b, UV[k]); H, W = img.shape[:2]
    y, x = np.clip(((1 - uv[:, 1]) * H).astype(int), 0, H - 1), np.clip((uv[:, 0] * W).astype(int), 0, W - 1)
    return q, n[k] / np.maximum(A[k], 1e-12)[:, None], img[y, x, :3] @ np.array([0.299, 0.587, 0.114]), np.stack([x, y], 1)
for name in sys.argv[1:]:
    new, old = see.thing(name), see.thing('old:' + name); h = new[5]
    q, n, L, at = points(*new[:4], 300000); qo, no, Lo, _ = points(*old[:4], 600000)
    d, w = cKDTree(np.concatenate([qo, no * 0.02 * h], 1)).query(np.concatenate([q, n * 0.02 * h], 1), workers=-1); ok = d < 0.02 * h
    meta, _ = s7m.unpack(open(f'{S}/worn/{name}.s7m', 'rb').read()); W, H = meta['sheet']['size']; iw = new[3].shape[1] / W
    print(name, 'all: old', np.percentile(Lo[w[ok]], [10, 50, 90, 99]).round(), 'new', np.percentile(L[ok], [10, 50, 90, 99]).round())
    for p in meta['sheet']['pieces']:
        x, y = p['at']; a, b = p['size']; on = ok & (at[:, 0] >= x * iw) & (at[:, 0] < (x + a) * iw) & (at[:, 1] >= y * iw) & (at[:, 1] < (y + b) * iw)
        if on.sum() > 50: print('  %-34s %5.1f %%  old %s  new %s' % (p['texture'], 100 * on.mean(), np.percentile(Lo[w[on]], [10, 50, 90, 99]).round(), np.percentile(L[on], [10, 50, 90, 99]).round()))
