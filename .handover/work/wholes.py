"""wholes.py <id>: for a shelled.py creature: each shell, how far the shipped mesh is from its cloud, and which original its raw points lie on"""
import importlib, sys, time
sys.path[:0] = ['/home/user/Seventy_Steps/tools/creatures', '/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, s7m, wear, wear_bodies, tripo
from scipy.spatial import cKDTree
name = sys.argv[1]; S = '/tmp/claude-0/s/094454384426/scratchpad/'
t = time.time(); mod = importlib.import_module(name); sk = mod.skeleton()
w = sk.whole(); print('whole', round(time.time() - t, 1), len(w.shells), 'shells', flush=True)
meta, blob = s7m.unpack(open(S + f'bare/{name}.s7m', 'rb').read())
lod = wear.level(meta, blob, 0, np.asarray(getattr(mod, 'SHIFT', (0.0, 0.0, 0.0)), float))
mid = cKDTree(lod['pos'][lod['tris']].mean(1))
pieces = wear_bodies.TABLE[name].__closure__[0].cell_contents
trees = {}
for p in pieces:
    P = tripo.Body(p, 1.0).P; trees[p] = cKDTree(P)
print('trees', round(time.time() - t, 1), flush=True)
for s in w.shells:
    L, W, C, R = s.cloud[:4]; i = np.random.default_rng(1).permutation(len(L))[:1500]
    j = np.random.default_rng(1).permutation(len(s.P))[:1500]
    far = {p: float(np.median(k.query(np.asarray(R, float)[i])[0])) for p, k in trees.items()}
    best = min(far, key=far.get)
    print(f'{s.name:18s} kin {s.kin:14s} mesh off shipped {np.median(mid.query(s.P[j])[0]):.4f}  cloud {len(L)} off mesh {np.median(cKDTree(L).query(s.P[j])[0]):.4f}  raw on {best} {far[best]:.5f}', flush=True)
