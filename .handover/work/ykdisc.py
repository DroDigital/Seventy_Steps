import sys, os
S = '/tmp/claude-0/s/094454384426/scratchpad'; os.environ['NUMBA_CACHE_DIR'] = S + '/work/numba'
sys.path[:0] = [S + '/work', '/home/user/Seventy_Steps/tools/creatures', '/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np
import wear_source, wear_sheet
from wear_retouch import Picture
from PIL import Image
rgb = np.asarray(Image.open(wear_sheet.downloaded('yekubian')).convert('RGB'))
p = Picture('yekubian', rgb); q, n = p.at; on = p.laid
P, N, L = q[on], n[on], p.L[on]
# the face: points with normals about the disc's way
w = np.array([0, .56, .83]); w /= np.linalg.norm(w)
for _ in range(6):
    d = P @ w
    m = (N @ w > .6) & (d > np.percentile(d[(N @ w > .6) & (P[:, 1] > .8)], 50) - .02) & (P[:, 1] > .8)
    c = P[m].mean(0)
    u, s, v = np.linalg.svd(P[m][::50] - c, full_matrices=False)
    w = v[2] * np.sign(v[2] @ w)
print('middle', c.round(4), 'way', w.round(3), 'spread', (s / np.sqrt(m.sum() / 50)).round(4))
across = np.array([1.0, 0, 0]); up = np.cross(w, across)
r = P - c
a, b, h = r @ across, r @ up, r @ w
near = (np.hypot(a, b) < .2) & (h > -.12)
print('height of the face by radius (max, median, min), light')
for k in np.arange(0, .13, .01):
    m = near & (np.hypot(a, b) >= k) & (np.hypot(a, b) < k + .01) & (N @ w > .3)
    if m.any(): print(f'{k:.2f}', m.sum(), np.percentile(h[m], (2, 50, 98)).round(3), 'L', np.percentile(L[m], (10, 50, 90)).round(2))
# where the hole is: dark or violet places low in the disc
m = near & (h < -.012) & (np.hypot(a, b) < .06) & (N @ w > -.5)
print('hole middle', a[m].mean().round(4), b[m].mean().round(4), 'depth', h[m].min().round(3), 'count', m.sum())
H = np.full((25, 25), np.nan)
for i in range(25):
    for j in range(25):
        k = near & (np.abs(a - (j - 12) * .005) < .0025) & (np.abs(b - (12 - i) * .005) < .0025) & (N @ w > 0)
        if k.any(): H[i, j] = np.median(h[k])
print('height map (mm of one high)')
for i in range(25): print(' '.join('  .' if np.isnan(v) else f'{v * 1000:+3.0f}' for v in H[i]))
