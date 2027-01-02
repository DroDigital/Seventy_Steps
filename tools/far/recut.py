"""
A sculpt cut up in Blender, to be used again for something else (docs/HORIZON.md; forms/recuts.py): cut through by planes, each cut closed with the
colour that lies beside it or with a darkness, and the pictures of what is put together laid side by side on one.
"""

from __future__ import annotations

import numpy as np
from PIL import Image

from mesh import Mesh


def cut(m: Mesh, *planes, dark: tuple[float, float] | None = None) -> Mesh:
    """What is left of `m` on the near side of each plane (a place on it, and the way that is cut off), closed again; `dark`: where on its picture what closes it is taken from, else from the cut's own rim."""
    import bpy  # noqa: F401  (Blender as a module; only what is cut needs it, and `bmesh` is there once it is)
    import bmesh
    b = bmesh.new()
    _, first, same = np.unique(np.round(m.pos * 1e5).astype(np.int64), axis=0, return_index=True, return_inverse=True)  # (welded: its picture's seams are no holes)
    same = same.ravel()
    verts = [b.verts.new(p) for p in m.pos[first].tolist()]
    uv, mat = b.loops.layers.uv.new('page'), b.faces.layers.int.new('mat')
    for t in m.tri.tolist():
        v = [same[k] for k in t]
        if len(set(v)) < 3:
            continue
        try:
            f = b.faces.new([verts[k] for k in v])
        except ValueError:  # (the same face twice)
            continue
        f[mat] = int(m.mat[t[0], 0])
        f.smooth = True
        for loop, k in zip(f.loops, t):
            loop[uv].uv = m.uv[k].tolist()
    for at, off in planes:
        made = bmesh.ops.bisect_plane(b, geom=[*b.verts, *b.edges, *b.faces], dist=1e-6, plane_co=at, plane_no=off, clear_outer=True)
        rim = [e for e in made['geom_cut'] if isinstance(e, bmesh.types.BMEdge) and len(e.link_faces) == 1]
        if not rim:
            continue
        beside = rim[len(rim) // 2].link_loops[0][uv].uv.copy() if dark is None else dark
        for f in bmesh.ops.triangle_fill(b, use_beauty=True, use_dissolve=False, edges=rim, normal=off)['geom']:
            if isinstance(f, bmesh.types.BMFace):
                f[mat] = int(m.mat[0, 0])
                f.smooth = False
                if np.dot(f.normal, off) < 0:
                    f.normal_flip()
                for loop in f.loops:
                    loop[uv].uv = beside
    bmesh.ops.triangulate(b, faces=b.faces[:])
    b.normal_update()
    pos, nrm, page, kind, tri = [], [], [], [], []
    ids: dict = {}
    for f in b.faces:
        one = []
        for loop in f.loops:
            flat = not f.smooth
            key = (loop.vert.index if loop.vert.index >= 0 else id(loop.vert), round(loop[uv].uv.x, 5), round(loop[uv].uv.y, 5), f[mat], tuple(round(c, 2) for c in f.normal) if flat else 0)
            if key not in ids:
                ids[key] = len(pos)
                pos.append(tuple(loop.vert.co))
                nrm.append(tuple(f.normal if flat else loop.vert.normal))
                page.append(tuple(loop[uv].uv))
                kind.append(f[mat])
            one.append(ids[key])
        tri.append(one)
    b.free()
    out = Mesh.of(pos, tri, nrm)
    out.uv = np.clip(np.array(page), 0, 1)
    out.mat[:, 0] = kind
    out.mat[:, 1] = 0  # (nothing of it hangs loose until it is said to)
    return out.ordered()


def without_crumbs(m: Mesh, fewest: int = 200) -> Mesh:
    """`m` without the loose bits a cut has left hanging in the air: what has fewer triangles to it than `fewest`."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    _, same = np.unique(np.round(m.pos * 1e4).astype(np.int64), axis=0, return_inverse=True)
    t = same.ravel()[m.tri]
    n = int(t.max()) + 1
    _, part = connected_components(coo_matrix((np.ones(len(t) * 2), (t[:, [0, 1]].ravel(), t[:, [1, 2]].ravel())), shape=(n, n)), directed=False)
    of = part[t[:, 0]]
    return m.kept(np.bincount(of)[of] >= fewest)


def centred(m: Mesh) -> Mesh:
    """`m` with its middle, seen from over it, at nothing."""
    lo, hi = m.pos.min(0), m.pos.max(0)
    return m.moved((-(lo[0] + hi[0]) / 2, 0, -(lo[2] + hi[2]) / 2))


def darkest(page) -> tuple[float, float]:
    """A place on a picture where it is dark all about: what shows in a hole."""
    a = np.asarray(page.convert('L').resize((128, 128), Image.BOX)).astype(float)
    a[a < 8] = 255  # (not the nothing between its pieces)
    y, x = np.unravel_index(np.argmin(a), a.shape)
    return (x + 0.5) / 128, (y + 0.5) / 128


def side_by_side(*worn, each: int = 1024):
    """Meshes with a picture each, given one picture between them: the meshes, and it."""
    n = len(worn)
    page = Image.new('RGB', (each * n, each))
    out = []
    for k, (m, p) in enumerate(worn):
        page.paste(p.resize((each, each), Image.LANCZOS), (k * each, 0))
        m.uv = (np.clip(m.uv, 0.001, 0.999) + (k, 0)) / (n, 1)
        out.append(m)
    return out, page
