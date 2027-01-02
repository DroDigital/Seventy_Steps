"""python3 -I og_foot.py <out.png>: the sack as it would be laid (work/og_new.py), drawn at its left heel: the original that is left, and the hide laid there; and how far each of the skin's places is from it"""
import sys, os
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
sys.path[:0] = [R, R + '/creatures', S + '/work']
import numpy as np, bpy  # noqa
from PIL import Image
from scipy.spatial import cKDTree
import importlib.util
sp = importlib.util.spec_from_file_location('og_new', S + '/work/og_new.py'); og = importlib.util.module_from_spec(sp); sp.loader.exec_module(og)
import wear_source; wear_source.MOST = 10 ** 9
s = og._sack(); import other_gods_flesh as flesh, wear_sheet, see
P, _, T = flesh._sack(); C = P[T].mean(1); box = (C[:, 0] > 0.3) & (C[:, 0] < 1.9) & (C[:, 1] < 1.0) & (C[:, 2] < -0.2) & (C[:, 1] > 0.05)
d = cKDTree(s.mid[(s.mid[:, 0] > 0.2) & (s.mid[:, 1] < 1.2)]).query(C[box], workers=-1)[0]
print('off (m) 50/90/99/100 %%: %s; farther than 2 cm: %d of %d' % (np.percentile(d, [50, 90, 99, 100]).round(4), (d > 0.02).sum(), len(d)))
tri = s.tri.reshape(-1, 3).astype(float); n = np.arange(len(tri)).reshape(-1, 3); img = wear_sheet.original('other_gods')
img = np.dstack([img, np.zeros(img.shape[:2], np.uint8)]) if img.shape[2] == 3 else img
out = [see.shot(tri, n, s.UV.astype(float), img, a, (-0.34, 0.06, 0.0, 0.2), 420, None, 5.4, False) for a in (180.0, 150.0, 120.0)]
Image.fromarray(np.concatenate([np.asarray(o)[..., :3] for o in out], 1).astype(np.uint8)).save(sys.argv[1])
