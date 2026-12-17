"""
Swarm of Flying Polyps boss body & geometry (`flying_polyp_boss.py`: 5.840 m tall hard ceiling,
2.000 m radius, 14 tendrils `podL0..6` / `podR0..6`, 5 circular basal suction pads `pad0..4`,
blind whistling siphon, and disjoint wind/vortex veils).
"""

from __future__ import annotations

import flying_polyp_kit as kit
import tripo

ID = 'flying_polyp_boss'
HEIGHT, RADIUS = 5.840, 2.000  # hard <= 5.84 m ceiling under the 6.0 m basalt vault

_CACHE = {}


def _build_state():
    raw = tripo.Body(ID, 1.0)
    P, T, N, scales, siphon_pt = kit.closed_tripo(ID, HEIGHT, RADIUS, voxel_frac=0.0085)
    _CACHE['raw'] = raw
    _CACHE['mesh'] = (P, T)
    _CACHE['nrm'] = N
    _CACHE['scales'] = scales
    _CACHE['siphon'] = siphon_pt
    _CACHE['core'], _CACHE['radii'] = kit.make_core_bones(HEIGHT, RADIUS, siphon_pt)
    _CACHE['veils'] = kit.make_veil_layout(HEIGHT, RADIUS, n_gust=10, n_vort=6)

    # 14 gradually extruding spectral-dark tendrils distributed cleanly over upper/mid/flank tiers
    raw_pods = [
        kit.make_pod_spec('podL0', 'mid', (0.34 * RADIUS, 0.66 * HEIGHT, 0.34 * RADIUS), (0.65, 0.10, 0.75), 3.30, 4, 0.15, 0.045, droop=0.14, sweep=0.18),
        kit.make_pod_spec('podR0', 'mid', (-0.34 * RADIUS, 0.66 * HEIGHT, 0.34 * RADIUS), (-0.65, 0.10, 0.75), 3.30, 4, 0.15, 0.045, droop=0.14, sweep=-0.18),
        kit.make_pod_spec('podL1', 'mid', (0.50 * RADIUS, 0.56 * HEIGHT, 0.24 * RADIUS), (0.82, 0.06, 0.56), 3.15, 4, 0.14, 0.044, droop=0.16, sweep=0.22),
        kit.make_pod_spec('podR1', 'mid', (-0.50 * RADIUS, 0.56 * HEIGHT, 0.24 * RADIUS), (-0.82, 0.06, 0.56), 3.15, 4, 0.14, 0.044, droop=0.16, sweep=-0.22),
        kit.make_pod_spec('podL2', 'core', (0.56 * RADIUS, 0.44 * HEIGHT, 0.18 * RADIUS), (0.90, 0.05, 0.42), 3.10, 4, 0.14, 0.042, droop=0.18, sweep=0.20),
        kit.make_pod_spec('podR2', 'core', (-0.56 * RADIUS, 0.44 * HEIGHT, 0.18 * RADIUS), (-0.90, 0.05, 0.42), 3.10, 4, 0.14, 0.042, droop=0.18, sweep=-0.20),
        kit.make_pod_spec('podL3', 'core', (0.62 * RADIUS, 0.34 * HEIGHT, 0.05 * RADIUS), (0.98, 0.04, 0.16), 2.95, 4, 0.13, 0.040, droop=0.20, sweep=0.12),
        kit.make_pod_spec('podR3', 'core', (-0.62 * RADIUS, 0.34 * HEIGHT, 0.05 * RADIUS), (-0.98, 0.04, 0.16), 2.95, 4, 0.13, 0.040, droop=0.20, sweep=-0.12),
        kit.make_pod_spec('podL4', 'core', (0.56 * RADIUS, 0.48 * HEIGHT, -0.16 * RADIUS), (0.94, 0.06, -0.32), 2.85, 4, 0.12, 0.038, droop=0.20, sweep=-0.16),
        kit.make_pod_spec('podR4', 'core', (-0.56 * RADIUS, 0.48 * HEIGHT, -0.16 * RADIUS), (-0.94, 0.06, -0.32), 2.85, 4, 0.12, 0.038, droop=0.20, sweep=0.16),
        kit.make_pod_spec('podL5', 'mid', (0.40 * RADIUS, 0.60 * HEIGHT, -0.32 * RADIUS), (0.76, 0.10, -0.64), 2.75, 4, 0.12, 0.038, droop=0.18, sweep=-0.20),
        kit.make_pod_spec('podR5', 'mid', (-0.40 * RADIUS, 0.60 * HEIGHT, -0.32 * RADIUS), (-0.76, 0.10, -0.64), 2.75, 4, 0.12, 0.038, droop=0.18, sweep=0.20),
        kit.make_pod_spec('podL6', 'core', (0.24 * RADIUS, 0.38 * HEIGHT, -0.46 * RADIUS), (0.45, 0.06, -0.88), 2.65, 4, 0.12, 0.036, droop=0.22, sweep=-0.12),
        kit.make_pod_spec('podR6', 'core', (-0.24 * RADIUS, 0.38 * HEIGHT, -0.46 * RADIUS), (-0.45, 0.06, -0.88), 2.65, 4, 0.12, 0.036, droop=0.22, sweep=0.12),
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
