"""
The pieces Nasht and Kaman-Thah are made of (docs/creature_models/nasht_kaman_thah.md, Phase 21c), each generated with Tripo AI (the sheet has the
tasks), brought unrigged by tripo_body.py and here made ready, each in its own man's frame (priests_plan.py):

  n, k          the two men. Tripo ran their sleeves into their robes, Nasht's beard into his breast and their shins into the hollow of the skirts, stopped
                the skirts at the shin and gave Kaman-Thah a friar's cowl: the arms and the beard are parted along the grooves it cut there, the skirts let
                down to the ground and hollowed, the cowl pared off his back, the skull closed under the crown
  nfeet, kfeet  their bare feet, as generated, on shins that go up into the robe
  crown         the pshent, laid twice: the cap and the bulb of the first take (its clean back half, before and behind: a strap lay down its front, and a
                plaster head was under it), the high back of the cap off the second (its curl was a splinter, and is left out)

What takes long is kept in build/nasht, under a name made of what it was made from.
"""

from __future__ import annotations

import hashlib
import os
from functools import lru_cache

import numpy as np

import region_skin as rs
import tripo
import tripo_field as tf

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(os.path.dirname(HERE), 'build', 'nasht')
HIGH = {'n': 1.80, 'k': 1.76}  # how tall each is, bareheaded
TRIS = {'n': (1950, 985, 455), 'k': (1950, 985, 455), 'nfeet': (170, 84, 40), 'kfeet': (170, 84, 40), 'crown': (380, 181, 80)}
VOXEL, FAR = 0.0045, 0.030
SHAPE = 'v2'

DROP = {'n': (0.115, 0.158, 0.66), 'k': (0.086, 0.133, 0.58)}  # how far the hem is let down; where Tripo stopped it; from how high the cloth gives
HOLLOW, THICK = 0.235, 0.022  # the skirts are hollow so high from the ground, and so thick
GROOVES = {  # where a sleeve lies against the robe: (height, across behind, along behind, across before, along before), the right side's looked at mirrored
    'n': ((0.66, 0.200, 0.00, 0.200, 0.06), (0.745, 0.201, 0.00, 0.199, 0.06), (0.775, 0.199, 0.00, 0.185, 0.06), (0.80, 0.194, 0.00, 0.184, 0.06), (0.90, 0.176, -0.05, 0.178, 0.045), (0.98, 0.163, -0.04, 0.166, 0.035), (1.06, 0.158, -0.06, 0.166, 0.040),
          (1.15, 0.155, -0.07, 0.165, 0.030), (1.27, 0.158, -0.07, 0.172, 0.030)),
    'k': ((0.66, 0.284, -0.02, 0.284, 0.04), (0.755, 0.279, -0.02, 0.272, 0.04), (0.80, 0.257, -0.02, 0.258, 0.04), (0.86, 0.238, -0.03, 0.248, 0.040), (0.92, 0.222, -0.05, 0.243, 0.040), (1.00, 0.200, -0.06, 0.232, 0.035),
          (1.15, 0.180, -0.08, 0.215, 0.045), (1.26, 0.186, -0.08, 0.220, 0.050)),
}
ARMPIT = {'n': 1.265, 'k': 1.235}
SOFT, SOFT_FAR = {'n': 1.0, 'k': 1.35}, 3.5  # how much a cut field is smoothed, in voxels, and how far from its surface it is told
PART = 0.0070  # half as wide as what lies together is parted
BEARD = {  # behind his beard: (height, how far ahead), and half its breadth: parted from his breast from its tip to under his chin
    'n': (((1.26, 0.128), (1.30, 0.124), (1.36, 0.108), (1.42, 0.092), (1.48, 0.070), (1.520, 0.052)), 0.088),
    'k': (((1.44, 0.118), (1.47, 0.112), (1.500, 0.098)), 0.100),
}
SKULL = {'n': 1.752, 'k': 1.714}  # the head goes no higher: the crown is on it


def kept(name, key, make):
    """What `make` gives (a dict of arrays), made once."""
    tag = hashlib.sha1(repr((name, SHAPE, key)).encode()).hexdigest()[:12]
    path = os.path.join(WORK, f'{name}_{tag}.npz')
    if not os.path.exists(path):
        np.savez(path, **make())
    d = np.load(path)
    return {k: d[k] for k in d.files}


# -- as generated ------------------------------------------------------------------------------------------------------------------------


