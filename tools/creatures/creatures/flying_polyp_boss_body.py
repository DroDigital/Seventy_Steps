"""
Swarm of Flying Polyps boss body & geometry (`flying_polyp_boss.py`: 5.840 m tall hard ceiling,
2.000 m radius, 14 tendrils `podL0..6` / `podR0..6`, 5 circular basal suction pads `pad0..4`,
blind whistling siphon, and disjoint wind/vortex veils).
"""

from __future__ import annotations

from math import cos, pi, sin

import flying_polyp_kit as kit
import numpy as np
import tripo

ID = 'flying_polyp_boss'
HEIGHT, RADIUS = 5.840, 2.000  # hard <= 5.84 m ceiling under the 6.0 m basalt vault

_CACHE = {}


def _fluted_sac(base_c, top_c, r_bot: float, r_top: float, flutes: int = 5,
                flute_amp: float = 0.18, twist: float = 0.8, segs: int = 12, sides: int = 20):
    """Closed pleated conical secondary polyp lobe (`P, T`) for voxel fusion into a coalesced Swarm."""
    bc = np.asarray(base_c, float)
    tc = np.asarray(top_c, float)
    pts = [bc.copy()]
    for i in range(segs + 1):
        t = i / segs
        c = bc + (tc - bc) * t
        bulge = sin(pi * (t ** 0.82)) * 0.22 * r_bot
        r_mid = r_bot * ((1.0 - t) ** 0.55) + r_top * (t ** 1.35) + bulge
        if i == segs:
            r_mid = r_top * 0.55
        for j in range(sides):
            ang = 2.0 * pi * j / sides
            pleat = 1.0 + flute_amp * sin(flutes * ang + twist * t) * sin(pi * min(1.0, 0.18 + 0.82 * t))
            rr = max(0.02, r_mid * pleat)
            pts.append(np.array([c[0] + rr * cos(ang), c[1], c[2] + rr * sin(ang)]))
    pts.append(tc + np.array([0.0, 0.08 * r_bot, 0.0]))
    P = np.asarray(pts, float)
    T = []
    # bottom cap (outward -Y)
    for j in range(sides):
        j1 = (j + 1) % sides
        T.append((0, 1 + j, 1 + j1))
    # side quads
    for i in range(segs):
        r0 = 1 + i * sides
        r1 = 1 + (i + 1) * sides
        for j in range(sides):
            j1 = (j + 1) % sides
            T.append((r0 + j, r1 + j, r1 + j1))
            T.append((r0 + j, r1 + j1, r0 + j1))
    # apex cap
    top_v = len(P) - 1
    top_ring = 1 + segs * sides
    for j in range(sides):
        j1 = (j + 1) % sides
        T.append((top_ring + j, top_v, top_ring + j1))
    return P, np.asarray(T, int)


def _swarm_lobes():
    """Four asymmetric pleated secondary polyp cones fusing around the central 5.68 m spire."""
    return [
        _fluted_sac((0.76, 0.0, 0.52), (0.88, 4.48, 0.58), 0.72, 0.16, flutes=5, flute_amp=0.18, twist=1.1),
        _fluted_sac((-0.82, 0.0, 0.18), (-0.96, 4.02, 0.22), 0.70, 0.15, flutes=5, flute_amp=0.17, twist=-0.9),
        _fluted_sac((0.62, 0.0, -0.60), (0.74, 3.62, -0.70), 0.68, 0.14, flutes=5, flute_amp=0.19, twist=0.8),
        _fluted_sac((-0.52, 0.0, 0.74), (-0.64, 2.92, 0.84), 0.58, 0.13, flutes=4, flute_amp=0.16, twist=-1.2),
    ]


def _build_state():
    raw = tripo.Body(ID, 1.0)
    P, T, N, scales, siphon_pt = kit.closed_tripo(
        ID, HEIGHT, RADIUS, voxel_frac=0.0085, extra_lobes=_swarm_lobes(),
    )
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
