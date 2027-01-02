"""the gnoph-keh's head as generated (grown and squared, before its horns were pressed): from several sides, with a grid of metres"""
import sys, os
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
sys.path[:0] = [R, R + '/creatures', S + '/work']
import numpy as np, bpy  # noqa
from PIL import Image, ImageDraw
import tripo, gnoph_keh_body as m, wear_sheet
from faithful import draw
b = tripo.Body('gnoph_keh', m.GROWN); p = m._turn(b.P, m.YAW) - [m.DX, 0.0, m.DZ]; p[:, 1] -= p[:, 1].min()
im = wear_sheet.original('gnoph_keh')[..., :3]
views = [(float(a), float(c)) for a, c in (v.split('@') for v in sys.argv[2].split(','))]; cx, cy, cz, half = [float(v) for v in sys.argv[3].split(',')]; h = 640; sc = h / (2 * half)
row = []
for yaw, pitch in views:
    a, e = np.radians(yaw), np.radians(pitch); ahead = np.array([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)]); right = np.array([np.cos(a), 0, -np.sin(a)]); up = np.cross(ahead, right)
    q = p - [cx, cy, cz]; X, Y, Z = q @ right * sc + h / 2, h / 2 - q @ up * sc, q @ ahead
    col, zb, wh = np.full((h, h, 3), 60, np.float32), np.full((h, h), -1e9), np.full((h, h), -1, np.int64)
    t = b.T; draw(X[t], Y[t], Z[t], b.UV, im, col, zb, wh, 0, 0, 0)
    pic = Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(pic)
    for v in np.arange(-0.6, 0.61, 0.1):
        x = h / 2 + v * sc
        if 0 < x < h: d.line([(x, 0), (x, 6)], fill=(255, 255, 0)); d.text((x + 2, 6), f'{v:.1f}', fill=(255, 255, 0))
        y = h / 2 - v * sc
        if 0 < y < h: d.line([(0, y), (6, y)], fill=(255, 255, 0)); d.text((8, y - 5), f'{v + (cy if pitch == 0 else 0):.2f}', fill=(255, 255, 0))
    d.text((h - 90, 4), f'{yaw:.0f}@{pitch:.0f}', fill=(255, 255, 0)); row.append(np.asarray(pic))
n = 3; row += [np.zeros_like(row[0])] * (-len(row) % n)
Image.fromarray(np.concatenate([np.concatenate(row[i:i + n], 1) for i in range(0, len(row), n)], 0)).save(sys.argv[1])