@lru_cache(maxsize=None)
def made(name):
    """A piece as generated: its points, triangles and texture (tripo.Body), a man as tall as he is."""
    if name == 'n':
        return tripo.Body('nasht', HIGH['n'])
    if name in ('crown', 'panel'):
        return tripo.Body({'crown': 'pshent1', 'panel': 'pshent2'}[name], 1.0)
    b = tripo.Body('kaman', HIGH['k'])  # (Tripo made him twice over, side by side: the one on its right is taken)
    on = b.P[b.T].mean(1)[:, 0] < 0.0
    used, local = np.unique(b.T[on], return_inverse=True)
    b.P, b.T, b.UV = b.P[used], local.reshape(-1, 3), b.UV[on]
    b.P[:, 0] -= (b.P[:, 0].min() + b.P[:, 0].max()) / 2
    return b


def field(name, points, far=FAR):
    """How far each point is outside a piece as generated (less than nought inside it), measured no farther than `far`."""
    key = 0.5 * VOXEL * (0.6 if name in ('crown', 'panel') else 1.0)
    d = kept(f'closed_{name}', key, lambda: dict(zip(('Q', 'S', 'N'), tf.closed(*made(name).welded(), key))))
    return tf.signed(d['Q'], d['N'], points, far)


def cells(lo, hi, step):
    n = tuple(np.ceil((np.asarray(hi) - lo) / step).astype(int) + 1)
    return n, tf.grid(np.asarray(lo, float), n, step)


# -- a man -------------------------------------------------------------------------------------------------------------------------------


def plane(m, p, s):
    """How far each point is out past the groove between the robe and the `s` arm (less than nought: the robe's side of it)."""
    high = np.array(GROOVES[m], float)
    y, z = p[:, 1], p[:, 2]
    xb, zb, xf, zf = (np.interp(y, high[:, 0], high[:, k]) for k in (1, 2, 3, 4))
    return p[:, 0] * (1.0 if s == 'L' else -1.0) - (xb + (xf - xb) * np.clip((z - zb) / (zf - zb), -1.0, 2.0))


def as_made(m, p):
    """Where on the man as generated a place on him as built was (his skirts let down)."""
    drop, hem, high = DROP[m]
    q = np.array(p, float)
    y = q[:, 1]
    t = np.clip((high - y) / (high - (hem - drop)), 0.0, 1.0)
    q[:, 1] = y + drop * t * t * (3 - 2 * t)
    return q


def _whole_cloth(f, soft, step=VOXEL):
    """The field with what is thinner than a voxel or two let go: threads across a cut, pinholes, crumbs, bubbles shut in."""
    from scipy.ndimage import gaussian_filter, label
    f = gaussian_filter(np.clip(f, -SOFT_FAR * step, SOFT_FAR * step), soft)
    for sign in (1.0, -1.0):  # (first the crumbs, then the bubbles)
        marks, _ = label(f * sign < 0.0)
        largest = np.bincount(marks.ravel())[1:].argmax() + 1
        f = np.where((f * sign < 0.0) & (marks != largest), sign * 0.05 * step, f)
    return f.astype(np.float32)


def _hollowed(f, floor, high):
    """The skirts hollowed from below up to `high`: at each height, what lies within their outline by more than the cloth's thickness is taken out
    (Tripo's own hollow, and the shins in it, with it)."""
    from scipy.ndimage import binary_closing, binary_fill_holes, binary_opening, distance_transform_edt, gaussian_filter
    out = f.copy()
    for j in range(int((high + 0.03 - floor) / VOXEL) + 1):
        y = floor + j * VOXEL
        full = binary_fill_holes(binary_opening(binary_closing(f[:, j] < 0.0, iterations=3), iterations=3))
        deep = distance_transform_edt(full) - distance_transform_edt(~full)
        solid = -gaussian_filter(deep, 1.5) * VOXEL
        hung = np.maximum(solid, -np.maximum(THICK + solid, y - high))
        t = np.clip((high - y) / 0.03, 0.0, 1.0)  # (below its top the outline alone, a little smoothed; above, the cloth as it was)
        near = np.abs(f[:, j]) < 2.0 * VOXEL
        out[:, j] = np.where(solid < -THICK, hung, np.where(near, f[:, j] * (1.0 - t) + solid * t, np.where(t > 0.0, solid, f[:, j])))
    return out


def _cowl(p):
    """Kaman-Thah's back without the cowl: how far each point is outside it (above his shoulder blades it goes in toward the nape)."""
    y, z = p[:, 1], p[:, 2]
    line = np.interp(y, [1.16, 1.30, 1.38, 1.44, 1.475, 1.50, 1.62], [-0.170, -0.158, -0.132, -0.100, -0.082, -0.072, -0.066])
    return line - z


