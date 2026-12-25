"""
Shub-Niggurath's pieces joined (docs/creature_models/shub_niggurath.md, Phase 20b): the mass, eight legs, four ropes, seven mouths, two horns and
a dozen hanging roots, each a shell of its own already brought down to its share of the triangles (shub_niggurath_pieces.py) and stood where
shub_niggurath_rig.py has it, handed to build.py whole. What is laid more than once is one piece on the page too (`twins`). Each farther level of
detail is the same pieces brought down further, and reads the page of the first. Here too is what bones carry each point of a piece.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import shub_niggurath_pieces as pieces
import shub_niggurath_rig as rig_
from shub_niggurath_pieces import smooth


def _steps(x, names, blend=0.4):
    """Down a chain: what each joint carries at `x` (0 its root, one a joint)."""
    x = np.clip(x, 0.0, len(names))
    out, left = {}, np.ones(len(x))
    for i, n in enumerate(names):
        over = smooth(i + 1 - blend, i + 1 + blend, x) if i < len(names) - 1 else np.zeros(len(x))
        out[n] = left * (1.0 - over)
        left = left * over
    return out


def mass_shares(p):
    """What carries the mass, by where a point was generated: the lobe it is on, the three masses between the lobes; the underside its own."""
    p = np.asarray(p, float)
    y = p[:, 1]
    d = np.stack([np.linalg.norm(p - np.array(c), axis=1) / r for c, r in rig_.LOBES], 1)
    near = np.exp(-((d / 0.62) ** 2))
    near /= near.sum(1, keepdims=True)
    out_ = smooth(0.55, 1.0, d.min(1)) * smooth(1.75, 1.15, d.min(1))
    lobe = out_ * smooth(0.30, 0.42, y)
    under = smooth(0.42, 0.30, y)
    out = {n: near[:, i] * lobe for i, n in enumerate(rig_.LOBE)}
    left = 1.0 - lobe
    womb = under * smooth(0.27, 0.15, y)
    knots = np.stack([np.exp(-((np.linalg.norm(p - np.array(c), axis=1) / (0.8 * r)) ** 2)) for c, r in rig_.YOUNG], 1) * (under * (1.0 - womb))[:, None]
    knots /= np.maximum(1.0, knots.sum(1, keepdims=True))
    for i, n in enumerate(rig_.KNOT):
        out[n] = knots[:, i] * left
    out['womb'] = womb * left
    out['belly'] = np.clip(under - womb - knots.sum(1), 0.0, 1.0) * left
    rest = (1.0 - np.maximum(under, womb)) * left
    hi, lo = smooth(0.62, 0.78, y), smooth(0.52, 0.40, y)
    out['top'], out['low'] = rest * hi, rest * lo * (1.0 - hi)
    out['mid'] = rest - out['top'] - out['low']
    return out


def leg_shares(k, p):
    y = np.asarray(p, float)[:, 1]
    cuts = [rig_.CUTS[c][1] for c in ('a', 'b', 'c', 'd', 'hoof')] + [0.0]
    return _steps(np.interp(-y, [-c for c in cuts], range(6)), rig_.leg_bones(k), 0.34)


def rope_shares(names, p):
    t = (pieces.ROPE_TOP - np.asarray(p, float)[:, 1]) / (pieces.ROPE_TOP - 0.022)
    return _steps(t * len(names), names, 0.5)


def mouth_shares(k, p):
    """The upper lip, the jaw with its teeth and tongue, the beard that swings under it; the rim is her own hide."""
    p = np.asarray(p, float)
    base, jaw, lip, chin = rig_.mouth_bones(k)
    free = smooth(0.075, 0.20, p[:, 2])
    cut = 0.545 - 0.10 * smooth(0.10, 0.35, p[:, 2])
    lower = smooth(cut + 0.05, cut - 0.05, p[:, 1]) * free
    beard = smooth(0.34, 0.14, p[:, 1]) * lower
    upper = smooth(0.62, 0.74, p[:, 1]) * smooth(0.12, 0.28, p[:, 2]) * (1.0 - lower)
    return {base: 1.0 - lower - upper, jaw: lower - beard, chin: beard, lip: upper}


def horn_shares(s, p):
    p = np.asarray(p, float)
    line = rig_.HORN_LINE
    best, x = np.full(len(p), np.inf), np.zeros(len(p))
    for i in range(len(line) - 1):
        d = line[i + 1] - line[i]
        t = np.clip((p - line[i]) @ d / (d @ d), 0.0, 1.0)
        off = np.linalg.norm(p - line[i] - t[:, None] * d, axis=1) + (9.0 if i > 1 else 0.0) * (p[:, 1] < 0.30)  # (its tip hangs over its own foot)
        x = np.where(off < best, i + t, x)
        best = np.minimum(best, off)
    out = _steps(x, rig_.horn_bones(s), 0.5)
    foot = smooth(0.20, 0.02, p[:, 1]) * smooth(0.9, 0.3, x)
    out = {b: v * (1.0 - foot) for b, v in out.items()}
    out['top'] = foot
    return out


# -- the shells ----------------------------------------------------------------------------------------------------------------------------------


def laid():
    """Every shell: (name, kind, where a point of it stands, what carries it)."""
    out = [('mass', 'mass', rig_.mass_place, mass_shares)]
    out += [(f'leg{k}', 'leg', lambda p, k=k: rig_.leg_place(k, p), lambda p, k=k: leg_shares(k, p)) for k in range(rig_.LEGS)]
    out += [(f'rope{k}', 'rope', lambda p, k=k: rig_.rope_place(k, p), lambda p, k=k: rope_shares(rig_.rope_bones(k), p)) for k in range(rig_.ROPES)]
    out += [(f'mouth{k}', 'mouth', lambda p, k=k: rig_.mouth_place(k, p), lambda p, k=k: mouth_shares(k, p)) for k in range(len(rig_.MOUTHS))]
    out += [('horn' + s, 'horn', lambda p, s=s: rig_.horn_place(s, p), lambda p, s=s: horn_shares(s, p)) for s in 'LR']
    return out + [(f'hang{k}', 'root', lambda p, k=k: rig_.root_place(k, p), lambda p, k=k: rope_shares(rig_.root_bones(k), p)) for k in range(rig_.ROOTS)]


def _out(P, T):
    """Whether a shell's faces look out of it."""
    c = P.mean(0)
    return np.einsum('nk,nk->n', P[T[:, 0]] - c, np.cross(P[T[:, 1]] - c, P[T[:, 2]] - c)).sum() > 0


