"""python3 -I clouds.py <id>…: for each shell of a body laid with shelled.py, how far its cloud's places-as-generated lie from the original it is taken for."""
import functools, sys, importlib; print = functools.partial(print, flush=True); R='/home/user/Seventy_Steps/tools/creatures'; sys.path[:0]=[R, R+'/creatures']
import numpy as np, bpy
from scipy.spatial import cKDTree
import wear_bodies, wear_laid, wear
for name in sys.argv[1:]:
    mod = importlib.import_module(name)
    sk = mod.skeleton()
    whole = sk.whole()
    pieces = wear_bodies.ZKAUBA if name.startswith('zkauba') else {'dunwich_horror': ('dunwich_body', 'dunwich_face', 'dunwich_leg', 'dunwich_rope', 'dunwich_trunk2'), 'umr_at_tawil': ('umr_body_a4', 'umr_face_p1', 'umr_fold_p1', 'umr_sphere_p1'), 'zann_window_thing': tuple('zann_' + p for p in ('boards', 'bow', 'casement', 'curtain', 'frame', 'man', 'sheet', 'shutter', 'viol'))}[name]
    trees = {n: cKDTree(wear_laid.original(n).mid) for n in pieces}
    print('==', name)
    for s in whole.shells:
        Q = np.asarray(s.cloud[3], float); Q = Q[np.random.default_rng(1).permutation(len(Q))[:600]]
        far = {n: t.query(Q)[0] for n, t in trees.items()}
        best = min(far, key=lambda n: np.median(far[n])); f = far[best]
        note = '  <<<<' if np.percentile(f, 90) > 0.012 else ''
        print(f'  {s.name:14s} {best:18s} median {np.median(f):.4f} p90 {np.percentile(f,90):.4f} most {f.max():.4f}{note}')
