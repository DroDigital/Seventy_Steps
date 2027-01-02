"""wear_look.py <asset> <out.png> <yaws> <x0,x1,y0,y1 metres> <h> [index of the source]: a creature's originals as its _wear.py lays them (all, or one)."""
import sys, os, importlib
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
sys.path[:0] = [R, R + '/creatures', S + '/work']
import numpy as np, bpy  # noqa
from PIL import Image
import wear_source; wear_source.MOST = 10 ** 9
import wear_sheet, wear_bodies
from faithful import draw
name, out, views, box, h = sys.argv[1], sys.argv[2], [float(v) for v in sys.argv[3].split(',')], [float(v) for v in sys.argv[4].split(',')], int(sys.argv[5])
mod = importlib.import_module(name); body = wear_bodies.of(name, mod, mod.skeleton())
some = body.laid.sources if len(sys.argv) < 7 else [body.laid.sources[int(k)] for k in sys.argv[6].split(',')]
row = []
for yaw in views:
    c, s = np.cos(np.radians(yaw)), np.sin(np.radians(yaw)); right, ahead = np.array([c, 0, -s]), np.array([s, 0, c]); sc = h / (box[3] - box[2]); w = int((box[1] - box[0]) * sc)
    put = lambda t: ((t @ right - box[0]) * sc, h - (t[..., 1] - box[2]) * sc, t @ ahead)
    col, zb, wh = np.full((h, w, 3), 60, np.float32), np.full((h, w), -1e9), np.full((h, w), -1, np.int64)
    for q in some:
        if not hasattr(q, 'tri'): continue
        draw(*put(q.tri.astype(float)), q.UV.astype(float), wear_sheet.original(q.sheet)[..., :3], col, zb, wh, 0, 0, 0)
    row.append(col)
Image.fromarray(np.clip(np.concatenate(row, 1), 0, 255).astype(np.uint8)).save(out); print(out, row[0].shape)
