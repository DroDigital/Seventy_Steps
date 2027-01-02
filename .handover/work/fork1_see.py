"""fork1_see.py <out.png> <h> <piece>...: originals as generated, splatted with their own texture: front, left, back, right"""
import sys, numpy as np
from PIL import Image, ImageDraw
B = '/home/user/Seventy_Steps/tools/creatures/build/'; S = '/tmp/claude-0/s/094454384426/scratchpad/shots/'
out, h = sys.argv[1], int(sys.argv[2]); rows = []
for piece in sys.argv[3:]:
    d = np.load(B + piece + '/body.npz'); P, T, UV, tex = d['P'].astype(float), d['T'], d['UV'], d['tex']
    r = np.random.default_rng(0); n = max(1, int(1.2e6 / len(T)))
    pts, col = [], []
    for k in range(min(n, 40)):
        b = r.dirichlet([1, 1, 1], len(T)) if n > 1 else np.full((len(T), 3), 1 / 3)
        pts.append(np.einsum('nk,nkd->nd', b, P[T])); uv = np.einsum('nk,nkd->nd', b, UV)
        H, W = tex.shape[:2]; col.append(tex[np.clip(((1 - uv[:, 1]) * H).astype(int), 0, H - 1), np.clip((uv[:, 0] * W).astype(int), 0, W - 1), :3])
    p, c = np.concatenate(pts), np.concatenate(col)
    lo, hi = P.min(0), P.max(0); s = (h - 8) / (hi - lo).max(); ims = []
    for x, z in (((0, 1), (2, 1)), ((2, -1), (0, 1)), ((0, -1), (2, -1)), ((2, 1), (0, -1))):  # (screen right = x axis*sign; toward the viewer = z)
        u = p[:, x[0]] * x[1]; w = p[:, z[0]] * z[1]; mid = (u.min() + u.max()) / 2
        X = ((u - mid) * s + h / 2).astype(int); Y = (h - 4 - (p[:, 1] - lo[1]) * s).astype(int)
        order = np.argsort(w); im = np.full((h, h, 3), 58, np.uint8); X, Y = np.clip(X, 0, h - 1), np.clip(Y, 0, h - 1)
        im[Y[order], X[order]] = c[order]; ims.append(im)
    row = Image.fromarray(np.concatenate(ims, 1)); ImageDraw.Draw(row).text((4, 4), piece, fill=(255, 255, 0)); rows.append(row)
im = Image.new('RGB', (max(r.width for r in rows), sum(r.height for r in rows))); y = 0
for r in rows: im.paste(r, (0, y)); y += r.height
im.save(S + out); print(im.size)
