"""Prototype: a shipped mesh cut along the borders of the original's islands, each piece wearing the original's own unwrap."""
import sys, time
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

def closest(p, tri):
    import tripo
    return tripo._closest(p, tri)

class Source:
    """One original where it is laid: points, triangles, a uv to every corner (v up)."""
    def __init__(self, P, T, UV, facing=0.03):
        self.P, self.T, self.UV = np.asarray(P, float), np.asarray(T, int), np.asarray(UV, float)
        n = len(self.P)
        a, b = np.concatenate([self.T[:, 0], self.T[:, 1]]), np.concatenate([self.T[:, 1], self.T[:, 2]])
        self.charts, l = connected_components(coo_matrix((np.ones(len(a), np.int8), (a, b)), shape=(n, n)), directed=False)
        self.chart = l[self.T[:, 0]]
        self.tri = self.P[self.T]
        nr = np.cross(self.tri[:, 1] - self.tri[:, 0], self.tri[:, 2] - self.tri[:, 0])
        self.area = 0.5 * np.linalg.norm(nr, axis=1)
        self.N = nr / np.maximum(2 * self.area, 1e-18)[:, None]
        self.mid = self.tri.mean(1)
        self.facing = facing
        self.tree = cKDTree(np.concatenate([self.mid, self.N * facing], 1))
        self.order = np.argsort(self.chart, kind='stable'); self.start = np.searchsorted(self.chart[self.order], np.arange(self.charts + 1))
        self.trees = {}
    def _best(self, q, cand):
        best = np.full(len(q), np.inf); who = np.zeros(len(q), int); bary = np.zeros((len(q), 3))
        for j in range(cand.shape[1]):
            t = cand[:, j]; ok = t < len(self.T)
            if not ok.all(): t = np.where(ok, t, 0)
            b = closest(q, self.tri[t]); d = np.linalg.norm(np.einsum('nk,nkd->nd', b, self.tri[t]) - q, axis=1)
            d = np.where(ok, d, np.inf); m = d < best
            best[m], who[m], bary[m] = d[m], t[m], b[m]
        return who, bary, best
    def near(self, q, n, k=8):
        who = np.zeros(len(q), int); bary = np.zeros((len(q), 3)); d = np.zeros(len(q))
        c = self.tree.query(np.concatenate([q, n * self.facing], 1), k=k, workers=-1)[1]
        return self._best(q, c)
    def within(self, chart, q, n, k=8):
        """The uv of the point of island `chart` nearest each q."""
        uv = np.zeros((len(q), 2)); dist = np.zeros(len(q))
        o = np.argsort(chart, kind='stable'); c = chart[o]
        cuts = np.flatnonzero(np.diff(c)) + 1
        for idx in np.split(o, cuts):
            if not len(idx): continue
            h = int(chart[idx[0]]); tri = self.order[self.start[h]:self.start[h + 1]]
            if h not in self.trees: self.trees[h] = cKDTree(np.concatenate([self.mid[tri], self.N[tri] * self.facing], 1))
            cand = self.trees[h].query(np.concatenate([q[idx], n[idx] * self.facing], 1), k=min(k, len(tri)))[1].reshape(len(idx), -1)
            cand = np.where(cand < len(tri), tri[np.minimum(cand, len(tri) - 1)], len(self.T))
            w, b, d = self._best(q[idx], cand)
            uv[idx] = np.einsum('nk,nkd->nd', b, self.UV[w]); dist[idx] = d
        return uv, dist

def welded(P):
    _, first, inv = np.unique(np.round(P, 6), axis=0, return_index=True, return_inverse=True)
    return first, inv.reshape(-1)

def cut(src, pos, nrm, tris, samples=8, sliver=0.0):
    """New corners: list of (weights over the triangle's three corners, island) per new triangle."""
    first, inv = welded(pos)
    W = pos[first]; wn = np.zeros_like(W); np.add.at(wn, inv, nrm); wn /= np.maximum(np.linalg.norm(wn, axis=1, keepdims=True), 1e-9)
    F = inv[tris]
    # island at every welded point, and along every edge
    E = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1)
    E, e_of = np.unique(E, axis=0, return_inverse=True); e_of = e_of.reshape(3, -1).T  # (tri, side)
    ts = np.linspace(0, 1, samples + 1)
    q = (W[E[:, 0]][:, None] * (1 - ts)[None, :, None] + W[E[:, 1]][:, None] * ts[None, :, None])
    m = (wn[E[:, 0]][:, None] * (1 - ts)[None, :, None] + wn[E[:, 1]][:, None] * ts[None, :, None]); m /= np.maximum(np.linalg.norm(m, axis=2, keepdims=True), 1e-9)
    who, _, d = src.near(q.reshape(-1, 3), m.reshape(-1, 3))
    lab = src.chart[who].reshape(len(E), samples + 1); d = d.reshape(len(E), -1)
    # an end's island is its point's own (one answer to a point)
    pl = np.full(len(W), -1); w2, _, pd = src.near(W, wn); pl = src.chart[w2]
    lab[:, 0], lab[:, -1] = pl[E[:, 0]], pl[E[:, 1]]
    return dict(W=W, wn=wn, inv=inv, F=F, E=E, e_of=e_of, lab=lab, d=d, pl=pl, pd=pd)

if __name__ == '__main__':
    import importlib, s7m, repaint, json
    name, bodymod = sys.argv[1], sys.argv[2]
    t0 = time.time()
    mod = importlib.import_module(name); b = importlib.import_module(bodymod)
    b = b.made() if hasattr(b, 'made') else b.body()
    src = Source(b.P, b.T, b.UV); print('source', round(time.time() - t0, 1), 's', src.charts, 'islands')
    meta, blob = s7m.unpack(open(f'/home/user/Seventy_Steps/public/creatures/models/{name}.s7m', 'rb').read())
    lod = repaint.level(meta, blob, np.asarray(getattr(mod, 'SHIFT', (0, 0, 0)), float))
    c = cut(src, lod['pos'], lod['nrm'], lod['tris'])
    print('d of points mm', np.round(1000 * np.percentile(c['pd'], [50, 90, 99, 100]), 1))
    flips = (np.diff(c['lab'], axis=1) != 0).sum(1)
    print('edges', len(c['E']), 'flips histogram', np.bincount(flips))
    F = c['F']; labs = [set(c['lab'][e].ravel()) for e in c['e_of']]
    print('tris by islands on their rim', np.bincount([len(s) for s in labs]))
    print(round(time.time() - t0, 1), 's')
