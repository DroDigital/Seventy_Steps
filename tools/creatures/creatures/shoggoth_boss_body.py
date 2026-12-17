"""
Elder Shoggoth (`shoggoth_boss.py`, 6.30 m tall, 3.24 m radius) body geometry, skin weights, and 12 pseudopods.
Generated with Tripo AI (`s13-shoggoth_boss-b1-20261217`), voxel-closed and rigged with `podL0..L5` and `podR0..R5`.
"""

from __future__ import annotations

import numpy as np

import tripo
import shoggoth_kit as sk_kit

ID = 'shoggoth_boss'
HEIGHT, RADIUS = 6.30, 3.24
MAW_R = 1.02
MAW_HINT = (0.0, 0.43, 0.88)

BONE_RADII = {
    'core': (1.40, 2.4),
    'belly': (1.25, 2.0),
    'chest': (1.15, 1.8),
    'crown': (1.05, 1.6),
    'crestL': (0.95, 1.3),
    'crestR': (0.95, 1.3),
    'flankFL': (1.00, 1.4),
    'flankFR': (1.00, 1.4),
    'flankL': (1.05, 1.4),
    'flankR': (1.05, 1.4),
    'skirtF': (1.05, 1.3),
    'skirtB': (1.05, 1.3),
    'skirtL': (1.05, 1.3),
    'skirtR': (1.05, 1.3),
}

POD_SPECS = [
    sk_kit.make_pod_spec('podL0', 'crestL', (1.15, 4.35, 1.35), (0.45, 0.25, 0.85), 3.0, 6, 0.27, 0.10, droop=0.18, sweep=0.10),
    sk_kit.make_pod_spec('podL1', 'flankFL', (1.58, 3.25, 1.65), (0.56, 0.10, 0.82), 3.1, 6, 0.28, 0.10, droop=0.20, sweep=-0.10),
    sk_kit.make_pod_spec('podL2', 'flankFL', (1.82, 1.92, 1.55), (0.68, -0.06, 0.72), 3.0, 6, 0.29, 0.10, droop=0.20, sweep=0.10),
    sk_kit.make_pod_spec('podL3', 'flankL', (2.05, 3.55, 0.25), (0.92, 0.12, 0.36), 3.1, 6, 0.28, 0.10, droop=0.22, sweep=0.10),
    sk_kit.make_pod_spec('podL4', 'flankL', (2.18, 2.02, -0.35), (0.94, -0.05, -0.32), 3.0, 6, 0.29, 0.10, droop=0.22, sweep=-0.10),
    sk_kit.make_pod_spec('podL5', 'flankL', (1.72, 2.85, -1.52), (0.70, 0.10, -0.71), 2.9, 6, 0.27, 0.10, droop=0.20, sweep=0.10),
    sk_kit.make_pod_spec('podR0', 'crestR', (-1.15, 4.35, 1.35), (-0.45, 0.25, 0.85), 3.0, 6, 0.27, 0.10, droop=0.18, sweep=-0.10),
    sk_kit.make_pod_spec('podR1', 'flankFR', (-1.58, 3.25, 1.65), (-0.56, 0.10, 0.82), 3.1, 6, 0.28, 0.10, droop=0.20, sweep=0.10),
    sk_kit.make_pod_spec('podR2', 'flankFR', (-1.82, 1.92, 1.55), (-0.68, -0.06, 0.72), 3.0, 6, 0.29, 0.10, droop=0.20, sweep=-0.10),
    sk_kit.make_pod_spec('podR3', 'flankR', (-2.05, 3.55, 0.25), (-0.92, 0.12, 0.36), 3.1, 6, 0.28, 0.10, droop=0.22, sweep=-0.10),
    sk_kit.make_pod_spec('podR4', 'flankR', (-2.18, 2.02, -0.35), (-0.94, -0.05, -0.32), 3.0, 6, 0.29, 0.10, droop=0.22, sweep=0.10),
    sk_kit.make_pod_spec('podR5', 'flankR', (-1.72, 2.85, -1.52), (-0.70, 0.10, -0.71), 2.9, 6, 0.27, 0.10, droop=0.20, sweep=-0.10),
]

POD_PARTS = tuple(p['part'] for p in POD_SPECS)
POD_BONES = [b for p in POD_SPECS for b in p['bones']]
MAW_BONES = ['mawBase', 'mawLipU', 'mawLipD', 'mawLipL', 'mawLipR']

_CACHE = {}
_RAW = []


def raw():
    if not _RAW:
        _RAW.append(tripo.Body(ID, 1.0))
    return _RAW[0]


def closed():
    if 'body' not in _CACHE:
        P, T, scales, mc = sk_kit.closed_tripo(ID, HEIGHT, radius_cap=RADIUS * 0.99, voxel_frac=0.0055, maw_at=MAW_HINT, maw_r=MAW_R / HEIGHT)
        _CACHE['body'] = (P, T, scales, mc)
    return _CACHE['body']


def maw_center():
    return closed()[3]


def scales():
    return closed()[2]


def pod_meshes():
    if 'pods' not in _CACHE:
        _CACHE['pods'] = sk_kit.build_pod_meshes(POD_SPECS, sides=6)
    return _CACHE['pods']


class Whole:
    def __init__(self):
        P_mound, *_ = closed()
        pieces, _ = pod_meshes()
        self.P = np.concatenate([P_mound] + [pc['points'] for pc in pieces])
        self.n_mound = len(P_mound)
        self.pieces = pieces


_WHOLE = []


def whole():
    if not _WHOLE:
        _WHOLE.append(Whole())
    return _WHOLE[0]


def body():
    P_mound, T_mound, *_ = closed()
    return P_mound, T_mound


def weights_dense(sk):
    w = whole()
    mc = maw_center()
    mound_w = sk_kit.mass_and_maw_weights(w.P[:w.n_mound], sk, BONE_RADII, mc, MAW_R)
    rows = [mound_w]
    for pc in w.pieces:
        pw = np.zeros((len(pc['points']), len(sk.names)), float)
        for i, (bone, bl) in enumerate(zip(pc['bones'], pc['blend'])):
            if bl and len(bl) == 2:
                pw[i, sk.index(bl[0][0])] = bl[0][1]
                pw[i, sk.index(bl[1][0])] = bl[1][1]
            else:
                pw[i, sk.index(bone)] = 1.0
        rows.append(pw)
    return np.concatenate(rows)
