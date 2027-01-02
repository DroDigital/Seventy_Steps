"""
Masonry (docs/HORIZON.md): the far cities, towns, castles and ships are laid from these. Every face is flat (its corners are its own) and cut into
squares no broader than `step`, so that the baked hollows (mesh.occlude) lie on it: a street is dark, a parapet is not. Metres; each piece stands on
y = 0 about its own middle unless it says otherwise; join them, then `occlude`.
"""

from __future__ import annotations

import numpy as np

from mesh import Mesh, join

STEP = [14.0]  # the broadest a face is left whole


def step(v: float) -> None:
    STEP[0] = v


def _patch(a, b, c, d, **look) -> Mesh:
    """The four-cornered face a b c d (going round it anticlockwise as it is looked at), cut fine."""
    a, b, c, d = (np.asarray(v, float) for v in (a, b, c, d))
    nu = max(1, int(np.ceil(max(np.linalg.norm(b - a), np.linalg.norm(c - d)) / STEP[0])))
    nv = max(1, int(np.ceil(max(np.linalg.norm(d - a), np.linalg.norm(c - b)) / STEP[0])))
    u, v = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1))
    u, v = u[..., None], v[..., None]
    pos = (a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + c * u) * v
    n = np.cross(c - a, d - b)
    n = n / (np.linalg.norm(n) + 1e-12)
    i = np.arange((nu + 1) * (nv + 1)).reshape(nv + 1, nu + 1)
    p, q, r, s = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel()
    tri = np.concatenate([np.stack([p, q, r], 1), np.stack([p, r, s], 1)])
    return Mesh.of(pos.reshape(-1, 3), tri, np.tile(n, (pos.size // 3, 1)), **look)


def _tri(a, b, c, **look) -> Mesh:
    a, b, c = (np.asarray(v, float) for v in (a, b, c))
    n = np.cross(b - a, c - a)
    return Mesh.of([a, b, c], [[0, 1, 2]], np.tile(n / (np.linalg.norm(n) + 1e-12), (3, 1)), **look)


def box(w, h, d, top=1.0, lean=(0, 0), cap=True, roof=None, **look) -> Mesh:
    """A block w × h × d; its top `top` times as broad (a share, or one each way), and leaning so far; `roof`: what its top is made of."""
    tw, td = (top, top) if np.isscalar(top) else top
    w, d = w / 2, d / 2
    lx, lz = lean
    b = [(-w, 0, d), (w, 0, d), (w, 0, -d), (-w, 0, -d)]
    t = [(-w * tw + lx, h, d * td + lz), (w * tw + lx, h, d * td + lz), (w * tw + lx, h, -d * td + lz), (-w * tw + lx, h, -d * td + lz)]
    parts = [_patch(b[i], b[(i + 1) % 4], t[(i + 1) % 4], t[i], **look) for i in range(4)]
    if cap and tw * td > 1e-6:
        parts.append(_patch(*t, **({**look, 'win': 0, **({'mat': roof} if roof else {})})))
    return join(parts)


def lathe(profile, n=16, turn=0.0, smooth=True, **look) -> Mesh:
    """A profile of (radius, height) turned about the y axis, bottom to top; round (`smooth`) or in `n` flat sides."""
    p = np.asarray(profile, float)
    fine = [p[0]]
    for a, b in zip(p, p[1:]):
        k = max(1, int(np.ceil(np.linalg.norm(b - a) / STEP[0])))
        fine += [a + (b - a) * (i + 1) / k for i in range(k)]
    if not smooth:
        parts = []
        for a, b in zip(p, p[1:]):
            for i in range(n):
                t0, t1 = turn + 2 * np.pi * i / n, turn + 2 * np.pi * (i + 1) / n
                q = [(a[0] * np.sin(t0), a[1], a[0] * np.cos(t0)), (a[0] * np.sin(t1), a[1], a[0] * np.cos(t1)), (b[0] * np.sin(t1), b[1], b[0] * np.cos(t1)), (b[0] * np.sin(t0), b[1], b[0] * np.cos(t0))]
                if a[0] < 1e-6 and b[0] < 1e-6:
                    continue
                flat = abs(a[1] - b[1]) < 1e-6
                l = {**look, 'win': 0} if flat else look
                if b[0] < 1e-6:
                    parts.append(_tri(q[0], q[1], q[2], **l))
                elif a[0] < 1e-6:
                    parts.append(_tri(q[0], q[2], q[3], **l))
                else:
                    parts.append(_patch(*q, **l))
        return join(parts)
    p = np.array(fine)
    t = turn + np.linspace(0, 2 * np.pi, n + 1)
    pos = np.stack([p[:, None, 0] * np.sin(t), np.repeat(p[:, 1:2], n + 1, 1), p[:, None, 0] * np.cos(t)], -1)
    dr, dy = np.gradient(p[:, 0]), np.gradient(p[:, 1])
    ln = np.hypot(dr, dy) + 1e-9
    nr, ny = dy / ln, -dr / ln
    nrm = np.stack([nr[:, None] * np.sin(t), np.repeat(ny[:, None], n + 1, 1), nr[:, None] * np.cos(t)], -1)
    i = np.arange(len(p) * (n + 1)).reshape(len(p), n + 1)
    a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel()
    tri = np.concatenate([np.stack([a, b, c], 1), np.stack([a, c, d], 1)])
    return Mesh.of(pos.reshape(-1, 3), tri, nrm.reshape(-1, 3), **look)


def prism(n, r0, r1, h, turn=0.0, cap=True, roof=None, **look) -> Mesh:
    """A tower of `n` flat sides, r0 broad at its foot and r1 at its top."""
    parts = [lathe([(r0, 0), (r1, h)], n, turn, False, **look)]
    if cap and r1 > 0.1:
        parts.append(lathe([(r1, h), (0, h)], n, turn, False, **{**look, 'win': 0, **({'mat': roof} if roof else {})}))
    return join(parts)


def drum(r0, r1, h, n=18, roof=None, **look) -> Mesh:
    """A round tower with a flat top."""
    return join([lathe([(r0, 0), (r1, h)], n, **look), lathe([(r1, h), (0, h + 0.01)], n, **{**look, 'win': 0, **({'mat': roof} if roof else {})})])


def cone(r, h, n=16, flat=False, **look) -> Mesh:
    return lathe([(r, 0), (0, h)], n, smooth=not flat, **{**look, 'win': 0})


def dome(r, h=None, n=20, onion=0.0, tip=0.0, **look) -> Mesh:
    """A dome `r` broad and `h` high; `onion` swells it over its foot and draws it to a point; `tip`: a spike on it, so many metres."""
    h = r if h is None else h
    t = np.linspace(0, 1, 12)
    if onion > 0:
        rr = r * (np.cos(t * np.pi / 2) ** 0.8 * (1 + onion * np.sin(np.clip(t * 2.4, 0, 1) * np.pi)))
        y = h * (t ** 0.9)
    else:
        rr, y = r * np.cos(t * np.pi / 2), h * np.sin(t * np.pi / 2)
    rr[-1] = 0
    parts = [lathe(np.stack([rr, y], 1), n, **{**look, 'win': 0})]
    if tip > 0:
        parts.append(cone(max(0.6, tip * 0.09), tip, 6, **look).moved((0, h * 0.97, 0)))
    return join(parts)


def gabled(w, h, d, rise, over=0.8, gambrel=False, roof='roof', **look) -> Mesh:
    """A house w across its gable, d long, its walls h high and its ridge `rise` over them; `gambrel`: the old Dutch roof, broken halfway."""
    x, z = w / 2, d / 2
    prof = [(-x, h), (-x * 0.62, h + rise * 0.66), (0, h + rise), (x * 0.62, h + rise * 0.66), (x, h)] if gambrel else [(-x, h), (0, h + rise), (x, h)]
    parts = [box(w, h, d, cap=False, **look)]
    r = {**look, 'mat': roof, 'win': 0}
    for s in (1, -1):
        for (ax, ay), (bx, by) in zip(prof, prof[1:]):
            m = _tri((ax * s, ay, z * s), (bx * s, by, z * s), (0, h, z * s), **look)  # the gable's wall, a fan from its middle
            parts.append(m if np.dot(m.nrm[0], (0, 0, s)) > 0 else _tri((bx * s, by, z * s), (ax * s, ay, z * s), (0, h, z * s), **look))
    for (ax, ay), (bx, by) in zip(prof, prof[1:]):
        ox, oy = (-over if ax < 0 and ay == h else 0), (-over if ay == h else 0)
        ex, ey = (over if bx > 0 and by == h else 0), (-over if by == h else 0)
        parts.append(_patch((ax + ox, ay + oy, z + over), (bx + ex, by + ey, z + over), (bx + ex, by + ey, -z - over), (ax + ox, ay + oy, -z - over), **r))
    return join(parts)


def arched(w, h, d, holes, segs=8, roof=None, **look) -> Mesh:
    """A wall w × h × d with arched openings through it: `holes` of (its middle, its breadth, its springing's height, pointed or round)."""
    parts = []
    x0 = -w / 2
    z = d / 2
    dark = {**look, 'win': 0}
    for at, broad, spring, pointed in sorted(holes):
        a, b = at - broad / 2, at + broad / 2
        parts += [box(a - x0, h, d, **look).moved(((x0 + a) / 2, 0, 0))] if a - x0 > 0.01 else []
        t = np.linspace(0, 1, segs + 1)
        px = a + broad * t
        rise = np.sqrt(np.maximum(0, 1 - (np.abs(2 * t - 1) ** (1.5 if pointed else 2.0)) ** (1.2 if pointed else 1.0))) * broad * (0.85 if pointed else 0.5)
        py = np.minimum(spring + rise, h - 0.02 * h)
        for i in range(segs):
            for s in (1, -1):
                q = [(px[i], py[i], z * s), (px[i + 1], py[i + 1], z * s), (px[i + 1], h, z * s), (px[i], h, z * s)]
                parts.append(_patch(*(q if s > 0 else [q[1], q[0], q[3], q[2]]), **look))
            parts.append(_patch((px[i + 1], py[i + 1], z), (px[i], py[i], z), (px[i], py[i], -z), (px[i + 1], py[i + 1], -z), **dark))  # its underside
        parts.append(_patch((a, 0, z), (a, 0, -z), (a, py[0], -z), (a, py[0], z), **dark))
        parts.append(_patch((b, 0, -z), (b, 0, z), (b, py[-1], z), (b, py[-1], -z), **dark))
        parts.append(_patch((a, h, z), (b, h, z), (b, h, -z), (a, h, -z), **({**dark, **({'mat': roof} if roof else {})})))
        x0 = b
    if w / 2 - x0 > 0.01:
        parts.append(box(w / 2 - x0, h, d, **look).moved(((x0 + w / 2) / 2, 0, 0)))
    return join(parts)


def arcade(w, h, d, n, share=0.62, spring=0.45, pointed=False, **look) -> Mesh:
    """A wall of `n` arches in a row."""
    bay = w / n
    return arched(w, h, d, [(-w / 2 + bay * (i + 0.5), bay * share, h * spring, pointed) for i in range(n)], **look)


def merlons(w, d, size, gap=1.0, **look) -> Mesh:
    """The teeth of a parapet round the top of a block w × d, `size` broad and high."""
    parts = []
    for along, across, turn in ((w, d, 0), (d, w, np.pi / 2)):
        n = max(2, int(along / (size * (1 + gap))))
        for s in (1, -1):
            for i in range(n):
                q = -along / 2 + along * (i + 0.5) / n
                parts.append(box(size, size, size * 0.6, **look).moved((q, 0, s * (across / 2 - size * 0.3))).moved((0, 0, 0), yaw=turn))
    return join(parts)


def ringed(m: Mesh, n: int, r: float, turn=0.0, facing=True, span=2 * np.pi) -> Mesh:
    """`n` of a piece stood in a ring (or an arc `span` round), each facing out."""
    out = []
    for i in range(n):
        a = turn + span * i / (n if span > 6.28 else max(1, n - 1))
        out.append(m.moved((np.sin(a) * r, 0, np.cos(a) * r), yaw=a if facing else 0))
    return join(out)


def tinted(m: Mesh, by: float) -> Mesh:
    m.mat[:, 1] = np.clip(m.mat[:, 1] + 127 * by, 0, 255)
    return m


def bent(m: Mesh, f) -> Mesh:
    """Its places moved by `f(pos) -> pos`, its flat faces' normals taken again."""
    m.pos = f(m.pos)
    a, b, c = (m.pos[m.tri[:, k]] for k in range(3))
    f_ = np.cross(b - a, c - a)
    n = np.zeros_like(m.pos)
    for k in range(3):
        np.add.at(n, m.tri[:, k], f_)
    ln = np.linalg.norm(n, axis=1, keepdims=True)
    keep = np.where(ln > 1e-9, n / np.maximum(ln, 1e-9), m.nrm)
    m.nrm = keep
    return m
