"""The Ancient One's robe as generated, and the closed surface its mesh was cut from, one beside the other from the same sides (shaded; and with the original's colours by nearest place)."""
import sys, os
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
sys.path[:0] = [R, R + '/creatures', S + '/work']
import numpy as np, bpy  # noqa
from PIL import Image
from scipy.spatial import cKDTree
import ancient_ones_rig as rig, mesh_ops, tripo, wear_laid
from faithful import draw
views = [float(v) for v in sys.argv[2].split(',')]; h = 560
box = [float(v) for v in sys.argv[3].split(',')]
P, T = rig.PIECES.whole('robe'); N = mesh_ops.normals(P, T)
src, on = wear_laid._cut(rig.PIECES, 'robe')
b = tripo.Body('ancient_ones_a2', 1.0); raw = rig.turned(b.P)
import wear_sheet
im = wear_sheet.original('ancient_ones_a2')[..., :3]
who, share, far = src.near(P, N)
uv, _ = src.at(who, share, P)
print('closed surface: far from what is left of the original: median %.4f, 90%% %.4f, 99%% %.4f' % tuple(np.percentile(far, [50, 90, 99])))
rows = []
for yaw in views:
    c, s = np.cos(np.radians(yaw)), np.sin(np.radians(yaw)); right, ahead = np.array([c, 0, -s]), np.array([s, 0, c]); sc = h / (box[3] - box[2]); w = int((box[1] - box[0]) * sc)
    put = lambda t: ((t @ right - box[0]) * sc, h - (t[..., 1] - box[2]) * sc, t @ ahead)
    out = []
    for tri, u in ((raw[b.T], b.UV), (P[T], uv[T])):
        col, zb, wh = np.full((h, w, 3), 60, np.float32), np.full((h, w), -1e9), np.full((h, w), -1, np.int64)
        draw(*put(tri), u, im, col, zb, wh, 0, 0, 0); out.append(col)
    # shaded closed surface
    g = np.cross(P[T][:, 1] - P[T][:, 0], P[T][:, 2] - P[T][:, 0]); g /= np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-12)
    shade = np.where(wh >= 0, 60 + 170 * np.clip(g[np.maximum(wh, 0)] @ (0.6 * right + 0.5 * np.array([0, 1.0, 0]) + 0.6 * ahead), 0, 1), 60)
    out.append(np.repeat(shade[..., None], 3, 2)); fr = np.where(wh >= 0, np.clip(far[T].mean(1)[np.maximum(wh, 0)] / 0.03, 0, 1) * 255, 60); out.append(np.stack([fr, 60 + 0 * fr, 60 + 0 * fr], -1))
    rows.append(np.concatenate(out, 1))
Image.fromarray(np.clip(np.concatenate(rows, 0), 0, 255).astype(np.uint8)).save(sys.argv[1])
