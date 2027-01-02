"""python3 -I strays.py [--say N] [asset ...]: places where a dressed triangle runs over the edge of the island of the generator's picture it lies on, into another island of other colours: slivers
within a triangle, which shards.py (that looks along the cuts) does not see. In dots of the game with the body as near as it fits the picture."""
import sys, os, glob
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
sys.path[:0] = [S + '/work', R, R + '/creatures']
import numpy as np
from numba import njit
from see import thing
import wear_sheet
from view import model
MANY, OFF = 40, 0.14


@njit(cache=True)
def raster(uv, who, n, out):
    for t in range(len(uv)):
        x, y = uv[t, :, 0] * n, (1 - uv[t, :, 1]) * n
        ar = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0])
        if abs(ar) < 1e-9:
            continue
        for j in range(max(int(y.min()), 0), min(int(y.max()) + 1, n - 1) + 1):
            for i in range(max(int(x.min()), 0), min(int(x.max()) + 1, n - 1) + 1):
                px, py = i + .5, j + .5
                p = ((x[1] - px) * (y[2] - py) - (x[2] - px) * (y[1] - py)) / ar
                q = ((x[2] - px) * (y[0] - py) - (x[0] - px) * (y[2] - py)) / ar
                if p >= -1e-3 and q >= -1e-3 and 1 - p - q >= -1e-3:
                    out[j, i] = who[t]


_maps = {}


def owners(piece, n=2048):
    if piece not in _maps:
        from wear_source import islands
        d = np.load(f'{R}/build/{wear_sheet.wear_retouch.source_of(piece)}/body.npz')
        T, UV = d['T'].astype(np.int64), d['UV'].astype(float)
        if UV.ndim == 3:
            flat = UV.reshape(-1, 2)
            _, inv = np.unique(np.round(flat * 65536).astype(np.int64), axis=0, return_inverse=True)
            tris, uv = inv.reshape(-1, 3), UV
        else:
            _, inv = np.unique(np.round(UV * 65536).astype(np.int64), axis=0, return_inverse=True)
            tris = inv.reshape(-1)[T]
            uv = UV[T]
        from scipy.sparse import coo_matrix
        from scipy.sparse.csgraph import connected_components
        m = tris.max() + 1
        _, of = connected_components(coo_matrix((np.ones(2 * len(tris)), (np.r_[tris[:, 0], tris[:, 1]], np.r_[tris[:, 1], tris[:, 2]])), shape=(m, m)), directed=False)
        out = np.full((n, n), -1, np.int32)
        raster(uv, of[tris[:, 0]].astype(np.int32), n, out)
        _maps[piece] = out
    return _maps[piece]


def strays(name):
    P, T, UV, img, marks, height = thing(name)
    meta = model(f'{S}/worn/{name}.s7m', 0)[0]
    H, W = img.shape[:2]
    T = T.astype(int)
    area = 0.5 * np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1)
    r = np.random.default_rng(1).random((MANY, 2))
    s = np.sqrt(r[:, 0])
    w = np.stack([1 - s, s * (1 - r[:, 1]), s * r[:, 1]], 1)
    mid = UV.mean(1) * [W, H]
    mid[:, 1] = H - mid[:, 1]
    amiss = np.zeros(len(T))
    how = np.zeros((len(T), 6))
    for p in meta['sheet']['pieces']:
        if 'skins' in p:
            continue
        piece = p['texture']
        side = piece.rsplit('_', 1)
        if len(side) == 2 and side[1].isdigit() and not os.path.exists(f'{R}/build/{piece}/body.npz'):
            piece = side[0]
        if not os.path.exists(f'{R}/build/{wear_sheet.wear_retouch.source_of(piece)}/body.npz'):
            continue
        (x, y), (a, b) = p['at'], p['size']
        here = np.flatnonzero((mid[:, 0] >= x) & (mid[:, 0] < x + a) & (mid[:, 1] >= y) & (mid[:, 1] < y + b))
        if not len(here):
            continue
        own = owners(piece)
        n = own.shape[0]
        for lo in range(0, len(here), 4000):
            t = here[lo:lo + 4000]
            q = np.einsum('kc,tcd->tkd', w, UV[t]) * [W, H]
            q[..., 1] = H - q[..., 1]
            c = img[np.clip(q[..., 1].astype(int), 0, H - 1), np.clip(q[..., 0].astype(int), 0, W - 1)][..., :3].astype(float) / 255
            u = np.stack([(q[..., 0] - x) / a, (q[..., 1] - y) / b], -1)
            o = own[np.clip((u[..., 1] * n).astype(int), 0, n - 1), np.clip((u[..., 0] * n).astype(int), 0, n - 1)]
            # its own island: the one most of its points are on
            most = np.array([np.bincount(v[v >= 0]).argmax() if (v >= 0).any() else -2 for v in o])
            on = o == most[:, None]
            mean = (c * on[..., None]).sum(1) / np.maximum(on.sum(1), 1)[:, None]
            wrong = (o >= 0) & ~on & (np.abs(c - mean[:, None]).mean(-1) > OFF)
            amiss[t] = wrong.mean(1)
            there = (c * wrong[..., None]).sum(1) / np.maximum(wrong.sum(1), 1)[:, None]
            how[t] = np.concatenate([there, mean], 1)
    dot = 0.0036 * max(2.0, height)
    return height, area, amiss * area, np.sqrt(amiss * area) / dot, P[T].mean(1), how


if __name__ == '__main__':
    a, say = sys.argv[1:], 3
    if '--say' in a:
        k = a.index('--say')
        say = int(a[k + 1])
        del a[k:k + 2]
    rows = []
    for name in a or [os.path.basename(f)[:-4] for f in sorted(glob.glob(S + '/worn/*.s7m'))]:
        try:
            height, area, bad, px, mid, how = strays(name)
        except Exception as x:
            print(name, type(x).__name__, x)
            continue
        big = np.flatnonzero(px > 2.0)
        big = big[np.argsort(-px[big])]
        c = lambda v: ','.join(str(int(q)) for q in np.round(v * 255))
        rows.append((float((px[big] ** 2).sum()), name, len(big), 100 * bad.sum() / area.sum(), '; '.join(f'{np.round(mid[i] / height, 2).tolist()} {px[i]:.0f}px {c(how[i, :3])}|{c(how[i, 3:])}' for i in big[:say])))
    for much, name, n, share, what in sorted(rows, reverse=True):
        print(f'{name}: {n} of more than 2 px ({much:.0f} px in all; {share:.2f}% of the body): {what}')