def _man(m):
    import sdf
    b = made(m)
    lo, hi = b.P.min(0) - 0.02, b.P.max(0) + 0.02
    lo[1], hi[1] = -0.02, SKULL[m] + 0.02
    n, g = cells(lo, hi, VOXEL)
    src = as_made(m, g)
    f = tf.filled(field(m, src), n, FAR).astype(np.float32)
    x, y, z = g.T
    drop, hem, _ = DROP[m]
    f = _hollowed(f.reshape(n), lo[1], HOLLOW).reshape(-1)
    f = np.maximum(f, (hem - drop) - y)  # (his feet, and what hung below: a piece of their own)
    # the arms parted from the robe, and the beard from the breast
    for s in 'LR':
        f = np.maximum(f, -np.maximum(np.abs(plane(m, g, s)) - PART, np.maximum(y - ARMPIT[m], 0.70 - y)))
    line, half = BEARD[m]
    up, ahead = np.array(line).T
    f = np.maximum(f, -np.maximum(np.abs(z - np.interp(y, up, ahead)) - PART, np.maximum(np.abs(x) - half, np.maximum(y - up[-1], up[0] - 0.03 - y))))
    if m == 'k':
        nape = (y > 1.15) & (np.abs(x) < 0.30)
        f[nape] = np.maximum(f[nape], _cowl(g[nape]))
    f = np.maximum(f, y - SKULL[m])
    P, Q = sdf.surface_nets(_whole_cloth(f.reshape(n), SOFT[m]), lo, VOXEL)
    return dict(zip(('P', 'Q'), tf.largest(P, Q)))


def _shells(P, F, least):
    """The shells of a mesh with at least so many faces (crumbs of a cut let go)."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    e = np.concatenate([F[:, [k, (k + 1) % F.shape[1]]] for k in range(F.shape[1])])
    label = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(P), len(P))), directed=False)[1]
    count = np.bincount(label[F[:, 0]], minlength=label.max() + 1)
    keep = count[label[F[:, 0]]] >= least
    used, local = np.unique(F[keep], return_inverse=True)
    return P[used], local.reshape(-1, F.shape[1])


SHIN = 0.25  # how high the bare shins go up in the robe: past what the hem ever shows, and short of where a knee would push through it


def _feet(m):
    """His bare feet as generated, each on a plain shin that goes up into the robe."""
    import sdf
    from priests_plan import J
    b = made(m)
    lo, hi = np.array([b.P[:, 0].min(), -0.015, -0.20]), np.array([b.P[:, 0].max(), SHIN + 0.05, 0.22])
    n, g = cells(lo, hi, VOXEL)
    y = g[:, 1]
    cut = {'n': 0.112, 'k': 0.076}[m]
    f = np.maximum(tf.filled(field(m, g), n, FAR), y - cut)
    for s in (1.0, -1.0):
        ankle, knee = (np.array(J[m][k]) * [s, 1.0, 1.0] for k in ('ankle', 'knee'))
        d = knee - ankle
        a, c = ankle + d * ((cut - 0.022 - ankle[1]) / d[1]), ankle + d * ((SHIN - ankle[1]) / d[1])
        t = np.clip((g - a) @ (c - a) / ((c - a) @ (c - a)), 0.0, 1.0)
        f = np.minimum(f, np.linalg.norm(g - a - t[:, None] * (c - a), axis=1) - (0.036 - 0.004 * t))
    P, Q = sdf.surface_nets(f.reshape(n).astype(np.float32), lo, VOXEL)
    return dict(zip(('P', 'Q'), _shells(P, Q, 300)))


# -- the crown ---------------------------------------------------------------------------------------------------------------------------

SIZE = np.array([0.690, 0.610, 0.750])  # how the first take is stretched to sit on a man's brow
BRIM, MID = 0.302, -0.020  # its brim's height and its middle, as generated
WALL = 0.010  # how thick the cap is at its brim
PANEL = {'low': 0.405, 'size': (0.50, 0.50, 0.62), 'foot': (0.0, 0.120, -0.117), 'lean': -3.0}  # the cap's high back: where it is cut off the second take, how
# large it is, where its foot stands in the crown, how it leans
STEP = 0.0030


def _flat():
    """The second take's high back laid square: its middle at its foot, and the way across it, up it and out of it (as generated)."""
    P = made('panel').P
    on = P[(P[:, 1] > 0.45) & (P[:, 1] < 0.90) & ((P[:, 0] - 0.10) * 0.72 - (P[:, 2] + 0.10) * 0.70 > 0.13)]
    mid = on.mean(0)
    out = np.linalg.svd(on - mid, full_matrices=False)[2][2]  # (the way it is thinnest)
    out = out * np.sign(out @ np.array([0.7, 0.0, -0.7]))
    up = np.array([0.0, 1.0, 0.0]) - out * out[1]
    up /= np.linalg.norm(up)
    across = np.cross(up, -out)
    foot = mid + up * ((PANEL['low'] - mid[1]) / up[1])
    return foot, np.stack([across, up, -out])  # (rows: x across, y up, z ahead)


