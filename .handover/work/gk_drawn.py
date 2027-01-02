"""where the posed body's skin is drawn out most: gk_drawn.py <clip>:<f>,<f>[/...] : clusters of edges drawn to more than `K` times, their rest places and bones"""
import sys, os
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
sys.path[:0] = [R, R + '/creatures', S + '/work']
import numpy as np, bpy, hashlib  # noqa
import gnoph_keh as mod, gnoph_keh_body as m, keykit
b = m.made(); sk = mod.skeleton()
key = hashlib.md5(open(m.__file__, 'rb').read() + repr(mod.J).encode()).hexdigest()[:12]; kept = f'{S}/work/gk_w_{key}.npy'
if os.path.exists(kept): w = np.load(kept)
else: w = sk.dense().astype(np.float32); np.save(kept, w)
order = np.argsort(-w, 1)[:, :4]; top = np.take_along_axis(w, order, 1); top[top < 0.02] = 0; top /= top.sum(1, keepdims=True)
T = b.T; e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); e = np.unique(np.sort(e, 1), axis=0)
rest = np.linalg.norm(b.P[e[:, 0]] - b.P[e[:, 1]], axis=1); keep = rest > 0.0008; e, rest = e[keep], rest[keep]
allclips = {c.name: c for c in mod.clips(sk)}; K = float(os.environ.get('K', 5)); CELL = float(os.environ.get('CELL', 0.10))
for one in (sys.argv[1].split('/') if len(sys.argv) > 1 and sys.argv[1] != 'all' else [f'{n}:' for n in allclips]):
    name, _, fs = one.partition(':'); rot, pos, notes = keykit.solve_clip(mod, sk, allclips[name])
    frames = [int(x) for x in fs.split(',')] if fs else range(0, len(rot), 6)
    worst = np.zeros(len(e), np.float32); at = np.zeros(len(e), int)
    for f in frames:
        p = sk.skin(b.P, order, top, sk.skin_matrices({n: rot[f, j] for j, n in enumerate(sk.names)}, {n: pos[f, j] for j, n in enumerate(sk.names)}, None))
        k = np.linalg.norm(p[e[:, 0]] - p[e[:, 1]], axis=1) / rest; more = k > worst; worst[more] = k[more]; at[more] = f
    bad = np.flatnonzero(worst > K); print(f'{name}: {len(bad)} edges over {K}x')
    if not len(bad): continue
    mid = b.P[e[bad]].mean(1); cell = np.floor(mid / CELL).astype(int); u, inv, n = np.unique(cell, axis=0, return_inverse=True, return_counts=True); inv = inv.reshape(-1)
    for c in np.argsort(-n)[:7]:
        if n[c] < 15: break
        g = bad[inv == c]; ww = w[e[g].ravel()].mean(0); o = np.argsort(-ww)[:4]
        print('   %5d at (%.2f %.2f %.2f) up to %.1fx, frame %d: %s' % ((n[c],) + tuple(b.P[e[g]].mean((0, 1))) + (worst[g].max(), np.bincount(at[g]).argmax(), ' '.join(f'{sk.names[j]} {ww[j]:.2f}' for j in o))))
