"""
Azathoth's pieces joined (docs/creature_models/azathoth.md, Phase 20d): the sprawl and the smaller one tipped on it, four domes, eight mouths and
twelve ropes, each a shell of its own already brought down to its share of the triangles (azathoth_pieces.py) and laid where azathoth_rig.py has
it, handed to build.py whole. What is laid more than once is one piece on the page too (`twins`). Each farther level of detail is the same pieces
brought down further, and reads the page of the first. Here too is what bones carry each point of a piece. (The way of shub_niggurath_whole.py.)
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import azathoth_pieces as pieces
import azathoth_rig as rig_
from azathoth_pieces import smooth


def _near(p, at, wide):
    """How much of a point each of the places `at` has, across the piece as generated: shares that make one."""
    d = np.linalg.norm(p[:, None, [0, 2]] - np.asarray(at)[None][:, :, [0, 2]], axis=2) / wide
    w = np.exp(-d * d)
    return w / np.maximum(w.sum(1, keepdims=True), 1e-12), d.min(1)


def base_shares(p):
    """The lobe or the stretch of the edge a point is on; the middle, and what lies on the floor, is the body's own."""
    p = np.asarray(p, float)
    names = rig_.LOBE + rig_.RIM
    w, _ = _near(p, rig_.lobes(), 0.30)
    r = np.hypot(p[:, 0], p[:, 2])
    own = np.clip(smooth(0.42, 0.20, r) + 0.8 * smooth(0.10, 0.03, p[:, 1]) * smooth(1.7, 1.4, r), 0.0, 1.0)
    out = {n: w[:, i] * (1.0 - own) for i, n in enumerate(names)}
    out['core'] = own
    return out


def crown_shares(p):
    p = np.asarray(p, float)
    w, d = _near(p, rig_.knobs(), 0.40)
    r = np.hypot(p[:, 0], p[:, 2])
    lobe = smooth(0.12, 0.34, p[:, 1]) * smooth(0.42, 0.66, r) * smooth(2.4, 1.3, d)
    out = {n: w[:, i] * lobe for i, n in enumerate(rig_.KNOB)}
    out['crown'] = 1.0 - lobe
    return out


def dome_shares(k, p):
    y = np.asarray(p, float)[:, 1]
    ball = smooth(0.12, 0.34, y)
    return {f'dome_{k}': ball, rig_.DOMES[k][3]: 1.0 - ball}


def mouth_shares(k, p):
    """The upper lip, the lower, the throat that swallows; the folds behind are the mouth's own."""
    p = np.asarray(p, float)
    base, lip, jaw, throat = rig_.mouth_bones(k)
    x, y, z = p.T
    inside = smooth(1.0, 0.72, np.hypot(x / 0.24, (y - 0.52) / 0.30)) * smooth(0.30, 0.10, z)
    free = smooth(0.0, 0.22, z) * (1.0 - inside)
    top = smooth(0.42, 0.62, y)
    return {base: 1.0 - inside - free, throat: inside, lip: free * top, jaw: free * (1.0 - top)}


def rope_shares(k, p, blend=0.5):
    names = rig_.rope_bones(k)
    x = np.clip((pieces.ROPE_TOP - np.asarray(p, float)[:, 1]) / (pieces.ROPE_TOP - pieces.ROPE_FOOT) * len(names), 0.0, len(names))
    out, left = {}, np.ones(len(x))
    for i, n in enumerate(names):
        over = smooth(i + 1 - blend, i + 1 + blend, x) if i < len(names) - 1 else np.zeros(len(x))
        out[n] = left * (1.0 - over)
        left = left * over
    return out


def laid():
    """Every shell: (name, kind, where a point of it lies, what carries it)."""
    out = [('sprawl', 'mass', rig_.base_place, base_shares), ('crown', 'mass', rig_.crown_place, crown_shares)]
    out += [(f'dome_{k}', 'dome', lambda p, k=k: rig_.dome_place(k, p), lambda p, k=k: dome_shares(k, p)) for k in range(len(rig_.DOMES))]
    out += [(f'mouth_{k}', 'mouth', lambda p, k=k: rig_.mouth_place(k, p), lambda p, k=k: mouth_shares(k, p)) for k in range(len(rig_.MOUTHS))]
    return out + [(f'rope{k}', 'rope', lambda p, k=k: rig_.rope_place(k, p), lambda p, k=k: rope_shares(k, p)) for k in range(rig_.ROPES)]


