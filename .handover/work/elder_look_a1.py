"""python3 -I elder_look.py <out.png>: the Elder Thing's original from above, below, and its barrel unrolled (angle across, height up), whatever lies outermost."""
import sys
R = '/home/user/Seventy_Steps/tools'
sys.path[:0] = [R + '/creatures', R + '/creatures/creatures', '/tmp/claude-0/s/094454384426/scratchpad/work', '/tmp/claude-0/s/094454384426/scratchpad/work/people']
import numpy as np
from PIL import Image
import tripo
from wear_sheet import original
b = tripo.Body('elder_thing_a1', 2.38)
P, T, UV = b.P, b.T, b.UV
tex = original('elder_thing_a1')
print('P', P.min(0), P.max(0), len(P), len(T), tex.shape)
rng = np.random.default_rng(1)
a, c, d = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]
area = np.linalg.norm(np.cross(c - a, d - a), axis=1)
n = 3000000
f = np.searchsorted(np.cumsum(area) / area.sum(), rng.random(n)).clip(0, len(T) - 1)
r1, r2 = np.sqrt(rng.random(n)), rng.random(n)
w = np.stack([1 - r1, r1 * (1 - r2), r1 * r2], 1)
p = (P[T[f]] * w[:, :, None]).sum(1); uv = (UV[f] * w[:, :, None]).sum(1)
H, W = tex.shape[:2]
col = tex[np.clip(((1 - uv[:, 1]) * H).astype(int), 0, H - 1), np.clip((uv[:, 0] * W).astype(int), 0, W - 1)]
np.savez_compressed('elder_points_a1.npz', p=p.astype(np.float32), c=col.astype(np.uint8), f=f.astype(np.int32))

def plot(x, y, depth, wide, high, lo, hi, tol):
    sx = ((x - lo[0]) / (hi[0] - lo[0]) * wide).astype(int); sy = ((hi[1] - y) / (hi[1] - lo[1]) * high).astype(int)
    ok = (sx >= 0) & (sx < wide) & (sy >= 0) & (sy < high)
    key = (sy * wide + sx)[ok]; z = depth[ok]; k = col[ok]
    top = np.full(wide * high, -1e9); np.maximum.at(top, key, z)
    near = z > top[key] - tol
    cnt = np.bincount(key[near], minlength=wide * high); img = np.full((wide * high, 3), 58.0)
    for q in range(3):
        s = np.bincount(key[near], k[near, q].astype(float), wide * high); img[cnt > 0, q] = s[cnt > 0] / cnt[cnt > 0]
    return img.reshape(high, wide, 3).astype(np.uint8)
r = 1.0
above = plot(p[:, 0], -p[:, 2], p[:, 1], 700, 700, (-r, -r), (r, r), 0.02)
mid = p[:, 1] < 1.45
q = np.where(mid, p[:, 1], -9)
cut = plot(np.where(mid, p[:, 0], 9), -p[:, 2], q, 700, 700, (-r, -r), (r, r), 0.02)
low = p[:, 1] < 0.32
base = plot(np.where(low, p[:, 0], 9), -p[:, 2], p[:, 1], 700, 700, (-r, -r), (r, r), 0.02)
Image.fromarray(np.concatenate([above, cut, base], 1)).save(sys.argv[1])
# cross sections: points in thin slabs
from PIL import ImageDraw
im = Image.new('RGB', (2100, 1400), (30, 30, 30)); dr = np.asarray(im).copy()
for i, y in enumerate((0.25, 0.5, 0.8, 1.1, 1.35, 1.5)):
    on = np.abs(p[:, 1] - y) < 0.01
    ox, oy = (i % 3) * 700, (i // 3) * 700
    sx = ((p[on, 0] + r) / (2 * r) * 700).astype(int); sy = ((p[on, 2] + r) / (2 * r) * 700).astype(int)
    k = (sx >= 0) & (sx < 700) & (sy >= 0) & (sy < 700)
    dr[sy[k] + oy, sx[k] + ox] = np.clip(col[on][k].astype(int) * 2 + 40, 0, 255)
Image.fromarray(dr).save(sys.argv[1].replace('.png', '_cuts.png'))
