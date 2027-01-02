"""python3 -I ringshare.py: how much of Wilbur's trunk the shader's test (skin.ts, BREATH) takes for a purple ring, on the worn body and on the old page."""
import sys, os
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
sys.path[:0] = [S + '/work', R, R + '/creatures']
import numpy as np
from view import model, pages_of
for path in (S + '/bare/wilbur_whateley.s7m', S + '/worn/wilbur_whateley.s7m'):
    meta, blob, l = model(path, 0)
    img = pages_of(meta, blob, 'base').astype(float)
    names = meta['parts'] if isinstance(meta['parts'][0], str) else [p['name'] for p in meta['parts']]
    for part in ('trunk', 'feelers'):
        k = names.index(part)
        T = l['tris'][(l['part'][l['tris']] == k).all(1)]
        P, UV = l['pos'][T], l['uv'][T]
        a = np.linalg.norm(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]), axis=1)
        r = np.random.default_rng(1)
        who = r.choice(len(T), 60000, p=a / a.sum()); w = r.dirichlet(np.ones(3), 60000)
        uv = np.einsum('nk,nkd->nd', w, UV[who])
        H, W = img.shape[:2]
        c = img[np.clip(((1 - uv[:, 1]) * H).astype(int), 0, H - 1), np.clip((uv[:, 0] * W).astype(int), 0, W - 1), :3] / 255
        d = np.minimum(c[:, 0], c[:, 2]) - c[:, 1]
        t = np.clip((d - 0.015) / 0.045, 0, 1); s = t * t * (3 - 2 * t)
        print(os.path.basename(os.path.dirname(path)), part, f'purple by the shader {s.mean():.3f}, wholly {np.mean(s > 0.9):.3f}; mean colour {np.round(c.mean(0) * 255).astype(int).tolist()}; between {np.round(c[s < 0.1].mean(0) * 255).astype(int).tolist()}; rings {np.round(c[s > 0.9].mean(0) * 255).astype(int).tolist() if (s > 0.9).any() else None}')
