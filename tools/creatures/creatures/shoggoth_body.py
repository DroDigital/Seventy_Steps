"""
Standard Shoggoth body geometry, bone weight field, pseudopods, and surface cache (`shoggoth.py`, 2.94 m).
Generated with Tripo AI (`s13-shoggoth-a1-20261217`), voxel-closed to seal texture seams, and rigged with
6 extruded-at-rest pseudopods (`podL0..L2`, `podR0..R2`) stowed smoothly inside the protoplasmic mound at rest.
"""

from __future__ import annotations

import numpy as np

import tripo
import shoggoth_kit as sk_kit

ID = 'shoggoth'
HEIGHT, RADIUS = 2.94, 1.512
MAW_R = 0.42
MAW_HINT = (0.0, 0.44, 0.88)

BONE_RADII = {
    'core': (0.68, 2.2),
    'belly': (0.58, 1.8),
    'crown': (0.54, 1.6),
    'skirtF': (0.48, 1.3),
    'skirtB': (0.48, 1.3),
    'skirtL': (0.48, 1.3),
    'skirtR': (0.48, 1.3),
    'flankL': (0.48, 1.3),
    'flankR': (0.48, 1.3),
}

POD_SPECS = [
    sk_kit.make_pod_spec('podL0', 'flankL', (0.72, 1.66, 0.72), (0.52, 0.18, 0.83), 1.42, 5, 0.14, 0.055, droop=0.18, sweep=0.10),
    sk_kit.make_pod_spec('podL1', 'flankL', (0.98, 1.12, 0.24), (0.86, -0.06, 0.50), 1.46, 5, 0.15, 0.055, droop=0.22, sweep=-0.10),
    sk_kit.make_pod_spec('podL2', 'flankL', (0.84, 1.38, -0.62), (0.70, 0.10, -0.71), 1.42, 5, 0.14, 0.055, droop=0.20, sweep=0.10),
    sk_kit.make_pod_spec('podR0', 'flankR', (-0.72, 1.66, 0.72), (-0.52, 0.18, 0.83), 1.42, 5, 0.14, 0.055, droop=0.18, sweep=-0.10),
    sk_kit.make_pod_spec('podR1', 'flankR', (-0.98, 1.12, 0.24), (-0.86, -0.06, 0.50), 1.46, 5, 0.15, 0.055, droop=0.22, sweep=0.10),
    sk_kit.make_pod_spec('podR2', 'flankR', (-0.84, 1.38, -0.62), (-0.70, 0.10, -0.71), 1.42, 5, 0.14, 0.055, droop=0.20, sweep=-0.10),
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
        P, T, scales, mc = sk_kit.closed_tripo(ID, HEIGHT, radius_cap=RADIUS * 0.99, voxel_frac=0.0085, maw_at=MAW_HINT, maw_r=MAW_R / HEIGHT)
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
