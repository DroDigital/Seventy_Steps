"""python3 -I black_why.py <asset> ...: of the pure black in a creature's laid picture, how much lies where the dressing found none of its originals, and how much is an original's own black."""
import sys, os, importlib
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
sys.path[:0] = [R, R + '/creatures', S + '/work']
import numpy as np, bpy  # noqa
import s7m, wear, wear_sheet, wear_bodies
from PIL import Image
g = np.array([[a, b, 1 - a - b] for a in np.linspace(.04, .92, 8) for b in np.linspace(.04, .92, 8) if a + b < .97])
for a in sys.argv[1:]:
    try:
        meta, blob = s7m.unpack(open(f'{S}/worn/{a}.s7m', 'rb').read())
        sh = meta['sheet']; p = [p for p in sh['pieces'] if p['texture'].startswith(a + '_laid')][0]
        lod = wear.level(meta, blob, 0, 0.0)
        P, T, uv = np.asarray(lod['pos'], float), np.asarray(lod['tris']), np.asarray(lod['uv'])
        W, H = sh['size']
        q = np.einsum('gk,tkx->tgx', g, np.stack([uv[T][..., 0] * W, (1 - uv[T][..., 1]) * H], -1))
        img = np.asarray(Image.open(f'{wear_sheet.TEXTURES}/{p["texture"]}.jpg').convert('RGB'))
        x, y = q[..., 0] - p['at'][0], q[..., 1] - p['at'][1]
        inn = np.flatnonzero(((x >= 0) & (y >= 0) & (x < p['size'][0]) & (y < p['size'][1])).all(1))
        e = P[T]; n = np.cross(e[:, 1] - e[:, 0], e[:, 2] - e[:, 0]); A = np.linalg.norm(n, axis=1) / 2; n /= np.maximum(2 * A, 1e-12)[:, None]
        k = img.shape[1] / p['size'][0]
        b = img[np.clip((y[inn] * k).astype(int), 0, img.shape[0] - 1), np.clip((x[inn] * k).astype(int), 0, img.shape[1] - 1)].max(-1) <= 3
        t, s = np.nonzero(b)
        if not len(t): print(a, 'none black', flush=True); continue
        pos = np.einsum('mk,mkd->md', g[s], e[inn[t]])
        way = n[inn[t]]; large = (A[inn[t]] / len(g))
        mod = importlib.import_module(a); body = wear_bodies.of(a, mod, mod.skeleton())
        L = body.laid; on = L.look(pos, way)
        none = on.source < 0
        col = np.zeros(len(pos)) + 999
        for j in np.unique(on.source[~none]):
            m = on.source == j; u = on.uv[m]; pic = wear_sheet.original(L.sources[j].sheet)
            col[m] = pic[np.clip(((1 - u[:, 1]) * pic.shape[0]).astype(int), 0, pic.shape[0] - 1), np.clip((u[:, 0] * pic.shape[1]).astype(int), 0, pic.shape[1] - 1)].max(-1)
        ours = np.asarray(L.ours(pos), bool) if getattr(L, 'ours', None) is not None else np.zeros(len(pos), bool)
        f = lambda m: f'{large[m].sum() * 1e4:.0f}'
        print(f'{a} ({meta["height"]:.2f} m): black {f(slice(None))} cm2; nothing found {f(none)} (set aside {f(none & ours)}, too far {f(none & ~ours)}); the original black too {f(~none & (col <= 12))}; the original lighter there {f(~none & (col > 12))}', flush=True)
        for label, m in (('nothing', none), ('lighter', ~none & (col > 12))):
            if m.any():
                i = np.flatnonzero(m); o = i[np.argsort(-large[i])][:: max(len(i) // 4, 1)][:4]
                print('     ', label, *[f'{pos[j].round(2).tolist()} far {on.far[j]:.3f}' for j in o], flush=True)
    except Exception as err:
        print(a, 'failed', repr(err)[:160], flush=True)
