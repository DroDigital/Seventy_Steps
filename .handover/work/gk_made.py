"""the gnoph-keh as its body module makes it, drawn in the generator's picture: python3 -I gk_made.py out.png yaw@pitch,... cx,cy,cz,half [h] [bones]"""
import sys, os, time
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
sys.path[:0] = [R, R + '/creatures', S + '/work']
import numpy as np, bpy  # noqa
from PIL import Image, ImageDraw
import gnoph_keh_body as m, wear_sheet
from faithful import draw
t0 = time.time(); b = m.made(); p = b.P; print('made', round(time.time() - t0, 1), 's', len(p), 'points', len(b.T), 'triangles', 'height', p[:, 1].max().round(3))
im = wear_sheet.original('gnoph_keh')[..., :3]
views = [(float(a), float(c)) for a, c in (v.split('@') for v in sys.argv[2].split(','))]; cx, cy, cz, half = [float(v) for v in sys.argv[3].split(',')]
h = int(sys.argv[4]) if len(sys.argv) > 4 else 700; sc = h / (2 * half); row = []
for yaw, pitch in views:
    a, e = np.radians(yaw), np.radians(pitch); ahead = np.array([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)]); right = np.array([np.cos(a), 0, -np.sin(a)]); up = np.cross(ahead, right)
    q = p - [cx, cy, cz]; X, Y, Z = q @ right * sc + h / 2, h / 2 - q @ up * sc, q @ ahead
    col, zb, wh = np.full((h, h, 3), 60, np.float32), np.full((h, h), -1e9), np.full((h, h), -1, np.int64)
    draw(X[b.T], Y[b.T], Z[b.T], b.UV, im, col, zb, wh, 0, 0, 0)
    pic = Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(pic)
    if len(sys.argv) > 5:
        import gnoph_keh as g
        sk = g.skeleton()
        for i, n in enumerate(sk.names):
            kids = sk.children(i); tail = sk.tail.get(n, sk.head[kids[0]] if kids else sk.head[i])
            A, B = sk.head[i] - [cx, cy, cz], np.asarray(tail) - [cx, cy, cz]
            xy = [(float(v @ right * sc + h / 2), float(h / 2 - v @ up * sc)) for v in (A, B)]
            d.line(xy, fill=(255, 80, 80), width=2); d.ellipse([xy[0][0] - 3, xy[0][1] - 3, xy[0][0] + 3, xy[0][1] + 3], outline=(255, 255, 0))
    d.text((h - 90, 4), f'{yaw:.0f}@{pitch:.0f}', fill=(255, 255, 0)); row.append(np.asarray(pic))
n = min(len(row), 4); row += [np.zeros_like(row[0])] * (-len(row) % n)
Image.fromarray(np.concatenate([np.concatenate(row[i:i + n], 1) for i in range(0, len(row), n)], 0)).save(sys.argv[1])
