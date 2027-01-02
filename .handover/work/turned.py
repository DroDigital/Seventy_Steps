"""python3 -I turned.py <asset> ...: the parts of a dressed creature that its own code paints, bone by bone: their colour now beside the old page's at the same places. Named are
those that have changed by much (the step that brings painted parts to the colour of what they join may have dyed a blade or a jewel)."""
import sys, os
S = '/tmp/claude-0/s/094454384426/scratchpad'; sys.path[:0] = [S + '/work', '/home/user/Seventy_Steps/tools/creatures']
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
import numpy as np, see, s7m, wear
from scipy.spatial import cKDTree
rng = np.random.default_rng(3)
lum = np.array([0.299, 0.587, 0.114]); hue = lambda c: (c + 2.5) / (c + 2.5).sum(-1, keepdims=True)
for name in sys.argv[1:]:
    data = open(f'{S}/worn/{name}.s7m', 'rb').read(); meta, blob = s7m.unpack(data); sh = meta.get('sheet')
    if not sh or not sh.get('patches'): continue
    P, T, UV, img, _, h = see.thing(name); W, H = sh['size']; k = img.shape[1] / W
    a = wear.level(meta, blob, 0, 0.0); a = a if isinstance(a, dict) else a[0]
    if len(a['tris']) != len(T): print(name, 'levels differ', len(a['tris']), len(T)); continue
    mid = np.stack([UV.mean(1)[:, 0] * W, (1 - UV.mean(1)[:, 1]) * H], 1); on = np.zeros(len(T), bool)
    for p in sh['patches']:
        if p.get('skins'): continue
        (x, y), (w, hh) = p['at'], p['size']; on |= (mid[:, 0] >= x) & (mid[:, 0] < x + w) & (mid[:, 1] >= y) & (mid[:, 1] < y + hh)
    if not on.any(): continue
    v = a['tris'][:, 0]; bone = np.take_along_axis(a['bi'][v], a['bw'][v].argmax(1)[:, None], 1)[:, 0]
    tri = P[T]; area = np.linalg.norm(np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]), axis=1); whole = area.sum()
    def pick(P, T, UV, img, some, many):
        t = P[T[some]]; n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); A = np.linalg.norm(n, axis=1); i = rng.choice(len(some), many, p=A / A.sum()); b = rng.dirichlet((1, 1, 1), many)
        uv = np.einsum('nk,nkd->nd', b, UV[some[i]]); hh, w = img.shape[:2]
        return np.einsum('nk,nkd->nd', b, t[i]), n[i] / np.maximum(A[i], 1e-12)[:, None], img[np.clip(((1 - uv[:, 1]) * hh).astype(int), 0, hh - 1), np.clip((uv[:, 0] * w).astype(int), 0, w - 1), :3].astype(float), some[i]
    old = see.thing('old:' + name); qo, no, co, _ = pick(*old[:4], np.arange(len(old[1])), 500000); near = cKDTree(np.concatenate([qo, no * 0.02 * h], 1))
    said = []
    for b in np.unique(bone[on]):
        some = np.flatnonzero(on & (bone == b)); share = area[some].sum() / whole
        if share < 0.0004: continue
        q, n, c, _ = pick(P, T, UV, img, some, 4000); d, w = near.query(np.concatenate([q, n * 0.02 * h], 1)); ok = d < 0.02 * h
        if ok.sum() < 100: continue
        was, now = np.median(co[w[ok]], 0), np.median(c[ok], 0); lw, ln = was @ lum, now @ lum; dh = np.linalg.norm(hue(now) - hue(was))
        if dh > 0.03 or abs(np.log((ln + 5) / (lw + 5))) > 0.3: said.append('  %-14s %5.2f %%  %s -> %s   light x%.2f hue %.3f' % (meta['bones'][b]['name'], 100 * share, was.round().astype(int).tolist(), now.round().astype(int).tolist(), (ln + 5) / (lw + 5), dh))
    print(name, '%.1f %% painted' % (100 * area[on].sum() / whole), 'MATCHED' if 'MATCHED = True' in (open(f'/home/user/Seventy_Steps/tools/creatures/creatures/{name}_wear.py').read() if os.path.exists(f'/home/user/Seventy_Steps/tools/creatures/creatures/{name}_wear.py') else '') else '', '' if said else 'nothing much changed', flush=True)
    for s in said: print(s, flush=True)
