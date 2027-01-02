"""python3 -I why.py <asset> [--set ...]: of the skin that shows another place than is due: is it the whole triangle or a rim of it, how large are those triangles, how large the islands due there, and the ones shown"""
import sys
S = '/tmp/claude-0/s/094454384426/scratchpad'; sys.path[:0] = [S + '/work']
import fit_try as f
from fit_try import *
from wear_fit import _unit
f.a = sys.argv[1:]
while (s := f.opt('--set')):
    k, v = s.split('=', 1); mod, k = k.rsplit('.', 1); setattr(sys.modules[mod], k, eval(v))
keep = []
was = wear_fit.Worn._specks
def specks(self, pictures, own, on, *a): self.seen_ = on; return was(self, pictures, own, on, *a)
wear_fit.Worn._specks = specks
for name in f.a:
    w = f.main(name)
    meta, blob = s7m.unpack(open(f'{S}/bare/{name}.s7m', 'rb').read())
    laid = w.laid; dots = laid.dots
    on = np.flatnonzero((w.source >= 0) & ~w.apart); tri, nrm, uv, src = w.pos[on], w.nrm[on], w.uv[on], w.source[on]
    g = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); area = .5 * np.linalg.norm(g, axis=1); g = _unit(g)
    n = np.clip(np.ceil(area / .0015 ** 2 / 4).astype(int), 4, 64); t = np.repeat(np.arange(len(tri)), n)
    r = np.random.default_rng(3).random((len(t), 2)); s = np.sqrt(r[:, 0]); share = np.stack([1 - s, s * (1 - r[:, 1]), s * r[:, 1]], 1)
    q = np.einsum('nk,nkd->nd', share, tri[t]); m = _unit(np.einsum('nk,nkd->nd', share, nrm[t]) + g[t])
    there = laid.look(q, m, w.whose[on][t]); at = np.einsum('nk,nkd->nd', share, uv[t]); W = (area / n)[t]
    slid = np.where(there.source == src[t], np.linalg.norm(at - there.uv, axis=1) / there.per, 9.0); bad = slid > .007
    part = np.bincount(t, bad, len(tri)) / n
    isl = {}
    A = np.zeros(laid.first[-1])
    for k, s_ in enumerate(laid.sources):
        base = getattr(s_, 'source', s_)
        A[laid.first[k]:laid.first[k + 1]] = np.bincount(base.island, .5 * np.linalg.norm(np.cross(base.tri[:, 1] - base.tri[:, 0], base.tri[:, 2] - base.tri[:, 0]), axis=1), base.count) / getattr(s_, 'grown', 1.0) ** 2
    wide = np.sqrt(A) * 1000  # mm
    tot = W.sum()
    print('  wrong area by the share of its triangle that is wrong:', '; '.join(f'{lo}-{hi}: {100*W[bad & (part[t]>lo) & (part[t]<=hi)].sum()/tot:.2f}%' for lo, hi in ((0, .1), (.1, .3), (.3, .6), (.6, .95), (.95, 1))))
    ed = [0, 2, 4, 6, 9, 14, 22, 999]
    e = np.sqrt(area) * 1000
    print('  by size of the triangle (mm, root of area):', '; '.join(f'{lo}-{hi}: {100*W[bad & (e[t]>=lo) & (e[t]<hi)].sum()/tot:.2f}/{100*W[(e[t]>=lo) & (e[t]<hi)].sum()/tot:.1f}%' for lo, hi in zip(ed, ed[1:])))
    ed = [0, 4, 7, 12, 25, 50, 100, 9999]
    due = wide[np.maximum(there.island, 0)]
    print('  by width of the island due there (mm):', '; '.join(f'{lo}-{hi}: {100*W[bad & (due>=lo) & (due<hi)].sum()/tot:.2f}/{100*W[(due>=lo) & (due<hi)].sum()/tot:.1f}%' for lo, hi in zip(ed, ed[1:])))
    print(f'  triangle root area mm: median {np.median(e):.1f}; the shipped ones {np.median(np.sqrt(.5*np.linalg.norm(np.cross(*[w.lod["pos"][w.lod["tris"]][:, i] - w.lod["pos"][w.lod["tris"]][:, 0] for i in (1, 2)]), axis=1)))*1000:.1f}; the dressing lets go under {max(wear.FILLED/wear.FULL/laid.finest, wear.LEAST*wear.PIXEL[0])*1000:.1f} mm (fill {wear.FILLED/wear.FULL/laid.finest*1000:.1f})')
