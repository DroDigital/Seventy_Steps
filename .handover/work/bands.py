"""python3 -I bands.py <piece>: along the height of an original, how light it is and what of it is blue or purple."""
import sys
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
sys.path[:0] = [S + '/work', R, R + '/creatures']
import numpy as np
import wear_retouch as wr
piece = sys.argv[1]
import wear_sheet
from PIL import Image
p = wr.Picture(piece, np.asarray(Image.open(wear_sheet.downloaded(piece)).convert('RGB')))
q, n = p.at
y = q[..., 1]
on = p.laid if p.laid.dtype == bool else p.laid > 0
print('size', p.L.shape, 'laid', on.mean(), 'at', q.shape)
if q.shape[:2] != p.L.shape:
    raise SystemExit('other size')
blue, purple = p.hue(265, 40), p.hue(310, 40)
st = p.strength
for lo in np.arange(0.0, 1.0, 0.04):
    m = on & (y >= lo) & (y < lo + 0.04)
    if m.sum() < 50:
        continue
    L = p.L[m]
    print(f'{lo:.2f}  L {L.mean():.2f} ({np.percentile(L, 10):.2f}..{np.percentile(L, 90):.2f})  blue {(blue[m] * (st[m] > 0.03)).mean():.2f} purple {(purple[m] * (st[m] > 0.03)).mean():.2f} strength {st[m].mean():.3f}')
