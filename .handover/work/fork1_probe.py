"""fork1_probe.py <id> [level]: the laid sources of a body against its shipped mesh, shell by shell: which one, how far off"""
import importlib, sys, time
sys.path[:0] = ['/home/user/Seventy_Steps/tools/creatures', '/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, s7m, wear, wear_bodies
from wear_cut import welded
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
name = sys.argv[1]; k = int(sys.argv[2]) if len(sys.argv) > 2 else 2
S = '/tmp/claude-0/s/094454384426/scratchpad/'
t = time.time(); mod = importlib.import_module(name); sk = mod.skeleton()
body = wear_bodies.of(name, mod, sk)
print('laid', round(time.time() - t, 1), 's', len(body.laid.sources), 'sources, reach', round(body.laid.reach, 3), 'height', mod.HEIGHT, flush=True)
meta, blob = s7m.unpack(open(S + f'bare/{name}.s7m', 'rb').read())
lod = wear.level(meta, blob, k, np.asarray(getattr(mod, 'SHIFT', (0.0, 0.0, 0.0)), float))
first, of = welded(lod['pos']); f = of[lod['tris']]
e = np.concatenate([f[:, :2], f[:, 1:]])
count, sh = connected_components(coo_matrix((np.ones(len(e), np.int8), (e[:, 0], e[:, 1])), shape=(len(first),) * 2), directed=False)
sh = sh[f[:, 0]]
mid, way = lod['pos'][lod['tris']].mean(1), lod['nrm'][lod['tris']].mean(1); way /= np.maximum(np.linalg.norm(way, axis=1, keepdims=True), 1e-9)
look = body.laid.look(mid, way)
for i in np.argsort(-np.bincount(sh)):
    on = np.flatnonzero(sh == i); src = np.bincount(np.maximum(look.source[on], 0), minlength=len(body.laid.sources)); src[0] -= (look.source[on] < 0).sum()
    top = np.argsort(-src)[:3]
    p = mid[on]
    print(f'shell {i:3d} {len(on):6d} tris  y {p[:,1].min():6.2f}..{p[:,1].max():6.2f} x {p[:,0].mean():6.2f} z {p[:,2].mean():6.2f}  off median {np.median(look.far[on]):.4f} 90% {np.percentile(look.far[on], 90):.4f}  none {np.mean(look.source[on] < 0)*100:5.1f}%  of', ' '.join(f'{j}:{body.laid.sources[j].sheet}x{src[j]}' for j in top if src[j] > 0), flush=True)
print(round(time.time() - t, 1), 's')
