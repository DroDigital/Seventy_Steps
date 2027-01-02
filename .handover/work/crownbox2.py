import sys; sys.path[:0] = ['/home/user/Seventy_Steps/tools/creatures']
import numpy as np, wear_sheet, wear_retouch as r
from PIL import Image
p = r.Picture('nyarlathotep_crown', np.asarray(Image.open(wear_sheet.downloaded('nyarlathotep_crown')).convert('RGB')))
q, n = p.at; x, y, z = q[..., 0], q[..., 1], q[..., 2]
for lo in np.arange(.36, .48, .01):
    row = []
    for a, b in ((0, .012), (.012, .024), (.024, .036), (.036, .05), (.05, .065), (.065, .08)):
        s = p.laid & (z > 0) & (y >= lo) & (y < lo + .01) & (abs(x) >= a) & (abs(x) < b)
        row.append(f'{np.percentile(z[s], 95):.3f}' if s.sum() > 20 else '  -  ')
    print(f'{lo:.2f}', *row)
