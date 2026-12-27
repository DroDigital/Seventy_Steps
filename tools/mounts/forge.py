"""
What the mounts' carpentry and ironwork is made with (docs/MOUNTS.md): boards, bars, turned pieces, wheels and buttoned leather, each a
piece of points and faces that says for every point where it lies along and across its piece (what the page is painted by), what it is
made of and which bones carry it. `Page` lays all of it, and any sculpted part given with it, on one page and writes the model.
The frame is the game's: +y up, +z ahead, +x to the left, metres.
"""
import numpy as np

import horse_tack as ht
import mesh_ops as mo
import paint
import s7m
from horse_tack import unit

WOOD, DARKWOOD, IRON, BRASS, LEATHER, RUBBER, ENAMEL, CANVAS, ROPE, GLASS, PALE, TREAD, TAN = range(20, 33)
SCULPT = -1


class Forge(ht.Tack):
    def __init__(self, names):
        self.names = names
        self.P, self.T, self.U, self.kind, self.bone = [], [], [], [], []
        self.group, self.piece, self.twin, self.flip = [], [], [], []
        self.count = self.tris = self.pieces = 0
        self.groups = 0
        self.bolts = {}
        self.marks = []
        self.E = []

    def add(self, p, t, uv, kind, bone=None, group=None, edge=None):
        """`bone`: a name, a tuple of (name, share), or a list with one of these for each point. `group`: which points are shaded as one surface (all, if not said)."""
        p, t = np.asarray(p, float), np.asarray(t, int)
        self.E.append(np.zeros((len(p), 4)) if edge is None else np.asarray(edge, float))
        if isinstance(bone, list) and len(bone) != len(p):
            raise ValueError(f'{len(bone)} bones for {len(p)} points')
        self.P.append(p)
        self.T.append(t + self.count)
        self.U.append(np.asarray(uv, float))
        self.kind.append(np.full(len(p), kind))
        self.bone += list(bone) if isinstance(bone, list) else [bone] * len(p)
        g = np.zeros(len(p), int) if group is None else np.asarray(group, int)
        self.group.append(g + self.groups)
        self.groups += g.max() + 1
        self.piece.append(np.full(len(t), self.pieces))
        self.twin.append(np.arange(self.tris, self.tris + len(t)))
        self.flip.append(False)
        self.count += len(p)
        self.tris += len(t)
        self.pieces += 1

    # -- solids ---------------------------------------------------------------------------------------------------------------------
    def box(self, at, size, kind, bone, turn=None, bevel=.007, bend=None):
        """A box of `size` about `at` with rounded edges, its grain along z. `turn`: a 3x3 rotation; `bend(q)` may move its points first."""
        h = np.asarray(size, float) / 2
        b = min(bevel, h.min() * .8)
        pts, tris, uv, edge = [], [], [], []
        for axis in range(3):
            u, v = {0: (1, 2), 1: (0, 2), 2: (0, 1)}[axis]  # across, and along the grain
            for s in (1, -1):
                o = len(pts)
                for i in range(4):
                    for j in range(4):
                        rim = (i in (0, 3)) + (j in (0, 3))
                        q = np.zeros(3)
                        q[axis] = s * (h[axis] - (0, .293, .423)[rim] * b)
                        for k, n in ((u, i), (v, j)):
                            q[k] = (-1 if n < 2 else 1) * (h[k] - ((.293 if rim == 1 else .423) if n in (0, 3) else 1) * b)
                        pts.append(q)
                        uv.append((q[v] + h[v], (q[u] + h[u]) / (2 * h[u])))
                        edge.append((q[u], h[u], ht.SAWN if axis == 2 else ht.BOARD, 2 * h[v]))
                flip = np.cross(np.eye(3)[u], np.eye(3)[v])[axis] * s < 0
                for i in range(3):
                    for j in range(3):
                        a, c, d, e = o + i * 4 + j, o + (i + 1) * 4 + j, o + (i + 1) * 4 + j + 1, o + i * 4 + j + 1
                        for f in ((a, c, d), (a, d, e)):
                            tris.append(f[::-1] if flip else f)
        p = np.array(pts)
        if bend is not None:
            p = bend(p)
        if turn is not None:
            p = p @ np.asarray(turn).T
        self.add(p + at, tris, uv, kind, bone, edge=edge)

    def board(self, a, b, width, thick, normal, kind, bone, bevel=.007):
        """A board from `a` to `b` (the middles of its ends), its broad face toward `normal`."""
        a, b = np.asarray(a, float), np.asarray(b, float)
        z = unit(b - a)
        y = unit(np.asarray(normal, float) - (np.asarray(normal, float) @ z) * z)
        self.box((a + b) / 2, (width, thick, np.linalg.norm(b - a)), kind, bone, turn=np.stack([np.cross(y, z), y, z], 1), bevel=bevel)

    def lathe(self, at, axis, profile, kind, bone, sides=24, hard=(), phase=0.0, closed=False):
        """A turned piece: `profile` [(along the axis, radius)], broken into its own surface after each index in `hard`."""
        n = unit(axis)
        u = unit(np.cross(n, [0, 1, 0] if abs(n[1]) < .9 else [1, 0, 0]))
        v = np.cross(n, u)
        rows, group, g = [], [], 0
        prof = list(profile) + ([profile[0]] if closed else [])
        for i, q in enumerate(prof):
            rows.append(q)
            group.append(g)
            if i in hard and i < len(prof) - 1:
                g += 1
                rows.append(q)
                group.append(g)
        rows = np.array(rows, float)
        run = np.r_[0, np.cumsum(np.linalg.norm(np.diff(rows, axis=0), axis=1))]
        a = np.linspace(0, 2 * np.pi, sides + 1) + phase
        mean = max(rows[:, 1].max() * .8, 1e-3)
        p, uv, gg, edge = [], [], [], []
        for (along, r), d, k in zip(rows, run, group):
            for x in a:
                p.append(np.asarray(at) + n * along + r * (np.cos(x) * u + np.sin(x) * v))
                uv.append(((x - phase) * mean, d / max(run[-1], 1e-6)))
                edge.append((d - run[-1] / 2, run[-1] / 2, ht.ROUND, 2 * np.pi * mean))
                gg.append(k)
        t, w = [], sides + 1
        for i in range(len(rows) - 1):
            if np.allclose(rows[i], rows[i + 1]):
                continue
            for j in range(sides):
                q = i * w + j
                if rows[i][1] > 1e-6:
                    t.append((q, q + 1, q + w))
                if rows[i + 1][1] > 1e-6:
                    t.append((q + 1, q + w + 1, q + w))
        p, t = np.array(p), np.array(t)
        # outward: judged by the widest row
        f = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
        volume = np.einsum('ij,ij->', p[t[:, 0]] - np.asarray(at) - n * rows[:, 0].mean(), f)
        self.add(p, t if volume > 0 else t[:, ::-1], uv, kind, bone, group=gg, edge=edge)

    def bolt(self, at, normal, bone, radius=.011, kind=IRON):
        n = unit(normal)
        like = self.bolts.setdefault((kind, radius), len(self.P))
        self.lathe(np.asarray(at) - n * .002, n, [(0, radius), (radius * .45, radius * .92), (radius * .8, radius * .5), (radius * .9, 0)], kind, bone, sides=8)
        self.twin[-1] = self.twin[like].copy()  # one bolt is painted, and all are it

    def bar(self, line, width, thick, normals, kind, bone, scale=None):
        """A flat bar (an iron strap, a spring's leaf) along `line`, its flat side to `normals`."""
        line = np.asarray(line, float)
        normals = np.broadcast_to(np.asarray(normals, float), line.shape)
        w, h = width / 2, thick / 2
        b = min(w, h) * .5
        self.sweep(line, normals, [(-w, -h + b), (-w, h - b), (-w + b, h), (w - b, h), (w, h - b), (w, -h + b), (w - b, -h), (-w + b, -h), (-w, -h + b)], kind, False, bone, scale)
        o = self.P[-1]
        m = 9
        for row, way in ((o[:m - 1], -1), (o[-m:-1], 1)):  # its ends
            f = [(0, i, i + 1) for i in range(1, m - 2)]
            c = np.cross(row[1] - row[0], row[2] - row[0])
            ahead = (line[0] - line[1]) if way < 0 else (line[-1] - line[-2])
            t = f if np.sum([np.cross(row[q[1]] - row[q[0]], row[q[2]] - row[q[0]]) for q in f], 0) @ ahead > 0 else [q[::-1] for q in f]
            self.add(row, t, [(np.dot(q - row[0], unit(row[4] - row[0])), np.dot(q - row[0], unit(np.cross(ahead, row[4] - row[0]))) / (2 * h) + .5) for q in row], kind, bone if not isinstance(bone, list) else (bone[:m - 1] if way < 0 else bone[-m:-1]))

    def wheel(self, name, at, radius, width, spokes, wood=WOOD, tyre=IRON, rubber=False, dish=.02, side=1, sides=40):
        """A spoked wheel turning about x at `at`; `side` 1: its outer face is toward +x."""
        c = np.asarray(at, float)
        x = np.array([side * 1.0, 0, 0])
        w = width / 2
        band = .013 if not rubber else .085
        r = radius
        if rubber:  # a beaded-edge tyre on a wooden rim
            a = np.linspace(-.42 * np.pi, 1.42 * np.pi, 13)
            ty = [(w * np.cos(q) * .98, r - band / 2 + (band / 2) * np.sin(q) - (.0 if np.sin(q) > -.5 else .004)) for q in a]
            flat = [(q[0], min(q[1], r)) for q in ty]
            self.lathe(c, x, flat, RUBBER, name, sides=sides)
            inner = r - band + .004
            self.lathe(c, x, [(-w * .72, inner + .004), (-w * .78, inner - .008), (-w * .62, inner - .014), (w * .62, inner - .014), (w * .78, inner - .008), (w * .72, inner + .004)], IRON, name, sides=sides)
            inner -= .012
            deep = .036
        else:
            self.lathe(c, x, [(-w * 1.06, r - band), (-w * 1.06, r - .002), (-w * .98, r), (w * .98, r), (w * 1.06, r - .002), (w * 1.06, r - band)], tyre, name, sides=sides, hard=(1, 4))
            inner, deep = r - band + .001, .064
        self.lathe(c, x, [(-w * .8, inner), (-w * .8, inner - deep * .8), (-w * .55, inner - deep), (w * .55, inner - deep), (w * .8, inner - deep * .8), (w * .8, inner)], wood, name, sides=sides, hard=(1, 4))
        hub = .078 if not rubber else .072
        for i in range(spokes):
            q = 2 * np.pi * (i + .5) / spokes
            d = np.array([0, np.cos(q), np.sin(q)])
            f = np.linspace(0, 1, 6)
            line = [c + d * (hub * .8 + (inner - deep + .012 - hub * .8) * k) + x * (-dish * (1 - k)) for k in f]
            e = np.linspace(0, 2 * np.pi, 9)
            across = np.cross(d, x)
            thick = np.interp(f, [0, .25, .7, 1], [1.12, 1.18, .86, .95])
            size = (.0205, .0135) if not rubber else (.024, .017)
            self.sweep(line, np.tile(x, (6, 1)), [(size[1] * np.cos(k), size[0] * np.sin(k)) for k in e], wood, False, name, scale=thick)
        # the nave: turned wood in iron bands, and its brass cap
        back, front = -.11, .10
        self.lathe(c, x, [(back, 0), (back, .046), (back + .012, .054), (-.035, hub), (.03, hub), (front - .02, .050), (front, .046)], wood, name, sides=20, hard=(1,))
        for z, rr in ((-.086, .064), (-.040, hub + .003), (.034, hub + .002), (.072, .058)):
            self.lathe(c, x, [(z - .009, rr - .006), (z - .009, rr + .002), (z + .009, rr + .001), (z + .009, rr - .006)], IRON, name, sides=20, hard=(1, 2))
        self.lathe(c, x, [(front - .012, .047), (front + .020, .044), (front + .040, .038), (front + .046, .026), (front + .058, .022), (front + .062, 0)], BRASS, name, sides=16, hard=(0, 2, 3))

    def buttoned(self, centre, across, up, width, height, bulge, columns, rows, bone, kind=LEATHER, button=BRASS, roll=0.0):
        """A buttoned leather panel: diamonds drawn down by their buttons, its rim rolled over. `roll`: how far its top falls back."""
        x, y = unit(across), unit(up)
        n = np.cross(x, y)
        nu, nv = columns * 6 + 1, rows * 6 + 1
        u, v = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(-1, 1, nv), indexing='ij')
        a, b = (u + 1) / 2 * columns, (v + 1) / 2 * rows
        # distance to the nearest button of the diamond's lattice, and to the pleats between them
        p1, p2 = (a + b) % 1, (a - b) % 1
        pleat = np.minimum(np.minimum(p1, 1 - p1), np.minimum(p2, 1 - p2)) * 2
        rim = np.clip((1 - np.maximum(np.abs(u) ** 3, np.abs(v) ** 3)) * 3, 0, 1) ** .5
        puff = (.35 + .65 * np.clip(pleat, 0, 1) ** .55) * rim
        p = np.asarray(centre) + (u * width / 2)[..., None] * x + (v * height / 2)[..., None] * y + (puff * bulge)[..., None] * n
        p -= (roll * np.clip((v - .55) / .45, 0, 1) ** 2)[..., None] * n
        idx = np.arange(nu * nv).reshape(nu, nv)
        q = np.stack([idx[:-1, :-1], idx[1:, :-1], idx[1:, 1:], idx[:-1, 1:]], -1).reshape(-1, 4)
        t = np.vstack([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
        self.add(p.reshape(-1, 3), t, np.stack([(u + 1) * width / 2, (v + 1) / 2], -1).reshape(-1, 2), kind, bone,
                 edge=np.stack([v * height / 2, np.full_like(v, height / 2), np.full_like(v, ht.ROUND), np.full_like(v, width)], -1).reshape(-1, 4))
        for i in range(columns * 2 + 1):
            for j in range(rows * 2 + 1):
                if (i + j) % 2 or i in (0, columns * 2) or j in (0, rows * 2):
                    continue
                at = np.asarray(centre) + (i / columns - 1) * width / 2 * x + (j / rows - 1) * height / 2 * y + n * bulge * .33
                self.ball(at, .011, button, bone, rings=4, sides=8, squash=(1, 1, 1))

    # -- twins ----------------------------------------------------------------------------------------------------------------------
    def mark(self):
        return len(self.P), self.tris, self.count

    def mirror(self, since, only=None):
        """All that was made since `since`, on the other side: the left's bones become the right's, and it is painted as its twin is."""
        blocks, first, base = since
        for i in range(blocks, len(self.P)):
            p, t = self.P[i], self.T[i]
            start = sum(len(q) for q in self.P[:i])
            tri0 = sum(len(q) for q in self.T[:i])
            bone = self.bone[start:start + len(p)]
            self.add(p * [-1, 1, 1], (t - start)[:, ::-1], self.U[i], self.kind[i][0], [_other(b) for b in bone], group=self.group[i] - self.group[i].min(), edge=self.E[i])
            self.twin[-1], self.flip[-1] = self.twin[i].copy(), not self.flip[i]
        for name, b, q in list(self.marks):
            if name.endswith('L') and not any(m[0] == name[:-1] + 'R' for m in self.marks):
                self.marks.append((name[:-1] + 'R', _other(b), np.asarray(q) * [-1, 1, 1]))


def _other(b):
    if isinstance(b, (list, tuple)):
        return tuple((_other(n), s) for n, s in b)
    return b[:-1] + 'R' if b and b.endswith('L') else b


def normals(p, t, group):
    """Smooth within a group (points of one place in one group are one), weighted by the faces' areas."""
    key = np.c_[np.round(p * 20000).astype(np.int64), group]
    _, same = np.unique(key, axis=0, return_inverse=True)
    same = same.ravel()
    f = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    n = np.zeros((same.max() + 1, 3))
    for k in range(3):
        np.add.at(n, same[t[:, k]], f)
    return unit(n)[same]


def creased(p, t, degrees):
    """A mesh whose points are parted where it turns more sharply than `degrees`: which point each new one was, the faces on them, and
    their normals, smooth over what is left joined."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    f = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    flat = unit(f)
    n = len(t)
    tri = np.tile(np.arange(n), 3)
    k = np.repeat(np.arange(3), n)
    a, b = t[tri, k], t[tri, (k + 1) % 3]
    ca, cb = tri * 3 + k, tri * 3 + (k + 1) % 3
    key = np.minimum(a, b).astype(np.int64) * len(p) + np.maximum(a, b)
    o = np.argsort(key, kind='stable')
    i, j = o[:-1], o[1:]
    same = key[i] == key[j]
    i, j = i[same], j[same]
    near = (flat[tri[i]] * flat[tri[j]]).sum(1) > np.cos(np.radians(degrees))
    i, j = i[near], j[near]
    lo = lambda e: np.where(a[e] < b[e], ca[e], cb[e])  # noqa: E731
    hi = lambda e: np.where(a[e] < b[e], cb[e], ca[e])  # noqa: E731
    u, v = np.r_[lo(i), hi(i)], np.r_[lo(j), hi(j)]
    _, label = connected_components(coo_matrix((np.ones(len(u)), (u, v)), shape=(3 * n, 3 * n)), directed=False)
    _, first, label = np.unique(label, return_index=True, return_inverse=True)
    label = label.ravel()
    normal = np.zeros((label.max() + 1, 3))
    for c in range(3):
        np.add.at(normal, label.reshape(n, 3)[:, c], f)
    return t.reshape(-1)[first], label.reshape(n, 3), unit(normal)


class Page:
    """A sculpted part and what was forged for it, on one page."""

    def __init__(self, forge, size, names, sculpt=None):
        """`sculpt`: dict(p, t, cuv, w (each point's share in every bone), rgb(points, normals) -> colours and gloss)."""
        self.names, self.size, self.sculpt = names, size, sculpt
        ix = {n: i for i, n in enumerate(names)}
        P, T, U = np.concatenate(forge.P), np.concatenate(forge.T), np.concatenate(forge.U)
        kind, group = np.concatenate(forge.kind), np.concatenate(forge.group)
        twin, piece = np.concatenate(forge.twin), np.concatenate(forge.piece)
        W = np.zeros((len(P), len(names)))
        for i, b in enumerate(forge.bone):
            for n, s in ([(b, 1)] if isinstance(b, str) else b):
                W[i, ix[n]] += s
        cuv = metric(P, T, U)
        own = np.flatnonzero(twin == np.arange(len(T)))
        cuv += (piece[:, None, None] % 97) * 40.0 * np.array([0, 1])  # (no two pieces' islands are taken for one)
        cuv += (piece[:, None, None] // 97) * 40.0 * np.array([1, 0])
        PP, TT, CC = P, T[own], cuv[own]
        boost = np.interp(np.cbrt(np.linalg.norm(np.cross(P[TT[:, 1]] - P[TT[:, 0]], P[TT[:, 2]] - P[TT[:, 0]]), axis=1)), [0, 1], [1, 1])
        if sculpt:
            PP, TT, CC = np.vstack([P, sculpt['p']]), np.vstack([TT, sculpt['t'] + len(P)]), np.concatenate([CC, sculpt['cuv']])
            boost = np.r_[boost, np.full(len(sculpt['t']), sculpt.get('boost', 1.0))]
        packed = mo.pack(PP, TT, CC, 2 / size, boost)
        self.E = np.concatenate(forge.E)
        place = np.empty(len(T), int)
        place[own] = np.arange(len(own))
        cu = packed[place[twin]]
        flipped = np.concatenate([np.full(len(t), m) for t, m in zip(forge.T, forge.flip)])
        cu[flipped] = cu[flipped][:, ::-1]  # a twin's faces are wound the other way
        self.P, self.T, self.U, self.kind, self.group, self.W, self.C, self.piece, self.twin = P, T, U, kind, group, W, cu, piece, twin
        if sculpt:
            self.SC = packed[len(own):]
            self.SW = sculpt['w']

    def level(self, share=1.0, sculpt_limit=None, rays=12, reach=.4):
        parts = []
        P, T, C, W, G, K, U = self.P, self.T, self.C, self.W, self.group, self.kind, self.U
        if share < 1:
            from horse_shape import nearest
            q, t, c = mo.lighter(P, T, C, int(len(T) * share))
            i = nearest(q, P)
            of, t, n = creased(q, t, 38)
            i = i[of]
            P, T, C, W, K, U = q[of], t, c, W[i], K[i], U[i]
        else:
            n = normals(P, T, G)
        parts.append((P, T, C, W, n, K, U))
        if self.sculpt:
            p, t, c, w = self.sculpt['p'], self.sculpt['t'], self.SC, self.SW
            if sculpt_limit:
                from horse_shape import nearest
                q, t, c = mo.lighter(p, t, c, sculpt_limit)
                p, w = q, w[nearest(q, p)]
            of, t, n = creased(p, t, self.sculpt.get('crease', 40))
            parts.append((p[of], t, c, w[of], n, np.full(len(of), SCULPT), np.zeros((len(of), 2))))
        o, arr = 0, [[] for _ in range(7)]
        for part in parts:
            for k, a in enumerate(part):
                arr[k].append(a + o if k == 1 else a)
            o += len(part[0])
        P, T, C, W, n, K, U = [np.concatenate(a) for a in arr]
        ao = .50 + .50 * mo.occlusion(P, n, T, rays=rays, reach=reach)
        i, uv, tris = mo.split_corners(P, T, C)
        if share == 1:
            self.corner = i  # (which point each of the whole model's corners was)
        bi = np.argsort(-W, axis=1)[:, :4]
        bw = np.take_along_axis(W, bi, 1)
        bw /= bw.sum(1, keepdims=True)
        return dict(pos=P[i], nrm=n[i], uv=uv, ao=ao[i], bi=bi[i], bw=bw[i], tris=tris, part=(K[i] >= 0).astype(np.uint8)), K[i], U[i]

    def dress(self, level, K, U, painter, size, reach=.05):
        """The page `size` texels wide in a painter's materials: the texels' relief, and for each its colour, its gloss and the way it looks.
        `painter(kind, u, edge, piece, pos, nrm, open)` gives colours, gloss, and a height in texels (wear.py)."""
        from relief import Relief
        from tripo import _closest
        surf = self._surface(level, size)
        r = Relief(surf, level)
        tri = surf.tri[r.at]
        t = level['tris'][tri]
        bary = _closest(r.pos, level['pos'][t])
        E = self.E[self.corner]
        edge = np.einsum('nk,nkd->nd', bary, E[t])
        edge[:, 2] = E[t[:, 0], 2]
        open_ = r.opened([(level['pos'], level['tris'])], reach)
        rgb, gloss, height = painter(K[t[:, 0]], np.einsum('nk,nk->n', bary, U[t][..., 0]), edge, self.piece[tri].astype(float), r.pos, r.nrm, open_, r.texel)
        return r, rgb, gloss, r.leaned(r.nrm, height)

    def _surface(self, level, size):
        own = np.r_[self.twin == np.arange(len(self.twin)), np.ones(len(level['tris']) - len(self.twin), bool)]
        surf = paint.Surface({**level, 'tris': level['tris'][own]}, size)  # (a twin is painted as its other is)
        surf.tri = np.where(surf.tri >= 0, np.flatnonzero(own)[surf.tri], -1)
        return surf

    def paint(self, level, K, U, painter):
        from tripo import _closest
        S = self.size
        surf = self._surface(level, S)
        rgb, gloss = np.zeros((S, S, 3)), np.zeros((S, S))
        on = surf.tri >= 0
        kinds = np.where(on, K[level['tris'][:, 0]][surf.tri], -9)
        tri = level['tris'][surf.tri[on]]
        bary = _closest(surf.pos[on], level['pos'][tri])
        al = np.zeros((S, S, 2))
        al[on] = np.einsum('nk,nkd->nd', bary, U[tri])
        piece = np.zeros((S, S), int)
        tri_piece = np.r_[self.piece, np.full(max(0, len(level['tris']) - len(self.piece)), 0)]
        piece[on] = tri_piece[surf.tri[on]]
        body = kinds == SCULPT
        if body.any():
            rgb[body], gloss[body] = self.sculpt['rgb'](surf.pos[body], surf.nrm[body])
        made = kinds >= 0
        rgb[made], gloss[made] = painter(kinds[made], al[made], piece[made], surf.pos[made], surf.nrm[made], np.argwhere(made))
        rgb, gloss = paint.pad_islands(np.clip(rgb, 0, 1), gloss, surf.mask, rounds=4)
        self.surf = surf
        return palette(rgb, gloss, surf.mask)


def palette(rgb, gloss, mask, colours=256):
    """The page as at most 256 colours, each with its gloss as its alpha: the colours shared among five shines by how much each is seen."""
    from PIL import Image
    steps = np.array([0, .12, .26, .44, .70, 1.0])
    level = np.abs(gloss[..., None] - steps).argmin(-1)
    img = np.clip(rgb * 255, 0, 255).astype(np.uint8)
    seen = np.array([(mask & (level == k)).sum() for k in range(len(steps))], float) ** .6
    share = np.maximum(8, np.floor(seen / seen.sum() * (colours - 8 * len(steps)))).astype(int) * (seen > 0)
    pal, idx = [], np.zeros(level.shape, np.uint8)
    for k, n in enumerate(share):
        on = level == k
        if not n or not on.any():
            continue
        q = Image.fromarray(img[on][None]).quantize(int(n), method=Image.MEDIANCUT, dither=Image.NONE)
        got = np.array(q.getpalette()[:int(n) * 3], np.uint8).reshape(-1, 3)
        idx[on] = np.array(q)[0] + len(pal)
        pal += [(*c, int(round(steps[k] * 255))) for c in got]
    stray = ~np.isin(level, np.flatnonzero(share))
    idx[stray] = 0
    return np.array(pal, np.uint8), idx


def metric(P, T, U):
    """Corner places on a page in metres: along as they are, across by what the piece's faces truly measure; a long piece folded."""
    uv = U[T].copy()
    e1, e2 = P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]
    area = np.linalg.norm(np.cross(e1, e2), axis=1)
    f1, f2 = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]
    flat = np.abs(f1[:, 0] * f2[:, 1] - f1[:, 1] * f2[:, 0])
    piece = mo.islands_of(T, uv)
    n = piece.max() + 1
    big, small = np.zeros(n), np.zeros(n)
    np.add.at(big, piece, area)
    np.add.at(small, piece, flat)
    uv[:, :, 1] *= (big / np.maximum(small, 1e-9))[piece][:, None]
    lo, hi = np.full(n, np.inf), np.full(n, -np.inf)
    np.minimum.at(lo, piece, uv[:, :, 0].min(1))
    np.maximum.at(hi, piece, uv[:, :, 0].max(1))
    long = hi - lo
    folds = np.ceil(long / 1.1).clip(1).astype(int)
    part = np.clip(((uv[:, :, 0].mean(1) - lo[piece]) / np.maximum(long[piece], 1e-9) * folds[piece]).astype(int), 0, folds[piece] - 1)
    uv[:, :, 1] += part[:, None] * 5.0
    return uv


def write(path, id_, names, parents, at, levels, box_pad, pal, idx, anchors, maps=None, **more):
    """`maps(blob)`: lays the pages of a model that wears its pictures whole, and says where (relief.py `pages`); else it has a palette and its texels."""
    pos = np.concatenate([l['pos'] for l in levels])
    box = np.r_[pos.min(0), pos.max(0)].tolist()
    ix = {n: i for i, n in enumerate(names)}
    blob = s7m.Blob()
    meta = dict(id=id_, plan='mount', height=box[4], radius=2.0, box=box,
                bones=[dict(name=n, parent=ix[q] if q else -1, at=[round(float(v), 5) for v in a]) for n, q, a in zip(names, parents, at)],
                lods=[s7m.mesh_block(blob, l, box) for l in levels], pages=[] if maps else [s7m.page_block(blob, 'base', pal, idx)], clips=[],
                anchors=[dict(name=n, bone=ix[b], at=[round(float(v), 4) for v in q]) for n, b, q in anchors], **more)
    if maps:
        meta['maps'] = maps(blob)
    path.parent.mkdir(parents=True, exist_ok=True)
    data = s7m.pack(meta, blob)
    path.write_bytes(data)
    print(id_, [(len(l['pos']), len(l['tris'])) for l in levels], len(data), 'bytes', flush=True)
