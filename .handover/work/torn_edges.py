"""python3 -I torn_edges.py [--from <dir>] [--say N] [asset[:skin] ...]: how much of a dressed body's skin does not run on over its cuts. For every edge two triangles of the nearest level share,
where their pictures do not run on into one another, the colour on either side of it is compared a little way in: a good cut shows the same on both. For each creature: the length of the edges that
differ by more than OFF (in its own heights), and the N places where most of them lie (x y z in metres, what share of all, the two colours)."""
import sys, os, glob, json
S = '/tmp/claude-0/s/094454384426/scratchpad'
sys.path[:0] = [S + '/work', '/home/user/Seventy_Steps/tools/creatures']
import numpy as np
from see import thing
OFF, IN, STEPS = 0.13, 0.12, 5


def torn(name):
    P, T, UV, img, marks, height = thing(name)
    T = T.astype(int)
    P = np.asarray(P, float)
    H, W = img.shape[:2]
    _, w = np.unique(np.round(P / height * 20000).astype(int), axis=0, return_inverse=True)
    w = w.reshape(-1)
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
    u0, u1, u2 = (np.concatenate([UV[:, (k + n) % 3] for k in range(3)]) for n in range(3))
    tri = np.tile(np.arange(len(T)), 3)
    a, b = w[e[:, 0]], w[e[:, 1]]
    flip = a > b
    e[flip] = e[flip][:, ::-1]
    u0[flip], u1[flip] = u1[flip], u0[flip].copy()
    key = np.minimum(a, b).astype(np.int64) * (w.max() + 1) + np.maximum(a, b)
    order = np.argsort(key, kind='stable')
    k = key[order]
    same = np.flatnonzero((k[1:] == k[:-1]) & (a[order][1:] != b[order][1:]))
    i, j = order[same], order[same + 1]
    ok = tri[i] != tri[j]
    i, j = i[ok], j[ok]
    gap = np.maximum(np.abs(u0[i] - u0[j]).max(1), np.abs(u1[i] - u1[j]).max(1)) * max(H, W)
    cut = gap > 1.5
    i, j = i[cut], j[cut]
    t = (np.arange(STEPS) + 0.5) / STEPS

    def seen(x):
        q = u0[x][:, None] * (1 - t)[None, :, None] + u1[x][:, None] * t[None, :, None]
        q = q + (u2[x][:, None] - q) * IN
        c = img[np.clip(((1 - q[..., 1]) * H).astype(int), 0, H - 1), np.clip((q[..., 0] * W).astype(int), 0, W - 1)][..., :3]
        return c.astype(float) / 255
    ci, cj = seen(i), seen(j)
    off = np.abs(ci.mean(1) - cj.mean(1)).mean(1)
    long = np.linalg.norm(P[e[i, 0]] - P[e[i, 1]], axis=1)
    mid = (P[e[i, 0]] + P[e[i, 1]]) / 2
    return height, off, long, mid, ci.mean(1), cj.mean(1)


if __name__ == '__main__':
    a, say = sys.argv[1:], 4
    if '--say' in a:
        k = a.index('--say')
        say = int(a[k + 1])
        del a[k:k + 2]
    names = a or [os.path.basename(f)[:-4] for f in sorted(glob.glob(S + '/worn/*.s7m'))]
    for name in names:
        try:
            height, off, long, mid, ci, cj = torn(name)
        except Exception as x:
            print(f'{name}: {type(x).__name__} {x}')
            continue
        bad = off > OFF
        total = long[bad].sum() / height
        print(f'{name}: torn {total:.2f} heights of {long.sum() / height:.1f} cut ({100 * long[bad].sum() / max(long.sum(), 1e-9):.1f}%)', flush=True)
        if say and bad.any():
            cell = np.floor(mid[bad] / (0.06 * height)).astype(int)
            _, at, inv = np.unique(cell, axis=0, return_index=True, return_inverse=True)
            inv = inv.reshape(-1)
            much = np.bincount(inv, long[bad] * off[bad])
            for c in np.argsort(-much)[:say]:
                m = inv == c
                by = long[bad][m]
                mean = lambda v: np.round((v[bad][m] * by[:, None]).sum(0) / by.sum() * 255).astype(int).tolist()
                lo = np.minimum(ci[bad][m].sum(1), cj[bad][m].sum(1))
                dark = np.where((ci[bad][m].sum(1) <= cj[bad][m].sum(1))[:, None], ci[bad][m], cj[bad][m])
                light = np.where((ci[bad][m].sum(1) <= cj[bad][m].sum(1))[:, None], cj[bad][m], ci[bad][m])
                q = np.round((mid[bad][m] * by[:, None]).sum(0) / by.sum() / height, 3).tolist()
                f = lambda v: np.round((v * by[:, None]).sum(0) / by.sum() * 255).astype(int).tolist()
                print(f'    at {q} of its height: {100 * much[c] / much.sum():.0f}%, {by.sum() / height:.2f} long, {f(dark)} beside {f(light)}')
