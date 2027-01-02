import sys, os
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
sys.path[:0] = [R, R + '/creatures', S + '/work']
import numpy as np, bpy  # noqa
from PIL import Image, ImageDraw
import gnoph_keh_body as m
b = m.made(); n = b.mids[0][1][0]; p, mids = b.P[:n], b.P[n:]
h = 420; half = 0.42; sc = h / (2 * half); row = []
for y in (1.26, 1.20, 1.14, 1.08, 1.02, 0.96):
    pic = Image.new('RGB', (h, h), (30, 30, 30)); d = ImageDraw.Draw(pic)
    for q, c in ((p, (200, 200, 200)), (mids, (90, 255, 90))):
        k = np.abs(q[:, 1] - y) < 0.006
        for x, z in q[k][:, [0, 2]]: d.point((h / 2 + x * sc, h / 2 - (z + 0.0) * sc), fill=c)
    for v in np.arange(-0.4, 0.41, 0.1):
        d.text((h / 2 + v * sc - 8, h - 12), f'{v:.1f}', fill=(255, 255, 0)); d.text((2, h / 2 - v * sc - 5), f'{v:.1f}', fill=(255, 255, 0))
    for s in (1, -1):
        for a in m.MID: 
            if abs(a[1] - y) < 0.04: d.ellipse([h / 2 + a[0] * s * sc - 3, h / 2 - a[2] * sc - 3, h / 2 + a[0] * s * sc + 3, h / 2 - a[2] * sc + 3], outline=(255, 80, 80))
    d.text((h - 60, 4), f'y {y:.2f}', fill=(255, 255, 255)); row.append(np.asarray(pic))
Image.fromarray(np.concatenate([np.concatenate(row[:3], 1), np.concatenate(row[3:], 1)], 0)).save(sys.argv[1])
