import sys, os, itertools
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
sys.path[:0] = [R, R + '/creatures', S + '/work']
import numpy as np, bpy  # noqa
import gnoph_keh as mod, keykit, re, types
src = open(R + '/creatures/gnoph_keh_blows.py').read()
sk = mod.skeleton()
def turn(q0, q1): return np.degrees(2 * np.arccos(np.clip(abs((q0 * q1).sum(-1)), 0, 1)))
def tried(hand, elbow, at, e1, e2):
    s = src.replace("handR=(-0.66, 1.78, 0.16), elbowR=(-0.80, 0.0, -0.45)", f"handR={hand}, elbowR={elbow}").replace("c.key(vf - 5, ease='in', **dict(wind", f"c.key(vf - {at}, ease='{e1}', **dict(wind").replace("c.key(vf, ease='snap', **release)", f"c.key(vf, ease='{e2}', **release)")
    m = types.ModuleType('b'); m.__dict__['__file__'] = 'x'; exec(compile(s, 'b', 'exec'), m.__dict__)
    rot, pos, _ = keykit.solve_clip(mod, sk, m.gnoph_ice(sk, mod))
    out = []
    for n in ('upperArmR', 'foreArmR', 'handR'):
        a = turn(rot[30:62][:-1, sk.index(n)], rot[30:62][1:, sk.index(n)]); out.append((int(a.max()), 30 + int(a.argmax())))
    return out
for hand in ((-0.84, 1.62, 0.24), (-0.90, 1.50, 0.35), (-0.78, 1.55, 0.45), (-0.62, 1.62, 0.55)):
    for elbow in ((-0.80, -0.20, -0.50), (-0.80, 0.1, -0.40)):
        for at, e1, e2 in ((5, 'smooth', 'smooth'), (5, 'in', 'linear'), (4, 'in', 'out')):
            print(hand, elbow, at, e1, e2, tried(hand, elbow, at, e1, e2))
