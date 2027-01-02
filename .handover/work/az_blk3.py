import sys, os
S = '/tmp/claude-0/s/094454384426/scratchpad'; os.environ['NUMBA_CACHE_DIR'] = S + '/work/numba'; os.environ['TEX'] = S + '/work/az_out/textures'
sys.path[:0] = [S + '/work', '/home/user/Seventy_Steps/tools/creatures', '/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, see
P, T, UV, img, _, H = see.thing(S + '/work/az_out/azathoth.s7m')
h, w = img.shape[:2]
g = np.array([[1/3, 1/3, 1/3], [.6, .2, .2], [.2, .6, .2], [.2, .2, .6]])
q = np.einsum('gk,tkx->tgx', g, np.stack([UV[..., 0] * w, (1 - UV[..., 1]) * h], -1))
v = img[np.clip(q[..., 1].astype(int), 0, h - 1), np.clip(q[..., 0].astype(int), 0, w - 1), :3].max(-1)
at = np.einsum('gk,tkx->tgx', g, P[T])
e = P[T]; n = np.cross(e[:, 1] - e[:, 0], e[:, 2] - e[:, 0]); A = np.linalg.norm(n, axis=1) / 2; n /= np.maximum(2 * A, 1e-12)[:, None]
black = v < 3
import azathoth as mod, azathoth_wear, azathoth_throats as t, wear_bodies
b = wear_bodies.of('azathoth', mod, None)
print('black share of the skin', (A * black.mean(1)).sum() / A.sum())
big = np.argsort(-A * black.mean(1))[:4000]
pos, nn = at[big].reshape(-1, 3), np.repeat(n[big], 4, 0)
bl = black[big].reshape(-1)
k = b.laid.look(pos, nn)
names = [x[0] for x in __import__('azathoth_whole').laid()]
sw = t.swallowed(pos)
for j in np.unique(k.source):
    m = (k.source == j) & bl
    if m.sum() > 60: print(names[j] if j >= 0 else 'none', 'black dots', m.sum(), 'swallowed>.5', (sw[m] > .5).mean().round(2), 'area', round(float((np.repeat(A[big], 4) / 4)[m].sum()), 1), 'm2; far', np.median(k.far[m]).round(3))
print('told', getattr(b.laid, 'told', None))
