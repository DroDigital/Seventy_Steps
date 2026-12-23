"""
Rhan-Tegoth's fur (docs/creature_models/rhan_tegoth.md, Phase 18b): "what at first appeared to be fur, but which on closer examination proved
to be a dense growth of dark, slender tentacles or sucking filaments, each tipped with a mouth suggesting the head of an asp". Each is one of
the filaments of the tuft Tripo AI made (build/rhan_tuft), laid with its root sunk in his hide and combed down and back over him from the
face, no two of one length or lean: half of them bent, half straight. A filament's root rides the hide it grows from, and its end one of four
bones of the fur's own (rhan_tegoth_rig.py `FURS`), so that the whole coat can be combed over him; what else it does is in rhan_tegoth_morphs.py.
His left is +x, he faces +z; metres.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import rhan_tegoth_arc as arc
import rhan_tegoth_pieces as pieces
import rhan_tegoth_rig as rig_
from rhan_tegoth_arc import unit
from rhan_tegoth_pieces import smooth
from rhan_tegoth_tubes import Tube

ON_GLOBE, ON_HEAD = 730, 200  # how many are looked for on each; those that would grow where something stands are left out
LINES = ([(0.129, 0.184, 0.050), (0.178, 0.511, 0.089), (0.373, 0.847, 0.206)], [(-0.002, 0.185, -0.113), (-0.038, 0.586, -0.192), (0.005, 0.994, -0.390)])
ROUND = ((0.0, 0.029), (0.5, 0.024), (0.85, 0.019), (1.0, 0.024))  # a filament's thickness from its root to its mouth
BENT, STRAIGHT = (0.0, 0.52, 1.0), (0.0, 1.0)  # its rings
SKINS = 5  # how many different ones the page holds of each kind
SHAPE = 'v1'


@lru_cache(maxsize=None)
def tube(i):
    return Tube('rhan_tuft', LINES[i], 0.05)


def scattered(n, seed):
    """`n` ways spread evenly over a ball, each a little off its place."""
    k = np.arange(n) + 0.5
    y = 1.0 - 2.0 * k / n
    a = np.pi * (1.0 + 5.0 ** 0.5) * k
    r = np.sqrt(1.0 - y * y)
    v = np.stack([r * np.cos(a), y, r * np.sin(a)], 1) + np.random.default_rng(seed).normal(0.0, 0.34 / np.sqrt(n), (n, 3)) * 2.0
    return v / np.linalg.norm(v, axis=1, keepdims=True)


def _met(P, N, middle, ways):
    """Where a way out from `middle` meets a shell (its outermost point near the way), and how the shell faces there, evened."""
    from scipy.spatial import cKDTree
    v = P - middle
    d = np.linalg.norm(v, axis=1)
    tree = cKDTree(v / d[:, None])
    near = tree.query(ways, k=24)[1]
    at = middle + ways * d[near[:, :6]].mean(1)[:, None]
    n = N[near].mean(1)
    return at, n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)


def _clear(at, long):
    """Which roots have nothing else of him standing on them."""
    from scipy.spatial import cKDTree
    import rhan_tegoth_limbs as limbs
    ok = np.ones(len(at), bool)
    for s in rig_.LIMBS:
        p, _ = rig_.chain(s)
        line = p[0] + (p[1] - p[0]) * np.linspace(-0.2, 0.8, 12)[:, None]
        ok &= cKDTree(line).query(at)[0] > 0.195
    folds = np.concatenate([pieces.gill_place(i, s, pieces.fold()[0][::9]) for i in range(3) for s in 'LR'])
    ok &= cKDTree(folds).query(at)[0] > 0.035
    roots = np.array([rig_.lock(k)[0] for k in range(rig_.LOCKS)])
    ok &= cKDTree(roots).query(at)[0] > limbs.LOCK_R[0][1] + 0.02
    return ok


@lru_cache(maxsize=1)
def strands():
    """Every filament: [(its joints from the root out, bent?, which skin, its number, 'globe' or 'head', the way its hide faces)]."""
    import mesh_ops
    out = []
    P, T = pieces.globe()
    p, n = pieces.globe_place(P, mesh_ops.normals(P, T))
    ways = scattered(ON_GLOBE, 11)
    at, nrm = _met(p, n, rig_.MIDDLE, ways)
    head_at = np.linalg.norm((at - rig_.FACE + [0.0, 0.0, 0.04]) / [0.42, 0.42, 0.42], axis=1)
    keep = _clear(at, None) & (head_at > 1.0) & (at[:, 1] > 0.66)
    rows = [(a, m, w, 'globe') for a, m, w in zip(at[keep], nrm[keep], ways[keep])]
    P, T = pieces.head()
    skull = P[:, 2] - 0.75 * (P[:, 1] - 0.55) < 0.10  # (not the proboscis)
    p, n = pieces.head_place(P, mesh_ops.normals(P, T))
    ways = scattered(ON_HEAD, 23)
    at, nrm = _met(p[skull], n[skull], rig_.FACE, ways)
    keep = _clear(at, None)
    for e, r in pieces.EYES:
        keep &= np.linalg.norm(at - pieces.head_place(np.asarray(e)), axis=1) > 1.62 * r * rig_.HEAD_K
    keep &= np.linalg.norm(at - pieces.head_place(pieces.PROB_ROOT), axis=1) > 0.235
    keep &= (np.linalg.norm((at - rig_.MIDDLE) / rig_.GLOBE, axis=1) > 0.97) & (ways[:, 1] > -0.55)
    rows += [(a, m, w, 'head') for a, m, w in zip(at[keep], nrm[keep], ways[keep])]
    rng = np.random.default_rng(3)
    for k, (a, m, w, on) in enumerate(rows):
        flow = np.array([0.55 * w[0], -0.80, -0.72 if on == 'globe' else -0.85]) if w[2] < 0.55 or on == 'head' else np.array([0.9 * w[0], -1.0, 0.0])
        flow = arc.square(flow, m) + 0.30 * rng.normal(0.0, 1.0, 3)
        flow = arc.square(flow, m)
        long = (0.37 if on == 'globe' else 0.29) * (1.0 + 0.26 * rng.uniform(-1.0, 1.0)) * (0.80 if w[2] > 0.55 and on == 'globe' else 1.0)
        flat = smooth(0.45, 0.85, abs(w[0])) if on == 'globe' else 0.0  # (on his flanks it lies down: stood out there it is seen end on, and the hide between)
        long *= 1.0 + 0.14 * flat
        root = a - 0.045 * m
        d0 = unit((0.72 - 0.30 * flat) * m + (0.66 + 0.24 * flat) * flow)
        d1 = unit((0.34 - 0.16 * flat) * m + 0.92 * flow + [0.0, -0.12, 0.0])
        mid = root + 0.52 * long * d0
        out.append((np.array([root, mid, mid + 0.48 * long * d1]), bool(k % 2 == 0), k % SKINS, k, on, m))
    return out


@lru_cache(maxsize=None)
def _low(i, bent):
    return tube(i).rung(BENT if bent else STRAIGHT, 3, tip='flat', turned=False)


def _girth(k):
    t = np.asarray(ROUND)
    thick = 1.0 + 0.16 * np.sin(2.6 * k)
    return lambda u: thick * np.interp(u, t[:, 0], t[:, 1])


def _laid(row, bent, which=None):
    joints, _, skin, k, _, m = row
    if not bent:
        joints = joints[[0, 2]]
    way = joints[-1] - joints[0]
    return tube(skin % 2).lay(joints, _girth(k), which, twist=72.0 * skin, up=arc.square(m, unit(way)))


def meshes(share=1.0, wide=1.0, straight=False):
    """Every filament, few points: [(name, points, triangles, what it is a copy of)]; a `share` of them, `wide` times as thick, all of them
    `straight` for the farther levels."""
    out = []
    for row in strands():
        joints, bent, skin, k, _, _ = row
        if share < 1.0 and (0.618034 * k) % 1.0 >= share:
            continue
        b = bent and not straight
        i, t = _low(skin % 2, b)
        p = _laid(row, b, i)
        if wide != 1.0:
            line = joints[[0, 2]]
            d = unit(line[1] - line[0])
            on = line[0] + ((p - line[0]) @ d)[:, None] * d
            p = on + wide * (p - on)
        out.append((f'fur{k}', p, t, f'fur{"b" if b else "s"}{skin}'))
    return out


def places(name_points):
    """How far along its filament each point is: {name: places}, for points handed in as {name: points}."""
    lines = {f'fur{row[3]}': row[0] for row in strands()}
    out = {}
    for name, p in name_points.items():
        j = lines[name]
        d = j[2] - j[0]
        out[name] = np.clip((p - j[0]) @ d / (d @ d), 0.0, 1.0)
    return out
