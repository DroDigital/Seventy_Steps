"""
What the sea has hung on Cthulhu (docs/creature_models/cthulhu.md; the picture drawn for him, which the author chose for its "overgrown
details"): ragged curtains of weed and slough rooted in lines along his shoulders, his arms and his back. Each is a sheet laid down from its
line, over the hide where the hide is under it and plumb where it is not, torn into teeth, no two of a length; seen from both sides. What lies
on him goes with his skin; what hangs has a bone of its own, which cthulhu_pose.py keeps plumb and late. The right side's are the left's
mirrored. Lines are in the download's own size (cthulhu_source.py). Left +x, ahead +z; metres.
"""

from __future__ import annotations

import numpy as np

import cthulhu_body as made_by
import cthulhu_flesh as flesh
import cthulhu_source as source
import one_skin
import own_charts
import tripo_field

LINES = {  # each curtain: the line it is rooted in, how long it is at each of the line's points (metres), its cells across, and its bones, each at a share of the line
    'cape': (((0.222, 0.770, -0.075), (0.172, 0.830, -0.125), (0.110, 0.868, -0.190), (0.045, 0.880, -0.235)), (8.5, 11.5, 10.0, 7.0), 9, (0.45,)),
    'back': (((0.150, 0.610, -0.165), (0.105, 0.590, -0.235), (0.035, 0.560, -0.285)), (8.0, 10.5, 9.0), 7, (0.55,)),
    'arm': (((0.218, 0.720, -0.055), (0.258, 0.640, -0.062), (0.292, 0.575, -0.066)), (4.0, 5.6, 6.4), 7, (0.55,)),
    'fore': (((0.305, 0.575, -0.060), (0.350, 0.465, -0.010), (0.383, 0.385, 0.075)), (6.6, 5.4, 3.0), 9, (0.22, 0.78)),
    'brow': (((0.120, 0.815, 0.045), (0.185, 0.770, 0.060), (0.238, 0.700, 0.050)), (2.0, 3.4, 2.6), 6, (0.55,)),
}
OFF = 0.17  # metres a curtain lies off the hide
ROOT = 0.22  # and how far its line is sunk in it
STEP = 0.3
ROWS = (0.0, 0.30, 0.62)  # shares of its length: the rows that are whole; from the last each cell is a tooth
FREE = (0.35, 1.30)  # metres off the hide from where it hangs of itself, and where it does so wholly


def names(s):
    return [f'weed{s}{k}{i}' for k in LINES for i in range(len(LINES[k][3]))]


def _noise(k, seed):
    return np.modf(np.abs(np.sin(np.asarray(k, float) * 12.9898 + seed * 78.233)) * 43758.5453)[0]


def _on_line(kind, t):
    """Points along a curtain's line, `t` from 0 to 1, and its length there."""
    line, long, *_ = LINES[kind]
    line = np.array(line)
    run = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
    run /= run[-1]
    return source.grown(np.stack([np.interp(t, run, line[:, i]) for i in range(3)], 1)), np.interp(t, run, long)


def _skin():
    from scipy.spatial import cKDTree
    P, N, _ = flesh._trunk()
    return cKDTree(P), P, N


def _laid(kind):
    """A curtain's points: down each of its columns from the line, by the rows and then to the end of its tooth; [(columns, rows, 3)]."""
    tree, P, N = _skin()
    cells = LINES[kind][2]
    seed = float(sorted(LINES).index(kind)) + 1.7
    t = np.linspace(0.0, 1.0, 2 * cells + 1)  # (each cell's two edges and its middle, where its tooth ends)
    q, long = _on_line(kind, t)
    long = long * (0.72 + 0.56 * _noise(np.arange(len(t)), seed))
    i = tree.query(q)[1]
    at = P[i] - ROOT * N[i]
    n = int(np.ceil(long.max() / STEP))
    path = [at.copy()]
    here = P[i] + OFF * N[i]
    for _ in range(n):
        here = here + [0.0, -STEP, 0.0]
        for _ in range(2):  # out of the hide again where it stands out below
            j = tree.query(here)[1]
            deep = ((here - P[j]) * N[j]).sum(1)
            near = np.linalg.norm(here - P[j], axis=1) < 1.4
            out = N[j] * [1.0, 0.15, 1.0]
            here = here + np.where(near & (deep < OFF), OFF - deep, 0.0)[:, None] * out
        path.append(here.copy())
    path = np.array(path)
    run = np.arange(n + 1) * STEP
    along = lambda c, s: np.array([np.interp(s, run, path[:, c, k]) for k in range(3)])  # noqa: E731
    rows = np.array([[along(c, share * long[c]) for share in (*ROWS, 1.0)] for c in range(len(t))])
    return [rows, long, t]


