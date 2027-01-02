"""shellsof.py <id> [level]: each connected shell of the shipped mesh, and how far from it each original lies"""
import importlib, sys
sys.path[:0] = ['/home/user/Seventy_Steps/tools/creatures', '/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, s7m, wear, wear_bodies
from wear_cut import welded
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
name = sys.argv[1]; k = int(sys.argv[2]) if len(sys.argv) > 2 else 0
S = '/tmp/claude-0/s/094454384426/scratchpad/'
mod = importlib.import_module(name); sk = mod.skeleton()
meta, blob = s7m.unpack(open(S + f'bare/{name}.s7m', 'rb').read())
shift = np.asarray(getattr(mod, 'SHIFT', (0.0, 0.0, 0.0)), float)
body = wear_bodies.of(name, mod, sk); laid = body.laid
lod = wear.level(meta, blob, k, shift)
first, of = welded(lod['pos']); f = of[lod['tris']]
count, shell = connected_components(coo_matrix((np.ones(len(f) * 2, np.int8), (np.concatenate([f[:, 0], f[:, 1]]), np.concatenate([f[:, 1], f[:, 2]]))), shape=(len(first),) * 2), directed=False)
shell = shell[f[:, 0]]
mid = lod['pos'][lod['tris']].mean(1); way = lod['nrm'][lod['tris']].mean(1); way /= np.linalg.norm(way, axis=1, keepdims=True)
rough = laid.roughly(mid)
print('reach', round(laid.reach, 4), 'sources', [(i, s.sheet, round(getattr(s, 'apart', 0), 4), round(getattr(s, 'grown', 1), 3), s.turn) for i, s in enumerate(laid.sources)])
for c in np.argsort(-np.bincount(shell))[:40]:
    on = np.flatnonzero(shell == c); far = np.median(rough[on], 0); two = np.argsort(far)[:3]
    some = on[:200]
    print(len(on), 'at', mid[on].mean(0).round(2), 'size', np.ptp(mid[on], axis=0).round(2), [(int(j), laid.sources[j].sheet, round(float(far[j]), 4), round(float(np.median(laid.sources[j].asked(mid[some], way[some])[0])), 4)) for j in two])
