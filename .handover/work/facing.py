"""how the normals of what is found stand to the mesh's own: python3 -I facing.py <asset> [x,y,z r]"""
import sys, os
S = '/tmp/claude-0/s/094454384426/scratchpad'
sys.argv, keep = [sys.argv[0]], sys.argv[1:]
sys.path[:0] = [S + '/work']
from fit_try import *
from wear_fit import _unit
from scipy.spatial import cKDTree
name = keep[0]
meta, blob = s7m.unpack(open(f'{S}/bare/{name}.s7m', 'rb').read())
mod = importlib.import_module(name); sk = mod.skeleton(); body = wear_bodies.of(name, mod, sk)
shift = np.asarray(getattr(mod, 'SHIFT', (0, 0, 0)), float); lod = wear.level(meta, blob, 0, shift)
P, N, T = lod['pos'], lod['nrm'], lod['tris'].astype(int)
tri = P[T]; g = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); area = .5 * np.linalg.norm(g, axis=1); g = _unit(g)
n = np.clip(np.ceil(area / .004 ** 2 / 4).astype(int), 1, 64); t = np.repeat(np.arange(len(T)), n)
r = np.random.default_rng(3).random((len(t), 2)); s = np.sqrt(r[:, 0]); share = np.stack([1 - s, s * (1 - r[:, 1]), s * r[:, 1]], 1)
q = np.einsum('nk,nkd->nd', share, tri[t]); m = _unit(np.einsum('nk,nkd->nd', share, N[T][t])); w = (area / n)[t]
if len(keep) > 1:
    c = np.array([float(v) for v in keep[1].split(',')]); near = np.linalg.norm(q - shift - 0 * c - c, axis=1) < float(keep[2])
    print('points near', near.sum())
src = body.laid.sources[0]
for k, s_ in enumerate(body.laid.sources):
    if not hasattr(s_, 'near') or not hasattr(s_, 'N'): continue
    who, sh, far = s_.near(q, m)
    d = (s_.N[who] * m).sum(1); dg = (s_.N[who] * g[t]).sum(1); mg = (m * g[t]).sum(1)
    W = w.sum()
    print(name, s_.sheet, 'mesh normal vs its smooth one <0:', f'{100*w[mg<0].sum()/W:.2f}% <.5: {100*w[mg<.5].sum()/W:.2f}%', 'found vs smooth <0:', f'{100*w[d<0].sum()/W:.2f}%', 'found vs geometric <0:', f'{100*w[dg<0].sum()/W:.2f}% <.3: {100*w[dg<.3].sum()/W:.2f}%', 'far mm', np.percentile(far * 1000, [50, 90, 99]).round(1))
    bad = (dg < 0)
    # is there one that faces the right way close by?
    i = np.flatnonzero(bad)[:20000]
    ft = cKDTree(np.concatenate([s_.mid, s_.N * .2], 1)) if False else None
    from scipy.spatial import cKDTree
    ft = cKDTree(np.concatenate([s_.mid, s_.N * .2], 1))
    dd, j = ft.query(np.concatenate([q[i], g[t][i] * .2], 1), k=1)
    dist = np.linalg.norm(s_.mid[j] - q[i], axis=1); dot = (s_.N[j] * g[t][i]).sum(1)
    ok = dot > .3
    print('   of the wrong ones', len(i), 'one that faces right lies within (mm):', np.percentile(dist[ok] * 1000, [10, 50, 90]).round(1) if ok.any() else None, 'share with one', round(ok.mean(), 2), '; wrong ones lie off by', np.percentile(far[i] * 1000, [50, 90]).round(1))
    if len(keep) > 1:
        for x in np.flatnonzero(near)[:12]: print('   ', q[x].round(3), 'geo', g[t[x]].round(2), 'smooth', m[x].round(2), 'found', s_.N[who[x]].round(2), 'far mm', round(far[x] * 1000, 1), 'island', s_.island[who[x]])
