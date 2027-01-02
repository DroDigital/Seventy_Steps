"""python3 -I pick.py <asset> <yaw> <x0,x1,y0,y1 shares of its height> <h of the picture> <px,py> [<px,py> ...]
What is seen at places of a picture drawn by see.py (px, py within that view, the 16 rows of its title not counted): the triangle, which picture it wears and where on
that picture, its colour, how large its texels are drawn (metres a texel) and what of the colours lies in the triangle."""
import sys; sys.path[:0] = ['/tmp/claude-0/s/094454384426/scratchpad/work', '/home/user/Seventy_Steps/tools/creatures']
import numpy as np, see, s7m, os
asset, yaw, box, h = sys.argv[1], float(sys.argv[2]), [float(v) for v in sys.argv[3].split(',')], int(sys.argv[4])
P, T, UV, img, marks, height = see.thing(asset)
path = asset if asset.endswith('.s7m') else f"/tmp/claude-0/s/094454384426/scratchpad/{'bare' if asset.startswith('old:') else 'worn'}/{asset.replace('old:', '').split(':')[0]}.s7m"
meta = s7m.unpack(open(path, 'rb').read())[0]; sh = meta.get('sheet')
W, H = sh['size'] if sh else (img.shape[1], img.shape[0])
a = np.radians(yaw); c, s = np.cos(a), np.sin(a)
X, Y, Z = P[:, 0] * c - P[:, 2] * s, P[:, 1], P[:, 0] * s + P[:, 2] * c
b = [v * height for v in box]; k = h / (b[3] - b[2])
for q in sys.argv[5:]:
    px, py = (float(v) for v in q.split(','))
    x, y = (px + .5) / k + b[0], b[3] - (py + .5) / k
    A, B, C = (np.stack([X[T[:, i]], Y[T[:, i]]], 1) for i in range(3))
    d = (B[:, 0] - A[:, 0]) * (C[:, 1] - A[:, 1]) - (C[:, 0] - A[:, 0]) * (B[:, 1] - A[:, 1])
    d = np.where(np.abs(d) < 1e-12, np.nan, d)
    p = ((B[:, 0] - x) * (C[:, 1] - y) - (C[:, 0] - x) * (B[:, 1] - y)) / d
    r = ((C[:, 0] - x) * (A[:, 1] - y) - (A[:, 0] - x) * (C[:, 1] - y)) / d
    on = np.nonzero((p >= 0) & (r >= 0) & (1 - p - r >= 0))[0]
    if not len(on): print(q, 'nothing'); continue
    z = p[on] * Z[T[on, 0]] + r[on] * Z[T[on, 1]] + (1 - p - r)[on] * Z[T[on, 2]]
    t = on[np.argmax(z)]; w = np.array([p[t], r[t], 1 - p[t] - r[t]])
    at = w @ P[T[t]]; uv = w @ UV[t]; tx, ty = uv[0] * W, (1 - uv[1]) * H
    who = 'the page' if not sh else next((f"{g['texture']} at {tx - g['at'][0]:.0f},{ty - g['at'][1]:.0f} of {g['size'][0]}" for g in sh['pieces'] if not g.get('skins') and 0 <= tx - g['at'][0] < g['size'][0] and 0 <= ty - g['at'][1] < g['size'][1]), 'a patch')
    e, g = UV[t, 1] - UV[t, 0], UV[t, 2] - UV[t, 0]
    ta = abs(e[0] * g[1] - e[1] * g[0]) * W * H / 2; ma = np.linalg.norm(np.cross(P[T[t, 1]] - P[T[t, 0]], P[T[t, 2]] - P[T[t, 0]])) / 2
    m = np.random.default_rng(1).dirichlet(np.ones(3), 300) @ UV[t]
    cs = img[np.clip(((1 - m[:, 1]) * H).astype(int), 0, H - 1), np.clip((m[:, 0] * W).astype(int), 0, W - 1), :3]
    print(q, f'triangle {t}, at {at.round(3)} m, {who}; {np.sqrt(ta / max(ma, 1e-12)):.0f} texels a metre; area {ma * 1e4:.2f} cm2 {ta:.0f} texels; colours {cs.mean(0).round()} +- {cs.std(0).round()}')
