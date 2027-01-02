"""
The window itself (docs/creature_models/zann_window_thing.md, Phase 19b), of the pieces Tripo AI made: the frame with its gable, two casements half of
whose panes are gone, the louvred shutter, two moth-eaten curtains, sixteen sheets of one music, and the bare boards that are there when it is not.
The frame came narrower between its posts than a man with a bow needs, and with a rail across its sill where his chair stands: its posts are set
apart, and the rail pressed down into the sill. The pane is no pane: it is where the room ends, and the shader draws the dark in it.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import zann_rig as rig
from pieces import Pieces, brought, drawn, grid, smooth
from shelled import Shell

MADE = Pieces('zann', 'zann_window_thing')
TRIS = {'frame': 2500, 'case': 1040, 'shut': 760, 'curtain': 1560}
X = ((0.0, 0.168, 0.229, 0.306), (0.0, 0.198, 0.259, 0.316))  # the frame's posts set apart: from where they were made to where they stand


def frame_place(q):
    q = np.asarray(q, float)
    x = np.interp(np.abs(q[:, 0]), *X) * np.sign(q[:, 0])
    rail = smooth(0.176, 0.160, np.abs(q[:, 0])) * smooth(0.100, 0.090, q[:, 1])
    y = np.where(q[:, 1] > 0.055, 0.055 + (q[:, 1] - 0.055) * (1.0 - 0.92 * rail), q[:, 1])
    return np.stack([x, y, q[:, 2] * rig.DEEP], 1) * rig.TALL


CASE = np.array([rig.OPEN[2] - 0.004, rig.OPEN[3] - rig.SILL - 0.012, 0.95])  # a casement: across, high, and how thick it is laid


def case_place(q):
    """The left casement, shut: from its hinge to the middle of the window."""
    q = np.asarray(q, float)
    return np.stack([rig.HINGE[0] - 0.002 - (0.5 + q[:, 0] / 0.458) * CASE[0], rig.SILL + 0.006 + q[:, 1] * CASE[1], rig.HINGE[2] + q[:, 2] * CASE[2] * 1.2], 1)


SHUTTER = np.array([0.60, rig.OPEN[3] - rig.SILL + 0.02, 1.0])


def shut_place(q):
    """The shutter, shut: over the right half of the window, on its far side."""
    q = np.asarray(q, float)
    return np.stack([rig.SHUT[0] + (0.5 + q[:, 0] / 0.328) * SHUTTER[0], rig.SILL - 0.01 + q[:, 1] * SHUTTER[1], rig.SHUT[2] - 0.045 + q[:, 2] * SHUTTER[2]], 1)


def curtain_place(q):
    """The left curtain, hung straight from the rod."""
    q = np.asarray(q, float)
    a, b = rig.CURTAIN['a'], rig.CURTAIN['b']
    return np.stack([a + (0.5 + q[:, 0] / 0.412) * (b - a), rig.ROD[1] + (q[:, 1] - 0.985) * rig.CLOTH, rig.ROD[2] + q[:, 2] * 1.5], 1)


LEAF = 0.30  # metres to a sheet of music


def page_place(q):
    q = np.asarray(q, float)
    return (q - [0.0, 0.5, 0.0]) * [LEAF, LEAF, LEAF * 1.7] + [0.0, 1.0, rig.PLANE - 1.0]


BOARDS = (0.21, 0.02, 0.98)  # the front panel alone, of the two that came: from what depth, and its foot and head as made


def leaf():
    """One sheet: as curled as it came, three squares each way, its two faces meeting at the edge."""
    Q = MADE.seen('sheet')[0]
    n = 4
    g = np.linspace(-0.5, 0.5, n)
    k = np.array([[x * 0.706, 0.5 + y * 0.98] for y in g for x in g])
    from scipy.spatial import cKDTree
    z = Q[cKDTree(Q[:, :2]).query(k, k=60)[1], 2].mean(1)
    P = np.column_stack([k, z])
    inner = [i for i in range(n * n) if i % n not in (0, n - 1) and i // n not in (0, n - 1)]
    back = {i: (n * n + inner.index(i) if i in inner else i) for i in range(n * n)}
    P = np.concatenate([P + [0, 0, 0.004] * np.isin(np.arange(n * n), inner)[:, None], P[inner] - [0, 0, 0.004]])
    T = []
    for j in range(n - 1):
        for i in range(n - 1):
            a, b, c, d = j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i
            odd = (i == n - 2 and j == 0) or (i == 0 and j == n - 2)  # (at those two corners the other way across: a triangle all of edges would be the same before and behind)
            for t in (((a, b, d), (b, c, d)) if odd else ((a, b, c), (a, c, d))):
                T += [t, tuple(back[v] for v in t[::-1])]
    return page_place(P), np.array(T)


def boards():
    """The front of the bare boards as it came, taken whole (it is not flat, and cut off at any one depth it had holes): four squares by seven, seen from both sides."""
    Q = MADE.seen('boards')[0]
    Q = Q[_front(Q)]
    lo, hi, (w, h) = Q[:, :2].min(0), Q[:, :2].max(0), (5, 8)
    k = np.array([[x, y] for y in np.linspace(lo[1], hi[1], h) for x in np.linspace(lo[0], hi[0], w)])
    from scipy.spatial import cKDTree
    z = np.percentile(Q[cKDTree(Q[:, :2]).query(k, k=80)[1], 2], 80, axis=1)
    P = np.column_stack([k, z])
    T = []
    for j in range(h - 1):
        for i in range(w - 1):
            a, b, c, d = j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i
            T += [(a, b, c), (a, c, d)]
    T = np.array(T)
    return boards_place(np.concatenate([P, P - [0, 0, 0.01]])), np.concatenate([T, T[:, ::-1] + len(P)])


def boards_place(q):
    q = np.asarray(q, float)
    x0, y0, x1, y1 = rig.DARK
    k = [(x1 - x0) / 0.655, y1 - y0, 0.9]
    return (q - [0.0, 0.5, 0.273]) * k + [0.0, (y0 + y1) / 2, rig.PLANE - 0.035]


def mirrored(p, n=None):
    f = np.array([-1.0, 1.0, 1.0])
    return np.asarray(p) * f


def _thin(name, voxel, target, place, pre=None):
    """A piece closed, laid and brought down to its triangles."""
    def make():
        P, T, _ = MADE.closed(name, voxel)
        if pre is not None:
            P = pre(P)
        P, T = brought(place(P), T, target)
        return {'P': P, 'T': T}
    d = MADE.kept('laid_' + name, (voxel, target, repr(X), CASE.tolist(), SHUTTER.tolist(), rig.CLOTH, rig.WIDE, LEAF, 'v3'), make)
    return d['P'], np.asarray(d['T'], int)


def _cloud(name, place, keep=None):
    Q, N, C = MADE.seen(name)
    if keep is not None:
        on = keep(Q)
        Q, N, C = Q[on], N[on], C[on]
    e = 1e-3
    M = N / np.maximum(np.abs(place(Q + e) - place(Q)) / e, 1e-3)  # (its normals, by how it is stretched)
    return place(Q), M / np.linalg.norm(M, axis=1, keepdims=True), C, Q


def _flip(shell_P, T):
    return mirrored(shell_P), T[:, ::-1]


def _turned(cloud):
    P, N, C, Q = cloud
    return mirrored(P), mirrored(N), C, Q


def pane():
    """Two sheets back to back where the room ends, no thicker than nothing."""
    x0, y0, x1, y1 = rig.DARK
    P = np.array([[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]], float)
    front, back = P + [0, 0, rig.PLANE], P + [0, 0, rig.PLANE - 0.004]
    return np.concatenate([front, back]), np.array([[0, 1, 2], [0, 2, 3], [4, 6, 5], [4, 7, 6]])


def _front(q):
    return q[:, 2] > BOARDS[0]


def _both(cloud):
    """The boards' face laid on their back too: what the generator hid between its two panels is torn, and none of it is to be shown."""
    P, N, C, Q = cloud
    side = np.repeat([1.0, -1.0], len(P))
    out = np.concatenate([P, P - [0.0, 0.0, 0.01]]), np.concatenate([N, -N]), np.concatenate([C, C]), np.concatenate([Q, Q])
    keep = out[1][:, 2] * side > -0.2
    return tuple(v[keep] for v in out)


