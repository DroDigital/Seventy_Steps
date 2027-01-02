"""python3 -I whose.py <creature> <skin or -> <x,y,z> [<x,y,z> ...] [--n nx,ny,nz]: which place of which original a place of the creature (metres) is told by: where on the original
(as its module reads it), its texel on the original's 2048 picture, its colour there as it came and mended, how far off"""
import sys, os, importlib
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
sys.path[:0] = [R, R + '/creatures', S + '/work']
import numpy as np, bpy  # noqa
import wear_bodies, wear_sheet
from PIL import Image
args = sys.argv[1:]; faced = None
if '--n' in args:
    i = args.index('--n'); faced = np.array([float(v) for v in args[i + 1].split(',')]); del args[i:i + 2]
name = args[0]; q = np.array([[float(v) for v in a.split(',')] for a in args[2:]])
mod = importlib.import_module(name); body = wear_bodies.of(name, mod, mod.skeleton())
import see
P, T, UV, img, marks, height = see.thing(name)
C, N = P[T].mean(1), np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
n = np.stack([faced if faced is not None else N[np.argmin(np.linalg.norm(C - p, axis=1))] for p in q])
L = body.laid; look = L.look(q, n)
for k in range(len(q)):
    s = L.sources[look.source[k]]; sheet = s.sheet; uv = look.uv[k]
    a, b = np.asarray(Image.open(wear_sheet.downloaded(sheet)).convert('RGB')), wear_sheet.original(sheet)
    H, W = a.shape[:2]; y, x = min(int((1 - uv[1]) * H), H - 1), min(int(uv[0] * W), W - 1)
    raw = None
    src = getattr(s, 'source', s)
    d = np.abs(src.UV.reshape(-1, 6) - np.tile(uv, 3)).max(1); t = np.argmin(np.linalg.norm(src.UV.mean(1) - uv, axis=1)); raw = src.tri[t].mean(0)
    print(q[k], 'faced', n[k].round(2), sheet, 'island', look.island[k], 'texel', (x, y), 'came', a[max(y-2,0):y+3, max(x-2,0):x+3].mean((0, 1)).round(), 'mended', b[max(y-2,0):y+3, max(x-2,0):x+3].mean((0, 1)).round(), 'on the original at', raw.round(4), 'off %.4f m' % look.far[k])
