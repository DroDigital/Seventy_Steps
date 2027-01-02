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
w = body.placed(q)
on = p.laid
hair = paint._hair_on(w[on], np.full(on.sum(), .5)); full = np.zeros(on.shape); full[on] = hair
print('SIZE', body.SIZE, 'CHIN', body.CHIN)
for name, m in (('hair rule', full > .5), ('skin L', (full < .5) & (w[..., 0] > 0.03)), ('skin R', (full < .5) & (w[..., 0] < -0.03))):
    m = m & on
    print(name, m.sum(), 'L', np.percentile(p.L[m], (5, 25, 50, 75, 95)).round(2), 'strength', np.percentile(p.strength[m], (5, 25, 50, 75, 95)).round(3), 'hue', np.median(np.degrees(np.arctan2(p.ab[m][:, 1], p.ab[m][:, 0]))).round())
# cross-sections of the neck: for heights below the chin, by |x| and z what is light
for y in (3.86, 3.80, 3.72, 3.60, 3.45):
    m = on & (np.abs(w[..., 1] - y) < 0.01)
    print('y', y, m.sum())
    H = np.full((12, 13), np.nan)
    X, Z = w[..., 0][m], w[..., 2][m]; L = p.L[m]
    for i in range(12):
        for j in range(13):
            k = (np.abs(Z - (0.14 - i * 0.025)) < 0.0125) & (np.abs(X - (-0.15 + j * 0.025)) < 0.0125)
            if k.sum() > 5: H[i, j] = np.median(L[k])
    for i in range(12): print(f'z {0.14 - i * 0.025:+.3f} ' + ' '.join('  . ' if np.isnan(v) else f'{v:4.2f}' for v in H[i]))
