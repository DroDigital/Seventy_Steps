"""python3 -I slid.py [--pic out.png --view deg --box=x0,x1,y0,y1] <asset> ...: how far what a dressed body's triangles show lies from what its originals have at that very place, whatever the colour: a smear, a
stretched or squashed bit of a coat, a stray island. Points all over the nearest level (one to 2.5 mm of it); at each: the metres on the body between the place shown and the place due (same island), or 'other' (another island);
and how far each triangle's picture is drawn out (the texture's two scales on it against the original's own). Shares of the body's skin."""
import sys, os, importlib, importlib.util, time
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
sys.path[:0] = [S + '/work', R, R + '/creatures']
import numpy as np
import bpy  # noqa
import s7m, wear_bodies, wear_file, wear_sheet
from wear_fit import _unit


def body_of(name):
    mod = importlib.import_module(name)
    says = importlib.import_module(f'{name}_wear') if importlib.util.find_spec(f'{name}_wear') else None
    if getattr(says, 'MATCHED', False): mod.MATCHED = True
    sk = mod.skeleton()
    return mod, wear_bodies.of(name, mod, sk)


def measured(name, src=None):
    import wear
    meta, blob = s7m.unpack(open(f'{src or S + "/worn"}/{name}.s7m', 'rb').read())
    mod, body = body_of(name)
    shift = np.asarray(getattr(mod, 'SHIFT', (0, 0, 0)), float)
    lod = wear.level(meta, blob, 0, shift)
    sw, sh = meta['sheet']['size']
    P, N, T, UV = lod['pos'], lod['nrm'], lod['tris'].astype(int), lod['uv'].astype(float)
    tri, nrm, uv = P[T], N[T], UV[T]
    mid = uv.mean(1) * [sw, sh]
    # uv v up or down? the file keeps v up (see.thing) -> pixel row = (1-v)*sh
    row = sh - mid[:, 1]
    piece = np.full(len(T), -1)
    pcs = [p for p in meta['sheet']['pieces'] if 'skins' not in p]
    for k, p in enumerate(pcs):
        piece[(mid[:, 0] >= p['at'][0]) & (mid[:, 0] < p['at'][0] + p['size'][0]) & (row >= p['at'][1]) & (row < p['at'][1] + p['size'][1])] = k
    for p in meta['sheet']['patches']:
        piece[(mid[:, 0] >= p['at'][0]) & (mid[:, 0] < p['at'][0] + p['size'][0]) & (row >= p['at'][1]) & (row < p['at'][1] + p['size'][1])] = -1
    names = [s.sheet for s in body.laid.sources]
    import re
    base = lambda t: re.sub(r'_\d+$', '', t)
    return meta, mod, body, tri, nrm, uv, piece, pcs, names, base


def slid(name, src=None):
    meta, mod, body, tri, nrm, uv, piece, pcs, names, base = measured(name, src)
    sw, sh = meta['sheet']['size']
    area = 0.5 * np.linalg.norm(np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]), axis=1)
    n = np.maximum(1, np.ceil(area / 0.0025 ** 2 / 4)).astype(int); n = np.minimum(n, 64)
    t = np.repeat(np.arange(len(tri)), n)
    r = np.random.default_rng(3).random((len(t), 2)); s = np.sqrt(r[:, 0])
    share = np.stack([1 - s, s * (1 - r[:, 1]), s * r[:, 1]], 1)
    q = np.einsum('nk,nkd->nd', share, tri[t]); m = _unit(np.einsum('nk,nkd->nd', share, nrm[t]))
    there = body.laid.look(q, m)
    w = (area / n)[t]
    out = np.full(len(t), np.nan); other = np.zeros(len(t), bool)
    at = np.einsum('nk,nkd->nd', share, uv[t]) * [sw, sh]; at[:, 1] = sh - at[:, 1]
    for k, p in enumerate(pcs):
        b = base(p['texture'])
        src_ids = [j for j, nm in enumerate(names) if nm == b]
        on = piece[t] == k
        o = (at[on] - p['at']) / p['size']; o[:, 1] = 1 - o[:, 1]  # its own unwrap, v up
        good = np.isin(there.source[on], src_ids)
        d = np.linalg.norm(o - there.uv[on], axis=1) / there.per[on]
        d[~good] = np.nan
        out[on] = d
        i = np.flatnonzero(on); other[i[~good]] = True
    # stretch
    e1, e2 = tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]
    x = e1 / np.maximum(np.linalg.norm(e1, axis=1, keepdims=True), 1e-12); nn = _unit(np.cross(e1, e2)); y = np.cross(nn, x)
    J = np.stack([np.stack([(e1 * x).sum(1), (e2 * x).sum(1)], 1), np.stack([(e1 * y).sum(1), (e2 * y).sum(1)], 1)], 1)
    scale = np.ones(len(tri))
    lo, hi = np.full(len(tri), np.nan), np.full(len(tri), np.nan)
    for k, p in enumerate(pcs):
        on = np.flatnonzero((piece == k) & (area > 1e-9))
        b = base(p['texture']); ids = [j for j, nm in enumerate(names) if nm == b]
        if not ids: continue
        per = body.laid.sources[ids[0]].per
        u = uv[on] * [sw, sh] / p['size']
        U = np.stack([u[:, 1] - u[:, 0], u[:, 2] - u[:, 0]], 2)
        M = U @ np.linalg.inv(J[on])
        sv = np.linalg.svd(M, compute_uv=False)
        hi[on], lo[on] = sv[:, 0] / per, sv[:, 1] / per
    return dict(meta=meta, tri=tri, area=area, t=t, w=w, out=out, other=other, piece=piece, lo=lo, hi=hi, q=q, there=there, body=body)


if __name__ == '__main__':
    a = sys.argv[1:]
    src = None
    if '--from' in a: k = a.index('--from'); src = a[k + 1]; del a[k:k + 2]
    for name in a:
        t0 = time.time()
        r = slid(name, src)
        w, out, other = r['w'], r['out'], r['other']
        on = r['piece'][r['t']] >= 0
        W = w[on].sum()
        sh = lambda lim: 100 * w[on & (np.nan_to_num(out, nan=0) > lim)].sum() / W
        lo, hi, ar = r['lo'], r['hi'], r['area']
        g = np.isfinite(lo); A = ar[g].sum()
        smear = 100 * ar[g & (lo < 0.4)].sum() / A
        big = 100 * ar[g & (hi > 2.5)].sum() / A
        print(f'{name}: of the skin worn: slid by > 4 mm {sh(.004):.2f}%, > 7 mm {sh(.007):.2f}%, > 15 mm {sh(.015):.2f}%, > 40 mm {sh(.04):.2f}%; on another piece {100*w[on&other].sum()/W:.2f}%; drawn out (one way < 0.4 of its due) {smear:.2f}%, squeezed (> 2.5) {big:.2f}%  ({time.time()-t0:.0f} s)', flush=True)
