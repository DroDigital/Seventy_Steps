"""His page's islands: few and broad, cut where the form turns and not at every crease, each laid flat with little stretch.

Blender's smart projection cuts a new island wherever a face turns from its neighbours by more than an angle: on a creased coat, eight hundred of them, most a few
texels wide, and on the page's coarser mips (what is seen of him from the camera's six metres) their edges are all there is. Here the projection reads a copy
of the form with its creases eased out, the small islands go to the neighbour they share the longest border with, and the borders so found are the seams the
true form is unfolded along.
"""
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

import mesh_ops as mo


def smoothed(P, T, rounds):
    """The form without its creases, its bulk kept (Taubin's two steps)."""
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
    n = len(P)
    m = coo_matrix((np.ones(2 * len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(n, n)).tocsr()
    m.data[:] = 1
    count = np.maximum(np.asarray(m.sum(1)).ravel(), 1)[:, None]
    Q = P.copy()
    for _ in range(rounds):
        for k in (0.5, -0.53):
            Q = Q + k * (m @ Q / count - Q)
    return Q


def areas(P, T):
    return 0.5 * np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1)


def borders(P, T):
    """The edges two triangles share: (triangle, triangle, length, its two points)."""
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
    who = np.tile(np.arange(len(T)), 3)
    key = np.sort(e, 1)
    order = np.lexsort((key[:, 1], key[:, 0]))
    k, w = key[order], who[order]
    same = (k[1:] == k[:-1]).all(1)
    a, b, q = w[:-1][same], w[1:][same], k[:-1][same]
    return a, b, np.linalg.norm(P[q[:, 0]] - P[q[:, 1]], axis=1), q


def charts(P, T, rounds, angle, least):
    """Which island each triangle is of: the smoothed form's projection, those under `least` square metres given to a neighbour."""
    _, _, cuv = mo.unwrap(smoothed(P, T, rounds), T, angle=angle)
    _, lab = np.unique(mo.islands_of(T, cuv), return_inverse=True)
    lab = lab.ravel()
    size = areas(P, T)
    a, b, long, _ = borders(P, T)
    for _ in range(4):  # a triangle with most of its border in another island is that island's
        n = lab.max() + 1
        m = coo_matrix((np.r_[long, long], (np.r_[a, b], np.r_[lab[b], lab[a]])), shape=(len(T), n)).tocsr()
        own = np.asarray(m[np.arange(len(T)), lab]).ravel()
        best = np.asarray(m.argmax(1)).ravel()
        top = np.asarray(m.max(1).todense()).ravel()
        lab = np.where(top > own * 1.001, best, lab)
    lab = apart(lab, a, b)
    while True:
        lab = np.unique(lab, return_inverse=True)[1].ravel()
        total = np.bincount(lab, size)
        for i in np.argsort(total):
            if total[i] >= least:
                return lab
            other = np.r_[lab[b][(lab[a] == i) & (lab[b] != i)], lab[a][(lab[b] == i) & (lab[a] != i)]]
            w = np.r_[long[(lab[a] == i) & (lab[b] != i)], long[(lab[b] == i) & (lab[a] != i)]]
            if len(other):
                lab[lab == i] = np.bincount(other, w).argmax()
                break
        else:
            return lab


def apart(lab, a, b):
    """Islands in more than one piece counted as so many."""
    same = lab[a] == lab[b]
    n = len(lab)
    return connected_components(coo_matrix((np.ones(same.sum()), (a[same], b[same])), shape=(n, n)), directed=False)[1]


def laid(P, T, rounds, angle, least):
    """The page corners of a piece, each island unfolded with the least stretch, or, where that fails, by its angles; its islands; and how ill each lies."""
    lab = charts(P, T, rounds, angle, least)
    ways = [unfolded(P, T, lab, m) for m in ('MINIMUM_STRETCH', 'ANGLE_BASED')]
    size = areas(P, T)
    n = lab.max() + 1
    out, best = ways[0].copy(), np.full(n, np.inf)
    for cuv in ways:
        d, down = stretch(P, T, cuv, lab)
        ill = np.bincount(lab, size * (np.abs(np.log(np.clip(d, 0.05, 20))) + 3 * down), n) / np.maximum(np.bincount(lab, size, n), 1e-12)
        for i in np.flatnonzero(ill < best):
            of = lab == i
            # every island at the scale of the form itself, so that the two ways compare and the packer starts even
            u = cuv[of]
            flat = 0.5 * np.abs((u[:, 1, 0] - u[:, 0, 0]) * (u[:, 2, 1] - u[:, 0, 1]) - (u[:, 1, 1] - u[:, 0, 1]) * (u[:, 2, 0] - u[:, 0, 0])).sum()
            out[of] = u * np.sqrt(size[of].sum() / max(flat, 1e-15)) + [3.0 * i, 0]
            best[i] = ill[i]
    return out, lab, best


def unfolded(P, T, lab, method='MINIMUM_STRETCH'):
    """Each island laid flat from the true form: a corner on the page for each corner of each triangle (metres, more or less)."""
    import bpy
    obj = mo._object(P, T)
    me = obj.data
    a, b, _, q = borders(P, T)
    cut = {(int(x), int(y)) for x, y in q[lab[a] != lab[b]]}
    for e in me.edges:
        i, j = e.vertices[0], e.vertices[1]
        e.use_seam = ((i, j) if i < j else (j, i)) in cut
    me.uv_layers.new(name='uv')
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    with bpy.context.temp_override(object=obj, active_object=obj, selected_objects=[obj], selected_editable_objects=[obj]):
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.unwrap(method=method, fill_holes=True, correct_aspect=False, margin=0.001)
        bpy.ops.object.mode_set(mode='OBJECT')
    p2, t2, cuv = mo._read(obj, uv=True)
    mo._drop(obj)
    assert (t2 == T).all()
    return cuv


def stretch(P, T, cuv, lab):
    """How each triangle fares on the page: its scale beside its island's own (1 is even), and whether it lies face down."""
    u = cuv
    flat = 0.5 * ((u[:, 1, 0] - u[:, 0, 0]) * (u[:, 2, 1] - u[:, 0, 1]) - (u[:, 1, 1] - u[:, 0, 1]) * (u[:, 2, 0] - u[:, 0, 0]))
    size = areas(P, T)
    n = lab.max() + 1
    whole = np.sqrt(np.bincount(lab, np.abs(flat), n) / np.maximum(np.bincount(lab, size, n), 1e-15))
    way = np.sign(np.bincount(lab, flat, n))
    return np.sqrt(np.abs(flat) / np.maximum(size, 1e-15)) / np.maximum(whole[lab], 1e-12), np.sign(flat) != way[lab]


def nested(P, T, cuv, boost, page, gutter, cells=512):
    """Every island on the one page, each let into what the others leave of it by its true outline (a ring holds small ones, a sleeve lies in the crook of a skirt), at the
    largest scale they all go in at: the page corners of each triangle's corners. `boost`: how much finer than the rest each triangle's island is drawn; `gutter`: texels between two."""
    import scipy.fft as F
    from PIL import Image, ImageDraw
    from scipy.ndimage import binary_dilation
    lab = mo.islands_of(T, cuv)
    size = areas(P, T)
    n = lab.max() + 1
    order = np.argsort(lab, kind='stable')
    of = np.split(order, np.cumsum(np.bincount(lab, minlength=n))[:-1])
    shapes = []
    for k in of:
        u = cuv[k]
        flat = 0.5 * np.abs((u[:, 1, 0] - u[:, 0, 0]) * (u[:, 2, 1] - u[:, 0, 1]) - (u[:, 1, 1] - u[:, 0, 1]) * (u[:, 2, 0] - u[:, 0, 0])).sum()
        q = u.reshape(-1, 2) * np.sqrt(size[k].sum() / max(flat, 1e-15)) * boost[k].mean()
        turns = []
        for deg in range(0, 90, 5):  # as narrow a box as it goes in, then its four ways up
            a = np.radians(deg)
            r = q @ np.array([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]])
            turns.append((np.prod(np.ptp(r, axis=0)), deg, r))
        r = min(turns, key=lambda t: t[:2])[2]
        ways = []
        for _ in range(4):
            r = r @ np.array([[0.0, 1.0], [-1.0, 0.0]])
            ways.append((r - r.min(0)).reshape(-1, 3, 2))
        shapes.append(ways)
    big = np.array([size[k].sum() * boost[k].mean() ** 2 for k in of])
    rank = np.argsort(-big)
    pad = gutter / 2 / page  # what each keeps clear about itself

    def drawn(way, scale, m):
        """An island's cells at a scale, its own clear border with it."""
        r = pad * m
        w, h = np.ceil(way.reshape(-1, 2).max(0) * scale * m + 2 * r + 1).astype(int)
        fine = 3
        im = Image.new('1', (w * fine, h * fine))
        d = ImageDraw.Draw(im)
        for t in (way * scale * m + r) * fine:
            d.polygon([(x, y) for x, y in t], fill=1, outline=1)
        a = np.array(im)
        e = int(np.ceil(r * fine))
        yy, xx = np.mgrid[-e:e + 1, -e:e + 1]
        a = binary_dilation(np.pad(a, e), xx ** 2 + yy ** 2 <= e * e)[e:-e or None, e:-e or None]
        return a.reshape(h, fine, w, fine).any((1, 3))

    def lay(scale, m):
        taken = np.zeros((m, m), np.float32)
        out = [None] * n
        for i in rank:
            have = F.rfft2(taken, workers=4)
            best = None
            for j, way in enumerate(shapes[i]):
                a = drawn(way, scale, m)
                h, w = a.shape
                if h > m or w > m:
                    continue
                room = F.irfft2(have * np.conj(F.rfft2(a.astype(np.float32), (m, m), workers=4)), (m, m), workers=4)[:m - h + 1, :m - w + 1] < 0.5
                rows = np.flatnonzero(room.any(1))
                if len(rows):
                    y = rows[0]
                    key = (y + h, y, int(np.argmax(room[y])))
                    if best is None or key < best[0]:
                        best = (key, j, a)
            if best is None:
                return None
            (_, y, x), j, a = best
            taken[y:y + a.shape[0], x:x + a.shape[1]] += a
            out[i] = (j, x, y)
        return out
    whole = np.sqrt(1.0 / big.sum())
    scale, step, found = whole * 0.90, 0.965, None
    while lay(scale, cells // 2) is None:
        scale *= step
    scale *= 1.035
    while found is None:
        found = lay(scale, cells)
        scale *= 1 if found else 0.985
    out = np.zeros_like(cuv)
    for i, k in enumerate(of):
        j, x, y = found[i]
        out[k] = shapes[i][j] * scale + pad + np.array([x, y]) / cells
    print('page: filled', round(float(big.sum() * scale ** 2), 3), 'texels a metre', round(scale * page))
    return out
