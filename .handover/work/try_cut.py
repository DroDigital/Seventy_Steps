"""Try the cutter on a one-piece body: python3 -I try_cut.py <module> <body module> [passes] [least texels]"""
import sys, time, importlib
sys.path[:0] = ['/home/user/Seventy_Steps/tools/creatures', '/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np
from scipy.ndimage import uniform_filter
import s7m, repaint
from wear_source import Source, Laid
from wear_cut import cut, Mesh

name, bodymod = sys.argv[1], sys.argv[2]
passes = int(sys.argv[3]) if len(sys.argv) > 3 else 3
mod, b = importlib.import_module(name), importlib.import_module(bodymod)
b = b.made() if hasattr(b, 'made') else b.body()
t0 = time.time()
src = Source(name, b.P, b.T, b.UV); print('source', round(time.time() - t0, 1), 's')
least = (float(sys.argv[4]) if len(sys.argv) > 4 else 2.5) / 2048 / src.per
laid = Laid([src], 0.018 * mod.HEIGHT)
H, WW = b.tex.shape[:2]
tex = uniform_filter(b.tex.astype(np.float32) / 255, (5, 5, 1))
def col(u):
    x = np.clip((u[:, 0] * WW).astype(int), 0, WW - 1); y = np.clip(((1 - u[:, 1]) * H).astype(int), 0, H - 1)
    return tex[y, x]
meta, blob = s7m.unpack(open(f'/tmp/claude-0/s/094454384426/scratchpad/bare/{name}.s7m', 'rb').read())
lod = repaint.level(meta, blob, np.asarray(getattr(mod, 'SHIFT', (0, 0, 0)), float))
mesh = Mesh(lod['pos'], lod['nrm'], lod['tris'])
for go in range(passes):
    t1 = time.time()
    tri, share, on, of = cut(laid, mesh, least)
    t2 = time.time()
    P = np.einsum('tcv,tvd->tcd', share, lod['pos'][lod['tris'][tri]])
    N = np.einsum('tcv,tvd->tcd', share, lod['nrm'][lod['tris'][tri]]); N /= np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-9)
    uv = laid.places(on, P, N)
    t3 = time.time()
    area = 0.5 * np.linalg.norm(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]), axis=1) * (src.per * 2048) ** 2  # in texels
    rng = np.random.default_rng(1)
    n = np.clip(np.ceil(area / 60).astype(int), 1, 40); t = np.repeat(np.arange(len(tri)), n)
    r = rng.random((len(t), 2)); s = np.sqrt(r[:, 0]); bary = np.stack([1 - s, s * (1 - r[:, 1]), s * r[:, 1]], 1)
    q = np.einsum('nk,nkd->nd', bary, P[t]); m = np.einsum('nk,nkd->nd', bary, N[t]); m /= np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-9)
    mine = col(np.einsum('nk,nkd->nd', bary, uv[t]))
    seen = laid.look(q, m)
    dc = np.abs(mine - col(seen.uv)).mean(1); dc[(seen.source < 0) | (on.source[t] < 0)] = 0
    w = area[t] / n[t]
    bad = np.bincount(of[t], (dc > 0.1) * w, minlength=len(mesh.F))
    size = np.bincount(of, area, minlength=len(mesh.F))
    print('pass', go, 'mesh', len(mesh.F), '->', len(tri), 'cut', round(t2 - t1, 1), 'placed', round(t3 - t2, 1), 'checked', round(time.time() - t3, 1), 's; colour off mean', round(float((dc * w).sum() / w.sum()), 4),
          'share over 0.1', round(float(w[dc > .1].sum() / w.sum()), 4), 'over 0.2', round(float(w[dc > .2].sum() / w.sum()), 4), 'to split', int(((bad > 40) & (size > 300)).sum()))
    if go < passes - 1: mesh.finer(np.flatnonzero((bad > 40) & (size > 300)))
np.savez(f'/tmp/claude-0/s/094454384426/scratchpad/work/{name}_cut.npz', P=P, N=N, uv=uv, island=on.island, tri=tri, share=share)
