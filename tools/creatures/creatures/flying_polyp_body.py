"""
Standard Flying Polyp body & geometry (`flying_polyp.py`: 2.520 m tall, 0.792 m radius, 8 tendrils,
5 circular basal suction pads `pad0..4`, blind whistling siphon, and disjoint wind/vortex veils).
"""

from __future__ import annotations

from math import cos, radians, sin
import numpy as np

import tripo
import flying_polyp_kit as kit

ID = 'flying_polyp'
HEIGHT, RADIUS = 2.520, 0.792  # data/bodies.ts: blob at scale 4.5 (2.520 / 0.56 = 4.5)

_CACHE = {}


def _build_state():
    raw = tripo.Body(ID, 1.0)
    P, T, N, scales, siphon_pt = kit.closed_tripo(ID, HEIGHT, RADIUS, voxel_frac=0.011)
    _CACHE['raw'] = raw
    _CACHE['mesh'] = (P, T)
    _CACHE['nrm'] = N
    _CACHE['scales'] = scales
    _CACHE['siphon'] = siphon_pt
    _CACHE['core'], _CACHE['radii'] = kit.make_core_bones(HEIGHT, RADIUS, siphon_pt)
    _CACHE['veils'] = kit.make_veil_layout(HEIGHT, RADIUS, n_gust=8, n_vort=6)

    raw_pods = [
        # Upper-mid anterior whipping tendrils
        kit.make_pod_spec('podL0', 'mid', (0.34 * RADIUS, 0.62 * HEIGHT, 0.30 * RADIUS), (0.68, 0.14, 0.72), 1.45, 4, 0.068, 0.022, droop=0.14, sweep=0.20),
        kit.make_pod_spec('podR0', 'mid', (-0.34 * RADIUS, 0.62 * HEIGHT, 0.30 * RADIUS), (-0.68, 0.14, 0.72), 1.45, 4, 0.068, 0.022, droop=0.14, sweep=-0.20),
        # Lower-mid flanking tendrils
        kit.make_pod_spec('podL1', 'core', (0.48 * RADIUS, 0.44 * HEIGHT, 0.18 * RADIUS), (0.86, 0.05, 0.48), 1.40, 4, 0.066, 0.022, droop=0.18, sweep=0.25),
        kit.make_pod_spec('podR1', 'core', (-0.48 * RADIUS, 0.44 * HEIGHT, 0.18 * RADIUS), (-0.86, 0.05, 0.48), 1.40, 4, 0.066, 0.022, droop=0.18, sweep=-0.25),
        # Lateral tendrils
        kit.make_pod_spec('podL2', 'core', (0.52 * RADIUS, 0.48 * HEIGHT, -0.14 * RADIUS), (0.94, 0.08, -0.22), 1.32, 4, 0.060, 0.020, droop=0.20, sweep=-0.16),
        kit.make_pod_spec('podR2', 'core', (-0.52 * RADIUS, 0.48 * HEIGHT, -0.14 * RADIUS), (-0.94, 0.08, -0.22), 1.32, 4, 0.060, 0.020, droop=0.20, sweep=0.16),
        # Dorsal rear sweeping tendrils
        kit.make_pod_spec('podL3', 'mid', (0.32 * RADIUS, 0.58 * HEIGHT, -0.34 * RADIUS), (0.64, 0.16, -0.74), 1.28, 4, 0.058, 0.020, droop=0.20, sweep=-0.20),
        kit.make_pod_spec('podR3', 'mid', (-0.32 * RADIUS, 0.58 * HEIGHT, -0.34 * RADIUS), (-0.64, 0.16, -0.74), 1.28, 4, 0.058, 0.020, droop=0.20, sweep=0.20),
    ]
    _CACHE['pods'] = kit.snap_pod_specs(P, N, raw_pods, HEIGHT)
    return _CACHE


def state():
    return _CACHE if 'mesh' in _CACHE else _build_state()


def whole():
    return state()['raw']


def body():
    return state()['mesh']


def nrm():
    return state()['nrm']


def scales():
    return state()['scales']


def siphon_pt():
    return state()['siphon']


def core_bones():
    return state()['core']


def bone_radii():
    return state()['radii']


def veil_layout():
    return state()['veils']


def pod_specs():
    return state()['pods']


def pod_parts():
    return tuple(sp['part'] for sp in pod_specs())


def pod_bones():
    return [b for sp in pod_specs() for b in sp['bones']]


def pad_bones():
    return [f'pad{k}' for k in range(5)]


def veil_bones():
    vl = veil_layout()
    return ['v_hub'] + [g['name'] + c for g in vl['gusts'] for c in 'ab']


def creep_bones():
    vl = veil_layout()
    return ['v_vort'] + [v['name'] + c for v in vl['vorts'] for c in 'ab']


def weights_dense(sk):
    return kit.mass_weights(state()['raw'].P, sk, bone_radii())


def extra_meshes():
    pod_pcs, pod_caps = kit.build_pod_meshes(pod_specs(), sides=5)
    pad_pcs, pad_caps = kit.build_pad_meshes(HEIGHT, RADIUS, sides=8)
    return pod_pcs + pad_pcs, pod_caps + pad_caps
