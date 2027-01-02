"""python3 -I black_laid.py <asset> ...: how much of a dressed creature's skin wears pure black out of its laid picture (where the dressing found nothing), and the largest such places."""
import sys, os
S = '/tmp/claude-0/s/094454384426/scratchpad'; os.environ['NUMBA_CACHE_DIR'] = S + '/work/numba'
sys.path[:0] = [S + '/work', '/home/user/Seventy_Steps/tools/creatures', '/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, s7m, wear, wear_sheet
from scipy.ndimage import uniform_filter, minimum_filter
g = np.array([[a, b, 1 - a - b] for a in np.linspace(.04, .92, 8) for b in np.linspace(.04, .92, 8) if a + b < .97])
for a in sys.argv[1:]:
    data = open(f'{S}/worn/{a}.s7m', 'rb').read()
    meta, blob = s7m.unpack(data)
    sh = meta.get('sheet')
    if not sh: continue
    laid = [p for p in sh['pieces'] if p['texture'].startswith(a + '_laid')]
    if not laid: print(a, 'no laid'); continue
    lod = wear.level(meta, blob, 0, 0.0)
    P, T, uv = np.asarray(lod['pos']), np.asarray(lod['tris']), np.asarray(lod['uv'])
    W, H = sh['size']
    q = np.einsum('gk,tkx->tgx', g, np.stack([uv[T][..., 0] * W, (1 - uv[T][..., 1]) * H], -1))
    e = P[T]; A = 0.5 * np.linalg.norm(np.cross(e[:, 1] - e[:, 0], e[:, 2] - e[:, 0]), axis=1); tot = A.sum()
    out = []
    for p in laid[:1]:
        img = np.asarray(__import__('PIL.Image', fromlist=['x']).open(f'{wear_sheet.TEXTURES}/{p["texture"]}.jpg').convert('RGB'))
        x, y = q[..., 0] - p['at'][0], q[..., 1] - p['at'][1]
        inn = ((x >= 0) & (y >= 0) & (x < p['size'][0]) & (y < p['size'][1])).all(1)
        for r in sh.get('patches', []):
            (px, py), (pw, ph) = r['at'], r['size']
            inn &= ~((q[..., 0] >= px) & (q[..., 0] < px + pw) & (q[..., 1] >= py) & (q[..., 1] < py + ph)).any(1)
        k = img.shape[1] / p['size'][0]
        flat = minimum_filter((img.max(-1) <= 2).astype(np.uint8), 3)  # (black, and all about it)
        t = np.flatnonzero(inn)
        yy, xx = np.clip((y[t] * k).astype(int), 0, img.shape[0] - 1), np.clip((x[t] * k).astype(int), 0, img.shape[1] - 1)
        share = flat[yy, xx].mean(1)
        dark = A[t] * share
        o = np.argsort(-dark)[:4]
        out.append(f'{a}: laid {A[t].sum() / tot * 100:.1f} % of it, pure black {dark.sum() / tot * 100:.3f} % ({dark.sum() * 1e4:.0f} cm2 of a body {meta["height"]:.2f} high) in {(share > .1).sum()} triangles; '
                   + ' '.join(f'{P[T[t[i]]].mean(0).round(2).tolist()} {np.sqrt(dark[i]) * 100:.1f}cm' for i in o if dark[i] > 0))
    print('\n'.join(out), flush=True)