def panel_place(p):
    """Where on the second take a place on the crown's high back was."""
    foot, axes = _flat()
    a = np.radians(PANEL['lean'])
    q = np.asarray(p, float) - PANEL['foot']
    q = np.stack([q[:, 0], q[:, 1] * np.cos(a) + q[:, 2] * np.sin(a), -q[:, 1] * np.sin(a) + q[:, 2] * np.cos(a)], 1)
    return foot + (q / PANEL['size']) @ axes


def cap_place(p):
    """Where on the first take a place on the cap or the bulb was: always its back half."""
    q = np.asarray(p, float) / SIZE
    return np.stack([q[:, 0], q[:, 1] + BRIM, MID - np.abs(q[:, 2])], 1)


def _crown():
    import sdf
    lo, hi = np.array([-0.16, -0.012, -0.20]), np.array([0.16, 0.46, 0.27])
    n, g = cells(lo, hi, STEP)
    y = g[:, 1]
    cap = tf.filled(field('crown', cap_place(g), 0.05), n, 0.05) * float(SIZE.min())
    inner = np.maximum(cap + WALL, y - 0.055)  # (open below, over his skull)
    cap = np.maximum(np.maximum(cap, -y), -inner)
    foot, axes = _flat()
    q = panel_place(g)
    high = np.maximum(field('panel', q, 0.04), PANEL['low'] - 0.004 - q[:, 1])
    high = np.maximum(high, np.abs((q - foot) @ axes[2]) - 0.06) * 0.50 - 0.0012
    f = np.minimum(cap, high)
    P, Q = sdf.surface_nets(_whole_cloth(f.reshape(n), 1.0, STEP), lo, STEP)
    return dict(zip(('P', 'Q'), _shells(P, Q, 400)))


_WHOLE = {'n': lambda: _man('n'), 'k': lambda: _man('k'), 'nfeet': lambda: _feet('n'), 'kfeet': lambda: _feet('k'), 'crown': _crown}


def _way(name):
    if name == 'crown':
        return tuple(SIZE), BRIM, MID, WALL, repr(PANEL), STEP, 'v4'
    m = name[0]
    if name.endswith('feet'):
        return HIGH[m], SHIN, VOXEL
    return HIGH[m], VOXEL, DROP[m], HOLLOW, THICK, GROOVES[m], ARMPIT[m], PART, BEARD[m], SKULL[m], 'cowl 1', 'hollow 3', 'cloth 2', SOFT[m], SOFT_FAR


@lru_cache(maxsize=None)
def whole(name):
    """A piece made ready, before it is brought down: points, quads."""
    d = kept(f'whole_{name}', _way(name), _WHOLE[name])
    return d['P'], d['Q']


# -- brought down ------------------------------------------------------------------------------------------------------------------------


def _centres(name):
    """Where a man keeps more of his triangles, and where fewer: [(about where, how much more, share(points))]."""
    if name not in ('n', 'k'):
        return ()
    from priests_plan import J
    j = J[name]
    head = np.array(j['head'])
    out = [(head + [0.0, 0.05, 0.12], 2.1, lambda p: rs.smooth(head[1] - 0.10, head[1] - 0.05, p[:, 1]) * rs.smooth(-0.02, 0.06, p[:, 2]))]
    for s, x in (('L', 1.0), ('R', -1.0)):
        at = np.array(j['knuckle']) * [x, 1.0, 1.0]
        out.append((at, 1.6, lambda p, s=s: rs.smooth(-0.002, 0.004, plane(name, p, s)) * rs.smooth(0.90, 0.84, p[:, 1]) * (p[:, 1] > 0.64)))
    return out


def _low(name):
    import gug_reduce
    import mesh_ops
    P, Q = whole(name)
    T = np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]])
    if len(T) > 60000:
        P, T = mesh_ops.decimate(P, T, 60000)
    out = {}
    for level, target in enumerate(TRIS[name]):
        own = [(np.asarray(at, float), more, share(P)) for at, more, share in _centres(name)]
        P, T = gug_reduce.collapsed(P, T, target, own)
        out[f'P{level}'], out[f'T{level}'] = P, T
    return out


@lru_cache(maxsize=None)
def low(name, level=0):
    """The piece at a level of detail, in its own frame: points, triangles."""
    d = kept(f'low_{name}', (_way(name), TRIS[name], 'c3'), lambda: _low(name))
    return d[f'P{level}'], np.asarray(d[f'T{level}'], int)
