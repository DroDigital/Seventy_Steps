import sys, os
S = '/tmp/claude-0/s/094454384426/scratchpad'; os.environ['NUMBA_CACHE_DIR'] = S + '/work/numba'
sys.path[:0] = [S + '/work', '/home/user/Seventy_Steps/tools/creatures', '/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np
import wear_source
from wear_retouch import Picture
import wear_sheet
import great_ones_body as body, great_ones_paint as paint
from PIL import Image
rgb = np.asarray(Image.open(wear_sheet.downloaded('great_ones_head')).convert('RGB'))
p = Picture('great_ones_head', rgb)
q, n = p.at
print('one high box', q[p.laid].min(0).round(3), q[p.laid].max(0).round(3))
w = body.placed(q); on = p.laid
x, y, z = w[..., 0], w[..., 1], w[..., 2]
face = on & (z > np.interp(y, *paint.HAIRLINE) + .01) & (y > 3.75)
for name, lo, hi in (('forehead', 4.05, 4.14), ('cheek', 3.86, 3.95), ('jaw', 3.76, 3.84)):
    m = face & (y > lo) & (y < hi)
    row = []
    for a in np.arange(-.14, .1401, .04):
        k = m & (np.abs(x - a) < .02)
        c = rgb[k].mean(0).round() if k.any() else None
        row.append(f'{a:+.2f}:{None if c is None else c.astype(int).tolist()}')
    print(name, ' '.join(row))
bre = wear_sheet.original('great_ones')
g = Picture('great_ones', bre); gq, gn = g.at; gw = np.asarray(gq) * body.K + body.MOVE
m = g.laid & (gw[..., 1] > 3.32) & (gw[..., 1] < 3.45) & (np.abs(gw[..., 0]) < .1) & (gw[..., 2] > 0)
print('breast', bre[m].mean(0).round(), np.percentile(g.L[m], (10, 50, 90)).round(2))
