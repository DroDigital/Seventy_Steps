"""python3 -I rigid.py [asset ...]: the shells of each shipped body that hang wholly on one bone, or on a bone and its own children, and how much of each wears a generator's picture in the
dressed file: what a hand holds and the repository's code made ought to wear none. Prints those whose bone's name is no limb's."""
import sys, os, glob
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
sys.path[:0] = [S + '/work', R, R + '/creatures']
import numpy as np
import s7m
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
from view import model


def sheet_of(meta, uv):
    """0: a generator's or the laid picture, 1: a patch of code's, for the middle of each triangle."""
    w, h = meta['sheet']['size']
    mid = uv.mean(1) * [w, h]
    mid[:, 1] = h - mid[:, 1]
    out = np.zeros(len(uv), int)
    for p in meta['sheet']['patches']:
        (x, y), (a, b) = p['at'], p['size']
        out[(mid[:, 0] >= x) & (mid[:, 0] < x + a) & (mid[:, 1] >= y) & (mid[:, 1] < y + b)] = 1
    return out


for path in ([f'{S}/worn/{a}.s7m' for a in sys.argv[1:]] or sorted(glob.glob(S + '/worn/*.s7m'))):
    name = os.path.basename(path)[:-4]
    bare, bblob = s7m.unpack(open(f'{S}/bare/{name}.s7m', 'rb').read())
    lod = s7m.lod(bare, bblob, 0)
    pos, tris = lod['pos'], lod['tris'].astype(int)
    _, w = np.unique(np.round(np.asarray(pos, float), 6), axis=0, return_inverse=True)
    w = w.reshape(-1)
    t = w[tris]
    n = w.max() + 1
    _, shell = connected_components(coo_matrix((np.ones(len(t) * 2), (np.r_[t[:, 0], t[:, 1]], np.r_[t[:, 1], t[:, 2]])), shape=(n, n)), directed=False)
    shell = shell[t[:, 0]]
    main = lod['bi'][np.arange(len(pos)), lod['bw'].argmax(1)]
    firm = lod['bw'].max(1) / np.maximum(lod['bw'].sum(1), 1e-9) > 0.98
    meta, blob, l = model(path, 0)
    if 'sheet' not in meta:
        continue
    T = l['tris'].astype(int)
    code = sheet_of(meta, l['uv'][T].astype(float))
    mids = l['pos'][T].mean(1)
    tree = cKDTree(pos[tris].mean(1))
    near = shell[tree.query(mids, workers=1)[1]]
    area = 0.5 * np.linalg.norm(np.cross(l['pos'][T[:, 1]] - l['pos'][T[:, 0]], l['pos'][T[:, 2]] - l['pos'][T[:, 0]]), axis=1)
    bones = [b['name'] if isinstance(b, dict) else b for b in bare['bones']] if 'bones' in bare else None
    for s in np.unique(shell):
        c = np.unique(tris[shell == s])
        b = np.unique(main[c])
        if len(b) == 1 and firm[c].all() and len(c) < 0.5 * len(pos):
            here = near == s
            if area[here].sum() <= 0:
                continue
            share = (area * (code == 0))[here].sum() / area[here].sum()
            print(f"{name}: {bones[b[0]] if bones else b[0]}: {(shell == s).sum()} triangles, {100 * share:.0f}% in the picture")
