"""python3 -I elder_roll.py <out dir>: the Elder Thing's barrel unrolled (innermost skin; angle across, height up), its star before and behind, a wing, a leg."""
import sys
import numpy as np
from PIL import Image
d = np.load('elder_points.npz'); p, col = d['p'].astype(float), d['c'].astype(float)
def plot(x, y, depth, wide, high, lo, hi, tol, on):
    sx = ((x - lo[0]) / (hi[0] - lo[0]) * wide).astype(int); sy = ((hi[1] - y) / (hi[1] - lo[1]) * high).astype(int)
    ok = on & (sx >= 0) & (sx < wide) & (sy >= 0) & (sy < high)
    key = (sy * wide + sx)[ok]; z = depth[ok]; k = col[ok]
    top = np.full(wide * high, -1e9); np.maximum.at(top, key, z)
    near = z > top[key] - tol
    cnt = np.bincount(key[near], minlength=wide * high); img = np.full((wide * high, 3), 58.0)
    for q in range(3):
        s = np.bincount(key[near], k[near, q], wide * high); img[cnt > 0, q] = s[cnt > 0] / cnt[cnt > 0]
    return img.reshape(high, wide, 3).astype(np.uint8)
out = sys.argv[1]
ang = np.degrees(np.arctan2(p[:, 0], p[:, 2])); r = np.hypot(p[:, 0], p[:, 2])
# the barrel's own skin: radius below its cap by height
roll = plot(ang, p[:, 1], r, 1400, 700, (-180, 0.15), (180, 2.0), 0.03, r < 0.36)
Image.fromarray(np.clip(roll.astype(int) * 3 // 2, 0, 255).astype(np.uint8)).save(out + '/elder_roll.png')
star = p[:, 1] > 1.72
front = plot(p[:, 0], p[:, 1], p[:, 2], 700, 700, (-0.4, 1.68), (0.4, 2.4), 0.02, star)
back = plot(-p[:, 0], p[:, 1], -p[:, 2], 700, 700, (-0.4, 1.68), (0.4, 2.4), 0.02, star)
Image.fromarray(np.concatenate([front, back], 1)).save(out + '/elder_star.png')
wing = (np.abs(p[:, 0]) > 0.3) & (p[:, 1] > 0.2) & (p[:, 1] < 1.8)
f = plot(p[:, 0], p[:, 1], p[:, 2], 700, 640, (-0.95, 0.15), (0.95, 1.75), 0.02, wing)
g = plot(-p[:, 0], p[:, 1], -p[:, 2], 700, 640, (-0.95, 0.15), (0.95, 1.75), 0.02, wing)
Image.fromarray(np.concatenate([f, g], 1)).save(out + '/elder_wings.png')
