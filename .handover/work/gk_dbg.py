import sys, os
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
sys.path[:0] = [R, R + '/creatures', S + '/work']
import numpy as np, bpy  # noqa
import gnoph_keh as mod, gnoph_keh_body as m
b = m.made(); sk = mod.skeleton(); n = b.mids[0][1][0]; tris = b.T[(b.T < n).all(1)]; grew = m.raw().P
some = np.flatnonzero(np.linalg.norm(b.P[:n] - [0.33, 0.54, 0.03], axis=1) < 0.04)
limbs = m._limbs(grew, tris)
print('limbs', {k: round(float(v[some].mean()), 2) for k, v in limbs.items() if v[some].mean() > 0.01})
names = sk.names; own = np.zeros((n, len(names)))
soft = m._softened
def seen(w, p, t, **k):
    print('before', {names[j]: round(float(w[some, j].mean()), 2) for j in np.argsort(-w[some].mean(0))[:5]})
    v = soft(w, p, t, **k); print('after', {names[j]: round(float(v[some, j].mean()), 2) for j in np.argsort(-v[some].mean(0))[:5]}); return v
m._softened = seen
w = m.weights(names, sk, mod.J); print('all', {names[j]: round(float(w[some, j].mean()), 2) for j in np.argsort(-w[some].mean(0))[:5]})
d = sk.dense(); print('dense', {names[j]: round(float(d[some, j].mean()), 2) for j in np.argsort(-d[some].mean(0))[:5]})
