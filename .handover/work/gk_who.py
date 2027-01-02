import sys, os, glob
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
sys.path[:0] = [R, R + '/creatures', S + '/work']
import numpy as np, bpy, hashlib  # noqa
import gnoph_keh as mod, gnoph_keh_body as m
b = m.made(); sk = mod.skeleton(); n = b.mids[0][1][0]
key = hashlib.md5(open(m.__file__, 'rb').read() + repr(mod.J).encode()).hexdigest()[:12]; w = np.load(f'{S}/work/gk_w_{key}.npy')
c = np.array([float(v) for v in sys.argv[1].split(',')]); r = float(sys.argv[2])
near = np.flatnonzero(np.linalg.norm(b.P - c, axis=1) < r)
for what, some in (('body', near[near < n]), ('middle limbs', near[near >= n])):
    if not len(some): print(what, 0); continue
    ww = w[some].mean(0); o = np.argsort(-ww)[:6]; print(what, len(some), ' '.join(f'{sk.names[j]} {ww[j]:.2f}' for j in o))
    hips = w[some, sk.index('hips')]; bad = some[hips > 0.4]
    if len(bad): print('   held by the hips', len(bad), 'about', np.round(b.P[bad].min(0), 2), np.round(b.P[bad].max(0), 2))
for s, at, share, held in b.mids:
    P = b.P[at]; print(s, 'limb box', np.round(P.min(0), 2), np.round(P.max(0), 2), 'held>.5:', int((held > .5).sum()), 'box', np.round(P[held > .5].min(0), 2), np.round(P[held > .5].max(0), 2))
