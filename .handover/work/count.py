import sys, json, struct
sys.path[:0] = ['/home/user/Seventy_Steps/tools/creatures']
import numpy as np, s7m, repaint
for f in sys.argv[1:]:
    meta, blob = s7m.unpack(open(f, 'rb').read())
    b = bytes(blob)
    for k, l in enumerate(meta['lods']):
        n = l['verts']
        g = lambda key, t, w: np.frombuffer(b, t, n * w, l[key]).reshape(n, w).astype(int)
        pos, nrm, uv, ao, bi, bw, part = g('pos', '<i2', 3), g('nrm', 'i1', 4), g('uv', '<u2', 2), g('ao', 'u1', 1), g('bi', 'u1', 4), g('bw', 'u1', 4), g('part', 'u1', 1)
        u = lambda *a: len(np.unique(np.concatenate(a, 1), axis=0))
        # uv islands apart by more than 40 of 65535 (over a texel)
        print(f.split('/')[-1], k, 'verts', n, 'places', u(pos), '+nrm', u(pos, nrm), '+ao', u(pos, ao), '+uv', u(pos, uv), '+uv to 2 texels', u(pos, uv // 64), '+bones', u(pos, bi, bw), 'part', u(pos, part))
