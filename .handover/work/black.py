"""python3 -I black.py <asset> ...: triangles of a dressed creature that wear pure black (0-3 of 255), where the shipped page was not black; what is seen only counts."""
import sys, os
S = '/tmp/claude-0/s/094454384426/scratchpad'; os.environ['NUMBA_CACHE_DIR'] = S + '/work/numba'
sys.path[:0] = [S + '/work', '/home/user/Seventy_Steps/tools/creatures', '/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, see
from scipy.spatial import cKDTree
g = np.array([[a, b, 1 - a - b] for a in np.linspace(.05, .9, 6) for b in np.linspace(.05, .9, 6) if a + b < .96])
def tex(img, UV):
    h, w = img.shape[:2]
    q = np.einsum('gk,tkx->tgx', g, np.stack([UV[..., 0] * w, (1 - UV[..., 1]) * h], -1))
    return img[np.clip(q[..., 1].astype(int), 0, h - 1), np.clip(q[..., 0].astype(int), 0, w - 1), :3]
for a in sys.argv[1:]:
    try:
        P, T, UV, img, _, H = see.thing(a)
        O, U, V, old, _, _ = see.thing('old:' + a)
    except Exception as e:
        print(a, 'failed', repr(e)[:120], flush=True); continue
    v = tex(img, UV).max(-1); e = P[T]; A = 0.5 * np.linalg.norm(np.cross(e[:, 1] - e[:, 0], e[:, 2] - e[:, 0]), axis=1)
    dark = (v <= 4).mean(1); c = e.mean(1)
    was = tex(old, V).astype(float).max(-1).mean(1); oc = O[U].mean(1)
    s = np.flatnonzero(dark > .5)
    if not len(s): print(a, 'none', flush=True); continue
    near = was[cKDTree(oc).query(c[s], k=3)[1]].mean(1)
    bad = s[near > 24]
    bad = bad[np.argsort(-A[bad] * dark[bad])]
    print(a, f'H {H:.2f} pure black {A[s].sum() / A.sum() * 100:.2f} % of it; where the old was not {A[bad].sum() / A.sum() * 100:.3f} %, {len(bad)} triangles', flush=True)
    for t in bad[:5]: print('   ', c[t].round(2), f'{np.sqrt(A[t]) * 100:.1f} cm, old {was[cKDTree(oc).query(c[t])[1]]:.0f}', flush=True)
