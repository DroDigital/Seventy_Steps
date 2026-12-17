"""
Elder Shoggoth (`shoggoth_boss.py`, 6.30 m colossus) body geometry, skin weights, 24 surface-snapped 3D
eye-pustules, concealed inner `mawThroat`, and 12 gradually extruding pseudopods.
"""

from __future__ import annotations

import numpy as np

import shoggoth_kit as sk_kit
import tripo

ID = 'shoggoth_boss'
HEIGHT, RADIUS = 6.30, 3.24
MAW_R = 1.02
MAW_HINT = (0.0, 0.43, 0.88)

CORE_BONES = {
    'core': ('root', (0.0, 1.9, 0.0), (0.0, 4.1, 0.0)),
    'belly': ('core', (0.0, 0.5, 0.0), (0.0, 2.2, 0.0)),
    'chest': ('core', (0.0, 3.6, 0.0), (0.0, 5.0, 0.0)),
    'crown': ('chest', (0.0, 5.0, 0.0), (0.0, 6.2, 0.0)),
    'crestL': ('chest', (0.65, 4.2, 0.25), (1.45, 4.8, 0.45)),
    'crestR': ('chest', (-0.65, 4.2, 0.25), (-1.45, 4.8, 0.45)),
    'flankFL': ('core', (0.85, 2.5, 1.15), (2.05, 2.6, 1.65)),
    'flankFR': ('core', (-0.85, 2.5, 1.15), (-2.05, 2.6, 1.65)),
    'flankL': ('core', (1.05, 2.4, -0.15), (2.35, 2.4, -0.15)),
    'flankR': ('core', (-1.05, 2.4, -0.15), (-2.35, 2.4, -0.15)),
    'skirtF': ('belly', (0.0, 0.7, 1.0), (0.0, 0.25, 2.8)),
    'skirtB': ('belly', (0.0, 0.7, -1.0), (0.0, 0.25, -2.8)),
    'skirtL': ('belly', (1.0, 0.7, 0.0), (2.8, 0.25, 0.0)),
    'skirtR': ('belly', (-1.0, 0.7, 0.0), (-2.8, 0.25, 0.0)),
}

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

_RAW_POD_SPECS = [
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

# 24 well-spaced 3D eye-pustules avoiding `maw` and pod roots
_RAW_EYE_SPOTS = np.array([
    (-0.58, 4.18, 1.58, 1.25),
    (0.62, 3.95, 1.64, 1.20),
    (0.06, 4.92, 1.15, 1.18),
    (-0.75, 5.18, 0.88, 1.00),
    (0.78, 5.05, 0.92, 1.02),
    (0.02, 5.38, 0.52, 0.98),
    (-1.35, 3.85, 1.05, 0.95),
    (1.38, 3.82, 1.02, 0.95),
    (-0.22, 3.82, 1.98, 1.05),
    (0.30, 4.38, 1.60, 0.98),
    (-1.18, 2.42, 1.95, 0.95),
    (1.20, 2.38, 1.92, 0.95),
    (-0.62, 1.38, 2.35, 0.92),
    (0.64, 1.35, 2.32, 0.92),
    (0.04, 1.12, 2.58, 0.90),
    (-1.82, 4.15, -0.25, 0.92),
    (1.85, 4.10, -0.22, 0.92),
    (-1.75, 1.48, 0.72, 0.88),
    (1.78, 1.45, 0.70, 0.88),
    (-1.05, 3.88, -1.35, 0.92),
    (1.08, 3.92, -1.32, 0.92),
    (-0.35, 4.65, -1.32, 0.95),
    (0.38, 4.72, -1.28, 0.95),
    (-0.08, 2.65, -1.98, 0.90),
], float)
EYE_RADIUS = 0.21

_CACHE = {}
_RAW = []


def raw():
    if not _RAW:
        _RAW.append(tripo.Body(ID, 1.0))
    return _RAW[0]


def closed():
    if 'body' not in _CACHE:
        P, T, N, scales, mc = sk_kit.closed_tripo(ID, HEIGHT, radius_cap=RADIUS * 0.99, voxel_frac=0.0055, maw_at=MAW_HINT)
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
        pod_pcs, pod_caps = sk_kit.build_pod_meshes(POD_SPECS, sides=6)
        eye_pcs, eye_caps = sk_kit.build_eye_meshes(EYE_SPECS, HEIGHT, sides=6, rings=2)
        throat_pc, throat_cap, _ = sk_kit.build_maw_throat(maw_center(), MAW_R, HEIGHT, sides=10)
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
