"""The shells of a shipped mesh and how far each lies from the laid original: python3 -I shells_far.py <module> <body module>"""
import sys, importlib
sys.path[:0] = ['/home/user/Seventy_Steps/tools/creatures', '/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
import s7m, repaint
from wear_source import Source, Laid
from wear_cut import welded
name, bodymod = sys.argv[1], sys.argv[2]
mod, b = importlib.import_module(name), importlib.import_module(bodymod)
b = b.made() if hasattr(b, 'made') else b.body()
src = Source(name, b.P, b.T, b.UV)
meta, blob = s7m.unpack(open(f'/home/user/Seventy_Steps/public/creatures/models/{name}.s7m', 'rb').read())
lod = repaint.level(meta, blob, np.asarray(getattr(mod, 'SHIFT', (0, 0, 0)), float))
first, of = welded(lod['pos']); F = of[lod['tris']]
a, c = np.concatenate([F[:, 0], F[:, 1]]), np.concatenate([F[:, 1], F[:, 2]])
n, lab = connected_components(coo_matrix((np.ones(len(a)), (a, c)), shape=(len(first), len(first))), directed=False)
st = lab[F[:, 0]]
q = lod['pos'][lod['tris']].mean(1); m = lod['nrm'][lod['tris']].mean(1); m /= np.linalg.norm(m, axis=1, keepdims=True)
who, sh, d = src.near(q, m)
agree = (src.N[who] * m).sum(1)
parts = [p['name'] for p in meta['parts']]
print(name, n, 'shells')
for k in np.argsort(-np.bincount(st))[:24]:
    on = st == k
    ps = np.bincount(lod['part'][lod['tris'][on][:, 0]], minlength=len(parts))
    print(f"  {on.sum():5d} tris  off mm 50/90/100 {np.round(1000*np.percentile(d[on],[50,90,100]),1)}  facing away {np.mean(agree[on]<0):.2f}  parts {[parts[i] for i in np.argsort(-ps)[:4] if ps[i]]}  mid {np.round(q[on].mean(0),2)}")
print(' all: over 10 mm', round(float((d>.01).mean()),3), 'over 20 mm', round(float((d>.02).mean()),3), 'over 40 mm', round(float((d>.04).mean()),3), 'facing away', round(float((agree<0).mean()),3))