@lru_cache(maxsize=3)
def meshes(level=0):
    """Every shell where it stands: [(name, points, triangles, its kind, its points as generated)]."""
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


def twins(points, tris):
    """For each triangle, the one whose place on the page it takes (itself, if it has its own), and which of its corners each corner is."""
    shells = meshes()
    _, T, _ = _joined()
    assert len(T) == len(tris) and (T == tris).all(), 'the builder kept the triangles in their order'
    first, at, start = {}, 0, []
    for _, _, t, kind, _ in shells:
        start.append(at)
        first.setdefault(kind, len(start) - 1)
        at += len(t)
    which, corner = np.arange(len(tris)), np.tile(np.arange(3), (len(tris), 1))
    for k, (_, _, t, kind, _) in enumerate(shells):
        one = first[kind]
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
    for _, _, t, kind, raw in near:
        if kind not in page:
            p, f = pieces.mesh(kind, level)
            own = corner_uv[start:start + len(t)]
            page[kind] = (f, mesh_ops.uvs_by_chart(raw, t, own, p, f))
        start += len(t)
    uv = [page[kind][1] if (t == page[kind][0]).all() else page[kind][1][:, ::-1] for _, _, t, kind, _ in far]
    return P, T, np.concatenate(uv)


def dense(names):
    """Points of every shell with what carries them: [(points, weights)] in the shells' order."""
    out = []
    for name, kind, place, shares in laid():
        raw = pieces.mesh(kind, 0)[0]
        if kind != 'mass':
            raw = np.concatenate([raw, pieces.whole('rope' if kind == 'root' else kind)[0][::23]])
        w = np.zeros((len(raw), len(names)), np.float32)
        for bone, share in shares(raw).items():
            w[:, names.index(bone)] += share
        out.append((place(raw), w))
    return out
