"""python3 -I shards.py [--say N] [asset[:skin] ...]: shards of another colour in a dressed body's skin. A scrap is a set of triangles whose picture runs on without a cut; along its rim the colour
on its own side is compared with the colour across the cut, and what differs one way all round it (not now lighter, now darker, as a detail does) is a shard. For each creature: how many there are
that a player could see (wider than a dot of the game at two metres), their area against the body's, and the N worst: where (shares of its height), how large (cm2), their colour and that about them."""
import sys, os, glob
S = '/tmp/claude-0/s/094454384426/scratchpad'
sys.path[:0] = [S + '/work', '/home/user/Seventy_Steps/tools/creatures']
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from see import thing
OFF, IN, STEPS, DOT, MOST = 0.12, 0.12, 5, 0.0072, 0.03


def shards(name, whose=False):
    P, T, UV, img, marks, height = thing(name)
    T, P = T.astype(int), np.asarray(P, float)
    H, W = img.shape[:2]
    _, w = np.unique(np.round(P / height * 20000).astype(int), axis=0, return_inverse=True)
    w = w.reshape(-1)
    n = len(T)
    a, b = (np.concatenate([w[T[:, (k + m) % 3]] for k in range(3)]) for m in range(2))
    p0, p1 = (np.concatenate([P[T[:, (k + m) % 3]] for k in range(3)]) for m in range(2))
    u0, u1, u2 = (np.concatenate([UV[:, (k + m) % 3] for k in range(3)]) for m in range(3))
    tri = np.tile(np.arange(n), 3)
    flip = a > b
    u0[flip], u1[flip] = u1[flip], u0[flip].copy()
    p0[flip], p1[flip] = p1[flip], p0[flip].copy()
    key = np.minimum(a, b).astype(np.int64) * (w.max() + 1) + np.maximum(a, b)
    order = np.argsort(key, kind='stable')
    k = key[order]
    same = np.flatnonzero(k[1:] == k[:-1])
    i, j = order[same], order[same + 1]
    ok = (tri[i] != tri[j]) & (a[i] != b[i])
    i, j = i[ok], j[ok]
    gap = np.maximum(np.abs(u0[i] - u0[j]).max(1), np.abs(u1[i] - u1[j]).max(1)) * max(H, W)
    run = gap <= 1.5
    _, scrap = connected_components(coo_matrix((np.ones(run.sum()), (tri[i[run]], tri[j[run]])), shape=(n, n)), directed=False)
    i, j = i[~run], j[~run]
    t = (np.arange(STEPS) + 0.5) / STEPS

    def seen(x):
        q = u0[x][:, None] * (1 - t)[None, :, None] + u1[x][:, None] * t[None, :, None]
        q = q + (u2[x][:, None] - q) * IN
        return img[np.clip(((1 - q[..., 1]) * H).astype(int), 0, H - 1), np.clip((q[..., 0] * W).astype(int), 0, W - 1)][..., :3].astype(float).mean(1) / 255
    ci, cj, long = seen(i), seen(j), np.linalg.norm(p0[i] - p1[i], axis=1)
    many = scrap.max() + 1
    si, sj = scrap[tri[i]], scrap[tri[j]]
    other = si != sj
    rim, own, by = np.zeros(many), np.zeros((many, 3)), np.zeros((many, 3))
    for s, mine, theirs in ((si, ci, cj), (sj, cj, ci)):
        np.add.at(rim, s[other], long[other])
        np.add.at(own, s[other], mine[other] * long[other, None])
        np.add.at(by, s[other], theirs[other] * long[other, None])
    own, by = own / np.maximum(rim, 1e-9)[:, None], by / np.maximum(rim, 1e-9)[:, None]
    area = 0.5 * np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1)
    large = np.bincount(scrap, area, many)
    mid = np.stack([np.bincount(scrap, P[T].mean(1)[:, c] * area, many) for c in range(3)], 1) / np.maximum(large, 1e-12)[:, None]
    off = np.abs(own - by).mean(1)
    wide = 2 * large / np.maximum(rim, 1e-9)  # (about how wide it is)
    bad = np.flatnonzero((off > OFF) & (wide > DOT * 0.5) & (large > DOT ** 2 * 2) & (large < MOST * area.sum()))
    out = height, area.sum(), bad[np.argsort(-(large * off)[bad])], off, large, mid, own, by
    return (*out, scrap) if whose else out


if __name__ == '__main__':
    a, say = sys.argv[1:], 4
    if '--say' in a:
        k = a.index('--say')
        say = int(a[k + 1])
        del a[k:k + 2]
    rows = []
    for name in a or [os.path.basename(f)[:-4] for f in sorted(glob.glob(S + '/worn/*.s7m'))]:
        try:
            height, all_, bad, off, large, mid, own, by = shards(name)
        except Exception as x:
            print(f'{name}: {type(x).__name__} {x}')
            continue
        rows.append((100 * large[bad].sum() / all_, name))
        print(f'{name}: {len(bad)} shards, {rows[-1][0]:.2f}% of the body', flush=True)
        c = lambda v: np.round(v * 255).astype(int).tolist()
        for s in bad[:say]:
            print(f'    at {np.round(mid[s] / height, 3).tolist()}: {large[s] * 1e4:.0f} cm2, {c(own[s])} among {c(by[s])}')
    if len(rows) > 3:
        print('MOST:', '  '.join(f'{n} {p:.2f}%' for p, n in sorted(rows, reverse=True)))
