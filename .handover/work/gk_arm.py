"""the gnoph-keh's arms as generated (grown and squared): from several sides, each alone (|x| past a line), with the joints of its skeleton"""
import sys, os
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
sys.path[:0] = [R, R + '/creatures', S + '/work']
import numpy as np, bpy  # noqa
from PIL import Image, ImageDraw
import tripo, gnoph_keh_body as m, wear_sheet, gnoph_keh as g
from faithful import draw
b = tripo.Body('gnoph_keh', m.GROWN); p = m._turn(b.P, m.YAW) - [m.DX, 0.0, m.DZ]; p[:, 1] -= p[:, 1].min()
im = wear_sheet.original('gnoph_keh')[..., :3]
side = 1.0 if sys.argv[2] == 'L' else -1.0
ax = p[:, 0] * side
keep = (ax > float(sys.argv[3])) & (p[:, 1] < 1.62)
t = b.T[keep[b.T].all(1)]; uv = b.UV[keep[b.T].all(1)]
h = 760; row = []; half = 0.85; cx, cy, cz = side * 0.6, 0.85, 0.02; sc = h / (2 * half)
for yaw in [float(v) for v in sys.argv[4].split(',')]:
    a = np.radians(yaw); ahead = np.array([np.sin(a), 0, np.cos(a)]); right = np.array([np.cos(a), 0, -np.sin(a)]); up = np.array([0, 1.0, 0])
    q = p - [cx, cy, cz]; X, Y, Z = q @ right * sc + h / 2, h / 2 - q @ up * sc, q @ ahead
    col, zb, wh = np.full((h, h, 3), 60, np.float32), np.full((h, h), -1e9), np.full((h, h), -1, np.int64)
    draw(X[t], Y[t], Z[t], uv, im, col, zb, wh, 0, 0, 0)
    pic = Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(pic)
    for name, ch in (('arm', g.J['arm']), ('mid', g.J['mid']), ('thumb', g.J['thumb'])):
        c = np.array(ch, float) * [side, 1, 1] - [cx, cy, cz]; xy = [(float(v @ right * sc + h / 2), float(h / 2 - v @ up * sc)) for v in c]
        d.line(xy, fill={'arm': (255, 80, 80), 'mid': (80, 255, 80), 'thumb': (80, 160, 255)}[name], width=2)
        for v in xy: d.ellipse([v[0] - 3, v[1] - 3, v[0] + 3, v[1] + 3], outline=(255, 255, 0))
    for v in np.arange(0, 1.7, 0.1):
        y = h / 2 - (v - cy) * sc
        if 0 < y < h: d.line([(0, y), (6, y)], fill=(255, 255, 0)); d.text((8, y - 5), f'{v:.1f}', fill=(255, 255, 0))
    d.text((h - 60, 4), f'{yaw:.0f}', fill=(255, 255, 0)); row.append(np.asarray(pic))
Image.fromarray(np.concatenate(row, 1)).save(sys.argv[1])
