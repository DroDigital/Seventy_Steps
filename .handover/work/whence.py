"""python3 -I whence.py <asset> <piece> <x0,x1,y0,y1,z0,z1 metres> [max L]: of the dressed body's nearest level, the triangles in a box (metres) that wear `piece`: where on the original their texels lie, how light the
original has them as it came and as mended"""
import sys; sys.path[:0] = ['/tmp/claude-0/s/094454384426/scratchpad/work', '/home/user/Seventy_Steps/tools/creatures']
import numpy as np, see, s7m, json, struct
import wear_retouch as r, wear_sheet
from PIL import Image
asset, piece, box = sys.argv[1], sys.argv[2], [float(v) for v in sys.argv[3].split(',')]
dark = float(sys.argv[4]) if len(sys.argv) > 4 else 9
P, T, UV, img, marks, height = see.thing(asset)
meta = s7m.unpack(open(f'/tmp/claude-0/s/094454384426/scratchpad/worn/{asset}.s7m','rb').read())[0]
sh = meta['sheet']; W, H = sh['size']
pc = next(p for p in sh['pieces'] if p['texture'].startswith(piece))
(ax, ay), (aw, ah) = pc['at'], pc['size']
C = P[T].mean(1); on = np.ones(len(C), bool)
for k in range(3): on &= (C[:, k] > box[2 * k]) & (C[:, k] < box[2 * k + 1])
uv = UV[on].mean(1); x = uv[:, 0] * W; y = (1 - uv[:, 1]) * H
ins = (x >= ax) & (x < ax + aw) & (y >= ay) & (y < ay + ah)
print(asset, piece, 'triangles in the box', on.sum(), 'wearing it', ins.sum())
u, v = (x[ins] - ax) / aw, (y[ins] - ay) / ah
o = np.asarray(Image.open(wear_sheet.downloaded(piece)).convert('RGB')).astype(np.float32) if isinstance(wear_sheet.downloaded(piece), str) else None
m = wear_sheet.original(piece).astype(np.float32); m = m * (255 if m.max() <= 1.01 else 1)
p = r.Picture(piece, wear_sheet.original(piece)); q, n = p.at
i, j = np.clip((v * m.shape[0]).astype(int), 0, m.shape[0] - 1), np.clip((u * m.shape[1]).astype(int), 0, m.shape[1] - 1)
Lm = r.lab(m[i, j])[..., 0]; Lo = r.lab(o[np.clip((v * o.shape[0]).astype(int), 0, o.shape[0]-1), np.clip((u * o.shape[1]).astype(int), 0, o.shape[1]-1)])[..., 0] if o is not None else Lm
at = q[np.clip((v * q.shape[0]).astype(int), 0, q.shape[0]-1), np.clip((u * q.shape[1]).astype(int), 0, q.shape[1]-1)]
sel = Lm < dark
print('L as it came', np.percentile(Lo[sel], [5, 25, 50, 75, 95]).round(2), 'mended', np.percentile(Lm[sel], [5, 25, 50, 75, 95]).round(2), 'of', sel.sum())
print('where on the original: x', np.percentile(at[sel, 0], [5, 50, 95]).round(3), 'y', np.percentile(at[sel, 1], [5, 50, 95]).round(3), 'z', np.percentile(at[sel, 2], [5, 50, 95]).round(3))
for lo, hi in ((0, .15), (.15, .3), (.3, .45), (.45, .6), (.6, 1)):
    s = (Lo >= lo) & (Lo < hi)
    if s.any(): print(f'  came {lo:.2f}..{hi:.2f}: {s.sum():5d}  mended L {Lm[s].mean():.2f}  at x {np.median(at[s, 0]):.2f} y {np.median(at[s, 1]):.2f} z {np.median(at[s, 2]):.2f}')
