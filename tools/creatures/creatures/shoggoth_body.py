"""
Standard Shoggoth body geometry, skin weights, surface-snapped 3D eye-pustules, recessed inner throat,
and gradually extruding pseudopods (`shoggoth.py`, 2.94 m).
"""

from __future__ import annotations

import numpy as np

import shoggoth_kit as sk_kit
import tripo

ID = 'shoggoth'
HEIGHT, RADIUS = 2.94, 1.512
MAW_R = 0.42
MAW_HINT = (0.0, 0.44, 0.88)

CORE_BONES = {
    'core': ('root', (0.0, 0.90, 0.0), (0.0, 1.85, 0.0)),
    'belly': ('core', (0.0, 0.25, 0.0), (0.0, 1.05, 0.0)),
    'crown': ('core', (0.0, 1.85, 0.0), (0.0, 2.86, 0.0)),
    'skirtF': ('belly', (0.0, 0.35, 0.45), (0.0, 0.15, 1.25)),
    'skirtB': ('belly', (0.0, 0.35, -0.45), (0.0, 0.15, -1.25)),
    'skirtL': ('belly', (0.45, 0.35, 0.0), (1.25, 0.15, 0.0)),
    'skirtR': ('belly', (-0.45, 0.35, 0.0), (-1.25, 0.15, 0.0)),
    'flankL': ('core', (0.42, 1.32, 0.10), (1.02, 1.42, 0.20)),
    'flankR': ('core', (-0.42, 1.32, 0.10), (-1.02, 1.42, 0.20)),
}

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

_RAW_POD_SPECS = [
    sk_kit.make_pod_spec('podL0', 'flankL', (0.72, 1.66, 0.72), (0.52, 0.18, 0.83), 1.42, 5, 0.14, 0.055, droop=0.18, sweep=0.10),
    sk_kit.make_pod_spec('podL1', 'flankL', (0.98, 1.12, 0.24), (0.86, -0.06, 0.50), 1.46, 5, 0.15, 0.055, droop=0.22, sweep=-0.10),
    sk_kit.make_pod_spec('podL2', 'flankL', (0.84, 1.38, -0.62), (0.70, 0.10, -0.71), 1.42, 5, 0.14, 0.055, droop=0.20, sweep=0.10),
    sk_kit.make_pod_spec('podR0', 'flankR', (-0.72, 1.66, 0.72), (-0.52, 0.18, 0.83), 1.42, 5, 0.14, 0.055, droop=0.18, sweep=-0.10),
    sk_kit.make_pod_spec('podR1', 'flankR', (-0.98, 1.12, 0.24), (-0.86, -0.06, 0.50), 1.46, 5, 0.15, 0.055, droop=0.22, sweep=0.10),
    sk_kit.make_pod_spec('podR2', 'flankR', (-0.84, 1.38, -0.62), (-0.70, 0.10, -0.71), 1.42, 5, 0.14, 0.055, droop=0.20, sweep=-0.10),
]

# 16 well-spaced 3D eye-pustules avoiding `maw` and pod roots
_RAW_EYE_SPOTS = np.array([
    (-0.28, 1.98, 0.76, 1.25),
    (0.34, 1.88, 0.80, 1.20),
    (0.04, 2.34, 0.54, 1.15),
    (-0.38, 2.44, 0.36, 0.95),
    (0.40, 2.38, 0.40, 0.98),
    (-0.02, 2.50, 0.12, 0.92),
    (-0.62, 2.04, 0.44, 0.95),
    (0.64, 2.02, 0.46, 0.95),
    (-0.68, 1.28, 0.78, 0.98),
    (0.70, 1.26, 0.78, 0.98),
    (-0.56, 0.74, 0.96, 0.90),
    (0.52, 0.76, 0.98, 0.90),
    (0.88, 1.82, -0.28, 0.92),
    (-0.88, 1.84, -0.28, 0.92),
    (0.42, 1.92, -0.74, 0.95),
    (-0.44, 1.88, -0.76, 0.95),
], float)
EYE_RADIUS = 0.125

_CACHE = {}
_RAW = []


def raw():
    if not _RAW:
        _RAW.append(tripo.Body(ID, 1.0))
    return _RAW[0]


def closed():
    if 'body' not in _CACHE:
        P, T, N, scales, mc = sk_kit.closed_tripo(ID, HEIGHT, radius_cap=RADIUS * 0.99, voxel_frac=0.0085, maw_at=MAW_HINT)
        _CACHE['body'] = (P, T, N, scales, mc)
    return _CACHE['body']


def maw_center():
    return closed()[4]


def scales():
    return closed()[3]


def pod_specs():
    if 'pod_specs' not in _CACHE:
        P, _, N, _, _ = closed()
        _CACHE['pod_specs'] = sk_kit.snap_pod_specs(P, N, _RAW_POD_SPECS, HEIGHT)
    return _CACHE['pod_specs']


def eye_specs():
    if 'eye_specs' not in _CACHE:
        P, _, N, _, _ = closed()
        mass_heads = {k: np.asarray(v[1], float) for k, v in CORE_BONES.items()}
        _CACHE['eye_specs'] = sk_kit.snap_eye_specs(P, N, _RAW_EYE_SPOTS, EYE_RADIUS, HEIGHT, mass_heads)
    return _CACHE['eye_specs']


POD_SPECS = pod_specs()
EYE_SPECS = eye_specs()
POD_PARTS = tuple(p['part'] for p in POD_SPECS)
POD_BONES = [b for p in POD_SPECS for b in p['bones']]
EYE_BONES = [sp['name'] for sp in EYE_SPECS]
MAW_BONES = ['mawBase', 'mawLipU', 'mawLipD', 'mawLipL', 'mawLipR', 'mawThroat']


def extra_meshes():
    if 'extras' not in _CACHE:
        pod_pcs, pod_caps = sk_kit.build_pod_meshes(POD_SPECS, sides=5)
        eye_pcs, eye_caps = sk_kit.build_eye_meshes(EYE_SPECS, HEIGHT, sides=5, rings=2)
        throat_pc, throat_cap, _ = sk_kit.build_maw_throat(maw_center(), MAW_R, HEIGHT, sides=8)
        _CACHE['extras'] = (pod_pcs + eye_pcs + [throat_pc], pod_caps, eye_caps + [throat_cap])
    return _CACHE['extras']


class Whole:
    def __init__(self):
        P_mound, *_ = closed()
        pieces, _, _ = extra_meshes()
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
