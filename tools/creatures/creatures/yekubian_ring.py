"""
What stands round the Yekubian's head (docs/creature_models/yekubian.md, Phase 18a): "a ring of flexible red spikes around its neck", and the
fringe of its "cilia-fringed head". Tripo AI gave a spike three times as something flat, so both are laid from the straight ringed tentacle it
made for the Venusian man-lizard (build/eryx_tentacle; the sheets have the tasks): fourteen times, long and thin, bending back from the root,
and four small ones on each of the twelve bones about the disc's rim, no two alike. The page paints them (yekubian_paint.py). Its left is +x,
it faces +z; metres.
"""

from __future__ import annotations

import hashlib
import os
from math import cos, pi, sin

import numpy as np

import yekubian_rig as rig_
from yekubian_body import WORK

SPIKES, CILS = rig_.SPIKES, rig_.CILS
STRANDS = 4  # cilia a bone
SPIKE_R = ((0.0, 0.033), (0.12, 0.029), (0.55, 0.019), (0.85, 0.011), (1.0, 0.005))  # a spike's thickness along it: share of its length, radius
CIL_R = ((0.0, 0.0125), (0.5, 0.0085), (1.0, 0.0030))
SPIKE_TRIS, CIL_TRIS = 26, 8
SHAPE = 'v2'
_TUBE, _KEPT, _DENSE = [], {}, []


def tube():
    if not _TUBE:
        import tube_dress
        _TUBE.append(tube_dress.Tube('eryx_tentacle', 1.0, light=1600, thick_root=True))
    return _TUBE[0]


def strand(j, i):
    """One of a bone's cilia: its joints from the rim out, its own length and lean."""
    n = STRANDS * j + i
    w = 2 * pi * (j + (i + 0.5) / STRANDS) / CILS + 0.030 * sin(5.3 * n)
    p, out, ahead = rig_.rim(w)
    along = np.array([-sin(w), 0.0, 0.0]) + cos(w) * np.cross(ahead, [1.0, 0.0, 0.0])
    long = 0.205 * (1.0 + 0.20 * sin(2.4 * n + 0.6) + 0.10 * sin(7.7 * n))
    lean = 0.16 * sin(3.7 * n + 1.1)
    d0 = 0.86 * out + 0.42 * ahead + 0.5 * lean * along
    d1 = 0.70 * out + 0.70 * ahead + lean * along
    root = p - 0.022 * out
    mid = root + 0.5 * long * d0 / np.linalg.norm(d0)
    return np.array([root, mid, mid + 0.5 * long * d1 / np.linalg.norm(d1)])


def _girth(table):
    t = np.asarray(table)
    return lambda u: np.interp(u, t[:, 0], t[:, 1])


def _dressed(joints, girth, k):
    """The tentacle laid along a line: points, triangles, each point's place along it (0 the root), its place as generated."""
    return tube().dress(joints, _girth(girth), twist=137.0 * k, flip=bool(k % 2))


def dense():
    """Every spike and strand at a working density: [(name, points, triangles, places along it, places as generated)]."""
    if not _DENSE:
        for k in range(SPIKES):
            _DENSE.append((f'spk{k}', *_dressed(rig_.spike(k), SPIKE_R, k)))
        for j in range(CILS):
            for i in range(STRANDS):
                _DENSE.append((f'cil{j}.{i}', *_dressed(strand(j, i), CIL_R, STRANDS * j + i)))
    return _DENSE


def meshes():
    """Each collapsed to its few triangles: [(name, points, triangles)]; kept beside the body."""
    if not _KEPT:
        lines = [np.round(np.asarray(rig_.spike(k)), 4).tolist() for k in range(SPIKES)] + [np.round(strand(j, i), 4).tolist() for j in range(CILS) for i in range(STRANDS)]
        key = hashlib.sha1(repr((SHAPE, SPIKE_R, CIL_R, SPIKE_TRIS, CIL_TRIS, lines)).encode()).hexdigest()[:10]
        path = os.path.join(WORK, f'ring_{key}.npz')
        if not os.path.exists(path):
            import gug_reduce
            out = {}
            for name, P, T, _, _ in dense():
                out['P' + name], out['T' + name] = gug_reduce.collapsed(P, np.asarray(T, int), SPIKE_TRIS if name[0] == 's' else CIL_TRIS)
            np.savez(path, **out)
        d = np.load(path)
        _KEPT.update({k[1:]: (d[k], np.asarray(d['T' + k[1:]], int)) for k in d.files if k[0] == 'P'})
    return [(name, *_KEPT[name]) for name, *_ in dense()]


def shares(name, t):
    """What carries points of a spike or a strand by their place along it: {bone: share}."""
    if name[0] == 'c':
        return {name.split('.')[0]: np.ones(len(t))}
    k = name[3:]
    u = np.clip((np.asarray(t, float) - 0.34) / 0.32, 0.0, 1.0)
    u = u * u * (3 - 2 * u)
    return {f'spk{k}': 1.0 - u, f'spt{k}': u}
