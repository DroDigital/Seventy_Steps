"""
cut_row.py <folder of the row> <out dir> <id>=<z0>,<z1>[,<x0>,<x1>] ...: as split_row.py, but the things are told by where the middles of their pieces lie along the row (and across it), for a row it could not tell apart.
"""
import os, sys
import numpy as np
code = open('$S/bin/split_row.py').read().replace('sys.exit(main())', '')
exec(compile(code, 'split_row.py', 'exec'))

here, out = sys.argv[1], sys.argv[2]
g = Glb(here + '/whole_plain.glb')
pictures = g.pictures()
pos, nrm, uv, tris, n = [], [], [], [], 0
for m in g.meshes():
    pos.append(m['pos']); nrm.append(m['nrm']); uv.append(m['uv']); tris.append(m['tris'] + n)
    n += len(m['pos'])
pos, nrm, uv, tris = (np.concatenate(a) for a in (pos, nrm, uv, tris))
_, back = np.unique(np.round(pos, 5), axis=0, return_inverse=True)
back = back.reshape(-1)
piece = joined(back.max() + 1, back[tris])[back]
k = piece.max() + 1
mid = np.stack([(np.array([pos[piece == i, a].min() for i in range(k)]) + np.array([pos[piece == i, a].max() for i in range(k)])) / 2 for a in range(3)], 1)
parts = Glb(here + '/parts_plain.glb').meshes() if os.path.exists(here + '/parts_plain.glb') else []
for spec in sys.argv[3:]:
    i, span = spec.split('=')
    v = [float(x) for x in span.split(',')]
    inside = (mid[:, 2] >= v[0]) & (mid[:, 2] <= v[1])
    if len(v) > 2:
        inside &= (mid[:, 0] >= v[2]) & (mid[:, 0] <= v[3])
    sel = inside[piece[tris[:, 0]]]
    used, back2 = np.unique(tris[sel].reshape(-1), return_inverse=True)
    t = back2.reshape(-1, 3)
    p = pos[used]
    new, pages, side, isles, full = paged(uv[used], t, pictures)
    by = askew(p)
    c, s = np.cos(np.radians(by)), np.sin(np.radians(by))
    square = np.array([[c, 0, -s], [0, 1, 0], [s, 0, c]])
    p = p @ square
    write(f'{out}/{i}/whole_plain.glb', [dict(name='whole', pos=p, nrm=nrm[used] @ square, uv=new, tris=t)], pages)
    x, y, z = np.ptp(p, axis=0)
    print(f'{i}: {len(t)} triangles of {int(inside.sum())} pieces, broad {z:.3f} high {y:.3f} deep {x:.3f}, its page {side} ({isles} islands, {full:.0%} full), set straight by {by:.0f} degrees')