def _out(P, T):
    """Whether a shell's faces look out of it."""
    c = P.mean(0)
    return np.einsum('nk,nk->n', P[T[:, 0]] - c, np.cross(P[T[:, 1]] - c, P[T[:, 2]] - c)).sum() > 0


@lru_cache(maxsize=3)
def meshes(level=0):
    """Every shell where it lies: [(name, points, triangles, its kind, its points as generated)]."""
    out = []
    for name, kind, place, _ in laid():
        raw, T = pieces.mesh(kind, level)
        P = place(raw)
        out.append((name, P, T if _out(P, T) else T[:, ::-1], kind, raw))
    return out


def _joined(level=0):
    shells = meshes(level)
    n = np.cumsum([0] + [len(s[1]) for s in shells])
    return np.concatenate([s[1] for s in shells]), np.concatenate([s[2] + k for s, k in zip(shells, n)]), n


@lru_cache(maxsize=1)
def body():
    """The mesh build.py takes: the shells joined, their points set so that its smoothing gives them back as they are."""
    import hypnos_body
    P, T, _ = _joined()
    return hypnos_body.sharpened(P, T), T


def few(_target):
    P, T, _ = _joined()
    return P, T


def told(points, level=0):
    """Which shell each point is of, and its number there."""
    from scipy.spatial import cKDTree
    P, _, n = _joined(level)
    at = cKDTree(P).query(points)[1]
    of = np.searchsorted(n, at, side='right') - 1
    return of, at - n[of]


def _page_of(name, kind):
    """Whose place on the page a shell takes: the first of its kind's, but the crown, a squeezed mass that is the most looked at of him, has its own."""
    return name if name == 'crown' else kind


def twins(points, tris):
    """For each triangle, the one whose place on the page it takes (itself, if it has its own), and which of its corners each corner is."""
    shells = meshes()
    _, T, _ = _joined()
    assert len(T) == len(tris) and (T == tris).all(), 'the builder kept the triangles in their order'
    first, at, start = {}, 0, []
    for name, _, t, kind, _ in shells:
        start.append(at)
        first.setdefault(_page_of(name, kind), len(start) - 1)
        at += len(t)
    which, corner = np.arange(len(tris)), np.tile(np.arange(3), (len(tris), 1))
    for k, (name, _, t, kind, _) in enumerate(shells):
        one = first[_page_of(name, kind)]
        on = slice(start[k], start[k] + len(t))
        which[on] = start[one] + np.arange(len(t))
        if not (t == shells[one][2]).all():
            corner[on] = [2, 1, 0]
    return which, corner


def lighter(level, points, tris, corner_uv, _target):
    """A farther level: each piece brought down further, its corners' places on the page found on the first level's."""
    import mesh_ops
    near, far = meshes(), meshes(level)
    P, T, _ = _joined(level)
    start, page = 0, {}
    for name, _, t, kind, raw in near:
        whose = _page_of(name, kind)
        if whose not in page:
            p, f = pieces.mesh(kind, level)
            f = f if (t == pieces.mesh(kind, 0)[1]).all() else f[:, ::-1]  # (as the near one is wound)
            page[whose] = (f, mesh_ops.uvs_by_chart(raw, t, corner_uv[start:start + len(t)], p, f))
        start += len(t)
    uv = []
    for name, _, t, kind, _ in far:
        f, own = page[_page_of(name, kind)]
        uv.append(own if (t == f).all() else own[:, ::-1])
    return P, T, np.concatenate(uv)


def dense(names):
    """Points of every shell with what carries them: [(points, weights)] in the shells' order."""
    out = []
    for name, kind, place, shares in laid():
        raw = pieces.mesh(kind, 0)[0]
        raw = np.concatenate([raw, pieces.whole(kind)[0][::23]])
        w = np.zeros((len(raw), len(names)), np.float32)
        for bone, share in shares(raw).items():
            w[:, names.index(bone)] += share
        out.append((place(raw), w))
    return out
