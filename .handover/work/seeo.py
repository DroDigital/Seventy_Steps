"""python3 -I seeo.py <out.png> <h> <views> <piece|id.s7m> ...: originals (tools/creatures/build/<piece>) as they were made, and shipped models (<path>.s7m), unlit."""
import sys
R = '/home/user/Seventy_Steps/tools'
sys.path[:0] = [R + '/creatures', R + '/creatures/creatures', '/tmp/claude-0/s/094454384426/scratchpad/work', '/tmp/claude-0/s/094454384426/scratchpad/work/people']
import numpy as np
from PIL import Image
import view

def splat(P, T, UV, tex, look, h, n=2500000, seed=1):
    a, b, c = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]
    area = np.linalg.norm(np.cross(b - a, c - a), axis=1)
    rng = np.random.default_rng(seed)
    f = np.searchsorted(np.cumsum(area) / area.sum(), rng.random(n)).clip(0, len(T) - 1)
    r1, r2 = np.sqrt(rng.random(n)), rng.random(n)
    w = np.stack([1 - r1, r1 * (1 - r2), r1 * r2], 1)
    p = (P[T[f]] * w[:, :, None]).sum(1); uv = (UV[f] * w[:, :, None]).sum(1)
    H, W = tex.shape[:2]
    col = tex[np.clip(((1 - uv[:, 1]) * H).astype(int), 0, H - 1), np.clip((uv[:, 0] * W).astype(int), 0, W - 1)]
    yaw = {'front': 0.0, 'back': np.pi, 'left': np.pi / 2, 'right': -np.pi / 2, 'three': np.pi / 5}[look]
    x, z = p[:, 0] * np.cos(yaw) - p[:, 2] * np.sin(yaw), p[:, 0] * np.sin(yaw) + p[:, 2] * np.cos(yaw)
    x = -x
    lo, hi = p[:, 1].min(), p[:, 1].max(); wide = x.max() - x.min()
    k = h / max(hi - lo, wide / 2.2) * 0.97
    cx = (x.min() + x.max()) / 2; wpx = int(wide * k) + 12
    sx = np.clip(((x - cx) * k + wpx / 2).astype(int), 0, wpx - 1); sy = np.clip((h - (p[:, 1] - lo) * k - h * 0.015).astype(int), 0, h - 1)
    key = sy * wpx + sx; size = h * wpx
    zmax = np.full(size, -1e9); np.maximum.at(zmax, key, z)
    near = z > zmax[key] - 0.02 * (hi - lo)
    cnt = np.bincount(key[near], minlength=size); img = np.full((size, 3), 58.0)
    for c_ in range(3):
        s = np.bincount(key[near], col[near, c_].astype(float), size); img[cnt > 0, c_] = s[cnt > 0] / cnt[cnt > 0]
    return img.reshape(h, wpx, 3).astype(np.uint8)

if __name__ == '__main__':
    import tripo
    out, h, views, names = sys.argv[1], int(sys.argv[2]), sys.argv[3].split(','), sys.argv[4:]
    from wear_sheet import original
    row = []
    for n in names:
        if n.endswith('.s7m'):
            meta, blob, lod = view.model(n); img = view.pages_of(meta, blob)
            row += [view.raster(lod, img, v, h) for v in views]
        else:
            b = tripo.Body(n, 1.0); row += [splat(b.P, b.T, b.UV, original(n), v, h) for v in views]
        row.append(np.full((h, 6, 3), 0, np.uint8))
    Image.fromarray(np.concatenate(row, 1)).save(out)
