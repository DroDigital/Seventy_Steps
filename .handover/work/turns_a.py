"""turns_a.py <rig module> <id>: for each shell of a shells.py creature, how far the shipped mesh is from its piece at each of the four turns about the upright"""
import importlib, sys, time
sys.path[:0] = ['/home/user/Seventy_Steps/tools/creatures', '/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, s7m, wear, tripo
from scipy.spatial import cKDTree
rig, name = sys.argv[1:3]
S = '/tmp/claude-0/s/094454384426/scratchpad/'
laid = importlib.import_module(rig).LAID; mod = importlib.import_module(name)
meta, blob = s7m.unpack(open(S + f'bare/{name}.s7m', 'rb').read())
lod = wear.level(meta, blob, 0, np.asarray(getattr(mod, 'SHIFT', (0.0, 0.0, 0.0)), float))
from wear_cut import welded
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
first, of = welded(lod['pos']); f = of[lod['tris']]
count, shell = connected_components(coo_matrix((np.ones(len(f) * 2, np.int8), (np.concatenate([f[:, 0], f[:, 1]]), np.concatenate([f[:, 1], f[:, 2]]))), shape=(len(first),) * 2), directed=False)
shell = shell[f[:, 0]]; mid = lod['pos'][lod['tris']].mean(1)
big = [c for c in range(count) if (shell == c).sum() > 30]
pts = {}
for s in laid.shells:
    p = laid.pieces.of[s.kind]
    if s.kind not in pts:
        P = tripo.Body(p.source, 1.0).P
        pts[s.kind] = P[np.random.default_rng(1).permutation(len(P))[:20000]]
    P, out = pts[s.kind], []
    for k in range(4):
        q = P.copy()
        for _ in range(k): q = np.stack([-q[:, 2], q[:, 1], q[:, 0]], 1)  # (a quarter turn: +x to +z)
        try:
            L = s.place((p.faced or (lambda v: v))(q))
            t = cKDTree(L[np.isfinite(L).all(1)])
            d = min((float(np.median(t.query(mid[shell == c])[0])), c) for c in big)
        except Exception as e:
            d = (9.0, str(e)[:40])
        out.append((round(d[0], 4), d[1]))
    print(s.name, s.kind, p.source, 'turned' if p.faced else '', out, 'best turn', int(np.argmin([o[0] for o in out])), flush=True)
