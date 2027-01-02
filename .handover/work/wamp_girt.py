"""the wamp's trunk as generated, unrolled along its girth: across z (front at the right), up the angle; what is kept of it, and the pared surface's bare places"""
import sys, os
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
sys.path[:0] = [R, R + '/creatures', S + '/work']
import numpy as np, bpy  # noqa
from PIL import Image, ImageDraw
from scipy.spatial import cKDTree
import wamp_body as m, wamp_wear as w, wear_sheet
from faithful import draw
b = m.made(); mid = b.P[b.T].mean(1); keep = m._outside(m.raw(mid)) < w.LEFT[0]; keep[keep] = cKDTree(m.pared()[0]).query(mid[keep], workers=-1)[0] < w.LEFT[1]
im = wear_sheet.original('wamp')[..., :3]
sc = 1500; W = int(0.78 * sc); H = 760
def flat(p):
    r = m.raw(p); half, mi, high = m._girth(r[:, 2]); a = np.arctan2((r[:, 1] - mi) / high, r[:, 0] / half)
    rho = np.sqrt((r[:, 0] / half) ** 2 + ((r[:, 1] - mi) / high) ** 2)
    return (r[:, 2] + 0.36) * sc, a, rho
z, a, rho = flat(b.P)
rows = []
for side in (0, 1):
    ang = a if side == 0 else np.where(a > 0, np.pi - a, -np.pi - a)  # up from the side
    x, y = z, H - (np.degrees(ang) + 90) / 200 * H
    for which in (np.ones(len(b.T), bool), keep):
        t = b.T[which]; col, zb, wh = np.full((H, W, 3), 60, np.float32), np.full((H, W), -1e9), np.full((H, W), -1, np.int64)
        X, Y, Z = x[t], y[t], rho[t]; ok = (np.ptp(Y, axis=1) < 60)
        draw(X[ok], Y[ok], Z[ok], b.UV[which][ok], im, col, zb, wh, 0, 0, 0)
        pic = Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(pic)
        for q in np.arange(-0.35, 0.42, 0.05): d.line([((q + .36) * sc, 0), ((q + .36) * sc, 8)], fill=(255, 255, 0)); d.text(((q + .36) * sc + 2, 8), f'{q:.2f}', fill=(255, 255, 0))
        for q in range(-90, 110, 15): yy = H - (q + 90) / 200 * H; d.line([(0, yy), (8, yy)], fill=(255, 255, 0)); d.text((10, yy - 6), str(q), fill=(255, 255, 0))
        rows.append(np.asarray(pic))
Image.fromarray(np.concatenate([np.concatenate(rows[:2], 1), np.concatenate(rows[2:], 1)], 0)).save(sys.argv[1])