def left(kind):
    """A left curtain: points, triangles (its outer side), each point's place on the page (metres), and how it is held: bones, blends."""
    rows, long, t = one_skin.kept(source.ID, 'weed_' + kind, ('v1', LINES[kind], OFF, ROOT, STEP, ROWS, flesh.SHAPE, sorted(source.EYES.items())), lambda: _laid(kind))
    cells = LINES[kind][2]
    seed = float(sorted(LINES).index(kind)) + 1.7
    edge = np.arange(0, 2 * cells + 1, 2)
    P, place, down = [], [], []
    wide = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(rows[edge, 0], axis=0), axis=1))])
    for r, share in enumerate(ROWS):
        P += list(rows[edge, r])
        place += [(x, share * long[c]) for x, c in zip(wide, edge)]
        down += [share] * len(edge)
    T = []
    n = len(edge)
    for r in range(len(ROWS) - 1):
        for c in range(cells):
            a, b = r * n + c, r * n + c + 1
            T += [(a, a + n, b), (b, a + n, b + n)]
    for c in range(cells):  # the teeth, and beside every other a thin one of its own
        a, b = (len(ROWS) - 1) * n + c, (len(ROWS) - 1) * n + c + 1
        P.append(rows[2 * c + 1, 3])
        place.append((0.5 * (wide[c] + wide[c + 1]), long[2 * c + 1]))
        down.append(1.0)
        if _noise(c, seed + 3.0) > 0.16:
            T.append((a, len(P) - 1, b))
    P, T = np.array(P), np.array(T)
    held = _held(kind, P, np.array(down), np.array(place)[:, 0] / wide[-1])
    face = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]).sum(0)
    out = P.mean(0) - source.grown((0.0, 0.62, -0.05))
    if kind in ('arm', 'fore', 'brow'):
        out = np.array([1.0, 0.0, 0.0])
    if face @ out < 0:
        T = T[:, ::-1]
    return P, T, own_charts.relaxed(P, T, np.array(place)), held


def _held(kind, P, down, share):
    """[(bone, weight)...] of each point: the body's own by its place where it lies on it (None), or its root's bone and its own hanging one."""
    names_, *_ = _hosts(P)
    off = flesh.off_body(P)
    hang = np.clip((off - FREE[0]) / (FREE[1] - FREE[0]), 0.0, 1.0) * np.clip(down / 0.35, 0.0, 1.0)
    if kind in ('arm', 'fore', 'brow'):  # (these fall clear of him from their roots on)
        hang = np.maximum(hang, np.clip(down / 0.55, 0.0, 1.0))
    bones = LINES[kind][3]
    out = []
    root = _root(kind)
    for i in range(len(P)):
        own = 0 if len(bones) == 1 else int(share[i] > 0.5 * (bones[0] + bones[1]))
        weed = f'weedL{kind}{own}'
        if hang[i] < 0.03:
            out.append((None, []))
        elif hang[i] > 0.97:
            out.append((weed, []))
        else:
            out.append((weed, [(root, 1.0 - hang[i]), (weed, hang[i])]))
    return out


def _hosts(P):
    """The body's bone that holds each point most."""
    shares = made_by.flesh_shares(P)
    names_ = list(shares)
    return [names_[k] for k in np.stack([shares[b] for b in names_], 1).argmax(1)], shares


def _root(kind):
    """The bone a curtain's line is rooted in."""
    q, _ = _on_line(kind, np.linspace(0.0, 1.0, 9))
    tree, P, _ = _skin()
    names_, _ = _hosts(P[tree.query(q)[1]])
    return max(set(names_), key=names_.count)


def joints(s='L'):
    """{bone: (its joint, its end, the bone it hangs from)}."""
    out = {}
    tree, P, _ = _skin()
    for kind, (_, _, _, at) in LINES.items():
        for i, t in enumerate(at):
            q, long = _on_line(kind, np.array([t]))
            q = P[tree.query(q)[1]][0]
            host, _ = _hosts(q[None])
            m = np.array([1.0 if s == 'L' else -1.0, 1.0, 1.0])
            host = host[0] if s == 'L' else host[0][:-1] + 'R' if host[0].endswith('L') else host[0]
            out[f'weed{s}{kind}{i}'] = (q * m, (q + [0.0, -float(long[0]), 0.0]) * m, host)
    return out


def other(bone, s):
    """The bone of the same name on side `s`."""
    if bone is None or s == 'L':
        return bone
    if bone.startswith('weedL'):
        return 'weedR' + bone[5:]
    return bone[:-1] + 'R' if bone.endswith('L') else bone


def pieces():
    """Each curtain's outer side and its inner, left and right; the page is the left's outer."""
    out = []
    for kind in LINES:
        P, T, place, held = left(kind)
        first = len(out)
        for s in 'LR':
            p = P if s == 'L' else P * [-1.0, 1.0, 1.0]
            for inner in (False, True):
                t = T if (s == 'L') != inner else T[:, ::-1]
                bones = [other(b, s) for b, _ in held]
                blend = [[(other(b, s), w) for b, w in two] for _, two in held]
                mine = len(out) == first
                out.append({'kind': 'weed', 'points': p, 'tris': t, 'bones': bones, 'blend': blend, 'uv': place[t], 'like': None if mine else first, 'turned': (s == 'L') == inner})
    return out
