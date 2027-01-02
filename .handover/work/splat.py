"""Points drawn: draw(P, C, view, h, k) -> (h, w, 3) bytes. view: front, back, left, right, top; k metres to the picture's height, about `mid`."""
import numpy as np
AX = {'front': ((1, 0, 0), (0, 1, 0), (0, 0, 1)), 'back': ((-1, 0, 0), (0, 1, 0), (0, 0, -1)), 'left': ((0, 0, -1), (0, 1, 0), (1, 0, 0)),
      'right': ((0, 0, 1), (0, 1, 0), (-1, 0, 0)), 'top': ((1, 0, 0), (0, 0, -1), (0, 1, 0)), 'three': ((0.82, 0, -0.57), (0, 1, 0), (0.57, 0, 0.82))}
def draw(P, C, view='front', h=500, w=None, mid=None, k=None, bg=58, dot=1, N=None):
    r, u, f = (np.asarray(v, float) for v in AX[view])
    x, y, z = P @ r, P @ u, P @ f
    if N is not None:
        on = N @ f > 0.0
        x, y, z, C = x[on], y[on], z[on], np.asarray(C)[on]
    if mid is None: mid = ((x.min() + x.max()) / 2, (y.min() + y.max()) / 2)
    if k is None: k = (y.max() - y.min()) * 1.04
    s = h / k
    w = w or int((x.max() - x.min()) * 1.04 * s)
    i = ((x - mid[0]) * s + w / 2).astype(int); j = (h / 2 - (y - mid[1]) * s).astype(int)
    img = np.full((h, w, 3), bg, np.uint8); depth = np.full((h, w), -1e9)
    for dx in range(dot):
        for dy in range(dot):
            a, b = i + dx, j + dy
            on = (a >= 0) & (a < w) & (b >= 0) & (b < h)
            o = np.argsort(z[on])
            aa, bb, zz, cc = a[on][o], b[on][o], z[on][o], np.asarray(C)[on][o]
            better = zz >= depth[bb, aa]
            img[bb[better], aa[better]] = cc[better]; depth[bb[better], aa[better]] = zz[better]
    return img
def row(*ims):
    h = max(i.shape[0] for i in ims)
    return np.concatenate([np.pad(i, ((0, h - i.shape[0]), (0, 6), (0, 0)), constant_values=20) for i in ims], 1)