def _framed(p):
    """Which of the frame's own bones a point of it hangs on, so that each part of it is struck where it stands."""
    top = smooth(1.86, 1.95, p[:, 1])
    low = smooth(0.22, 0.15, p[:, 1])
    side = (1.0 - top) * (1.0 - low)
    return {'gable': top, 'sill': low, 'postL': side * (p[:, 0] > 0), 'postR': side * (p[:, 0] <= 0)}


def _hung(p, s):
    """A curtain's points on its two edges and down them."""
    x = np.abs(p[:, 0])
    a, b = rig.CURTAIN['a'], rig.CURTAIN['b']
    outer = np.clip((x - a) / (b - a), 0.0, 1.0)
    down = np.clip((rig.ROD[1] - p[:, 1]) / rig.CLOTH * rig.LINKS - 0.5, 0.0, rig.LINKS - 1.0)
    out = {}
    for e, across in (('a', 1.0 - outer), ('b', outer)):
        for k, n in enumerate(rig.chain(s, e)):
            out[n] = across * np.clip(1.0 - np.abs(down - k), 0.0, 1.0)
    return out


@lru_cache(maxsize=1)
def shells():
    out = []
    P, T = _thin('frame', 0.0052, TRIS['frame'], frame_place)
    cloud = _cloud('frame', frame_place)
    out.append(Shell('frame', P, T, cloud, _framed(cloud[0]), far=(0.46, 0.20)))
    P, T = _thin('casement', 0.0052, TRIS['case'], case_place)
    cloud = _cloud('casement', case_place)
    out.append(Shell('caseL', P, T, cloud, {'caseL': 1.0}, kin='case', far=(0.42, 0.16)))
    out.append(Shell('caseR', *_flip(P, T), _turned(cloud), {'caseR': 1.0}, kin='case', far=(0.42, 0.16)))
    P, T = _thin('shutter', 0.0052, TRIS['shut'], shut_place)
    cloud = _cloud('shutter', shut_place)
    out.append(Shell('shut', P, T, cloud, {'shut': 1.0}, far=(0.42, 0.16)))
    P, T = _thin('curtain', 0.0052, TRIS['curtain'], curtain_place)
    cloud = _cloud('curtain', curtain_place)
    out.append(Shell('curL', P, T, cloud, _hung(cloud[0], 'L'), kin='cur', far=(0.5, 0.22)))
    out.append(Shell('curR', *_flip(P, T), _turned(cloud), _hung(mirrored(cloud[0]), 'R'), kin='cur', far=(0.5, 0.22)))
    P, T = leaf()
    cloud = _cloud('sheet', page_place)
    for k in range(rig.PAGES):
        off = [0.0, 0.0, -0.05 * k]  # (each a little past the last as it is made, so that no two of them are one: the page is found by place)
        out.append(Shell(f'page{k}', P + off, T, (cloud[0] + off, *cloud[1:]), {f'page{k}': 1.0}, kin='page', far=(0.6, 0.34)))
    P, T = boards()
    cloud = _both(_cloud('boards', boards_place, keep=_front))
    out.append(Shell('boards', P, T, cloud, {'bare': 1.0}, far=(0.6, 0.35)))
    P, T = pane()
    dark = (P, np.repeat([[0.0, 0.0, 1.0], [0.0, 0.0, -1.0]], 4, 0), np.zeros((8, 3)), P)
    out.append(Shell('dark', P, T, dark, {'pane': 1.0}, far=(1.0, 1.0)))
    return out
