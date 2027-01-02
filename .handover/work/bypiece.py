"""python3 -I bypiece.py <file.s7m>: triangles of each level by the piece of the sheet they lie on."""
import sys
sys.path[:0] = ['/home/user/Seventy_Steps/tools/creatures']
import numpy as np, s7m
for path in sys.argv[1:]:
    meta, blob = s7m.unpack(open(path, 'rb').read()); b = bytes(blob); sh = meta['sheet']; W, H = sh['size']
    print(path.split('/')[-1], sh['size'], [l['tris'] for l in meta['lods']])
    rows = {}
    for k, l in enumerate(meta['lods']):
        uv = np.frombuffer(b, '<u2', l['verts'] * 2, l['uv']).reshape(-1, 2) / 65535.0
        t = np.frombuffer(b, s7m.named(l['verts']), l['tris'] * 3, l['idx']).reshape(-1, 3).astype(int)
        c = uv[t].mean(1) * [W, H]; c[:, 1] = H - c[:, 1]
        own = np.full(len(t), 'patches', object)
        for p in sh['pieces']:
            (x, y), (w, h) = p['at'], p['size']
            on = (c[:, 0] >= x) & (c[:, 0] < x + w) & (c[:, 1] >= y) & (c[:, 1] < y + h)
            for q in sh['patches']:
                (a, d), (e, f) = q['at'], q['size']; on &= ~((c[:, 0] >= a) & (c[:, 0] < a + e) & (c[:, 1] >= d) & (c[:, 1] < d + f))
            own[on] = p['texture']
        for n, m in zip(*np.unique(own.astype(str), return_counts=True)): rows.setdefault(n, [0, 0, 0])[k] = int(m)
    for n, r in rows.items(): print('   ', n, r)
