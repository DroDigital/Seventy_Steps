import sys, os
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
sys.path[:0] = [R, R + '/creatures', S + '/work']
import numpy as np, bpy  # noqa
from PIL import Image, ImageDraw
import tripo, gnoph_keh_body as m, wear_sheet, gnoph_keh as g
from faithful import draw
b = tripo.Body('gnoph_keh', m.GROWN); p = m._turn(b.P, m.YAW) - [m.DX, 0.0, m.DZ]; p[:, 1] -= p[:, 1].min()
for s, sx in (('L', 1.0), ('R', -1.0)):
    ax = p[:, 0] * sx
    k0 = (ax > 0.03) & (ax < 0.47) & (p[:, 1] < 0.95)
    q = p[k0]
    for y in np.arange(0.92, 0.0, -0.08):
        k = np.abs(q[:, 1] - y) < 0.02
        if k.sum() > 20:
            c = (q[k].min(0) + q[k].max(0)) / 2; r = (q[k].max(0) - q[k].min(0)) / 2
            print(f'{s} y {y:.2f} n {k.sum():6d} mean {q[k].mean(0).round(3)} mid {c.round(3)} half {r.round(3)}')
im = wear_sheet.original('gnoph_keh')[..., :3]
rows = []
for side, yaws in ((1.0, (0, 90, 180)), (-1.0, (0, 270, 180))):
    ax = p[:, 0] * side
    keep = (ax > 0.0) & (p[:, 1] < 1.2) & ((ax < 0.47) | (p[:, 1] < 0.25))
    t = b.T[keep[b.T].all(1)]; uv = b.UV[keep[b.T].all(1)]
    h = 700; half = 0.62; cx, cy, cz = side * 0.25, 0.55, -0.02; sc = h / (2 * half); row = []
    for yaw in yaws:
        a = np.radians(yaw); ahead = np.array([np.sin(a), 0, np.cos(a)]); right = np.array([np.cos(a), 0, -np.sin(a)]); up = np.array([0, 1.0, 0])
        q = p - [cx, cy, cz]; X, Y, Z = q @ right * sc + h / 2, h / 2 - q @ up * sc, q @ ahead
        col, zb, wh = np.full((h, h, 3), 60, np.float32), np.full((h, h), -1e9), np.full((h, h), -1, np.int64)
        draw(X[t], Y[t], Z[t], uv, im, col, zb, wh, 0, 0, 0)
        pic = Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(pic)
        for name, ch in (('leg', g.J['leg']), ('heel', g.J['heel'])):
            c = np.array(ch, float) * [side, 1, 1] - [cx, cy, cz]; xy = [(float(v @ right * sc + h / 2), float(h / 2 - v @ up * sc)) for v in c]
            d.line(xy, fill=(255, 80, 80), width=2)
            for v in xy: d.ellipse([v[0] - 3, v[1] - 3, v[0] + 3, v[1] + 3], outline=(255, 255, 0))
        for v in np.arange(0, 1.2, 0.1):
            y = h / 2 - (v - cy) * sc
            if 0 < y < h: d.line([(0, y), (6, y)], fill=(255, 255, 0)); d.text((8, y - 5), f'{v:.1f}', fill=(255, 255, 0))
        for v in np.arange(-0.6, 0.7, 0.1):
            x = h / 2 + v * sc; w = (right @ [1, 0, 0]) * v + cx if abs(right[0]) > .5 else (right @ [0, 0, 1]) * v + cz
            if 0 < x < h: d.line([(x, h), (x, h - 6)], fill=(255, 255, 0)); d.text((x - 8, h - 18), f'{w:.2f}', fill=(255, 255, 0))
        d.text((h - 60, 4), f'{yaw:.0f}', fill=(255, 255, 0)); row.append(np.asarray(pic))
    rows.append(np.concatenate(row, 1))
Image.fromarray(np.concatenate(rows, 0)).save(sys.argv[1])
