"""
Twin custom hippo-sized 5-headed monstrous forepaws (`pawL`, `pawR`) and darting rigid tentacles (`SCALES`)
mounted cleanly on the Sphinx Colossus wrists (`colossus_pyramids_body.py`).
"""

from __future__ import annotations

from math import cos, pi, sin
import numpy as np

import colossus_pyramids_body as bd


def _ellipsoid(center: np.ndarray, radii: tuple[float, float, float], fwd: np.ndarray,
               bone: str, rings: int = 4, sides: int = 8):
    fwd = np.asarray(fwd, float)
    fwd /= max(float(np.linalg.norm(fwd)), 1e-6)
    up = np.array([0.0, 1.0, 0.0])
    side = np.cross(up, fwd)
    if np.linalg.norm(side) < 1e-4:
        side = np.array([1.0, 0.0, 0.0])
    side /= np.linalg.norm(side)
    up_o = np.cross(fwd, side)
    rx, ry, rz = radii

    pts = [center - fwd * rz]
    ring_idx = []
    for i in range(1, rings):
        phi = -0.5 * pi + pi * i / rings
        z = rz * sin(phi)
        r = cos(phi)
        st = len(pts)
        for a in range(sides):
            th = 2.0 * pi * a / sides
            pts.append(center + side * (rx * r * cos(th)) + up_o * (ry * r * sin(th)) + fwd * z)
        ring_idx.append(st)
    apex = len(pts)
    pts.append(center + fwd * rz)

    tris = []
    r0 = ring_idx[0]
    for a in range(sides):
        a1 = (a + 1) % sides
        tris.append((0, r0 + a1, r0 + a))
    for i in range(len(ring_idx) - 1):
        ra, rb = ring_idx[i], ring_idx[i + 1]
        for a in range(sides):
            a1 = (a + 1) % sides
            tris += [(ra + a, rb + a, rb + a1), (ra + a, rb + a1, ra + a1)]
    rl = ring_idx[-1]
    for a in range(sides):
        tris.append((rl + a, apex, rl + (a + 1) % sides))

    P = np.asarray(pts, float)
    T = np.asarray(tris, int)
    out = []
    for tri in T:
        c = P[tri].mean(0)
        nrm = np.cross(P[tri[1]] - P[tri[0]], P[tri[2]] - P[tri[0]])
        out.append(tri if nrm @ (c - center) >= 0.0 else tri[::-1])
    return {'points': P, 'tris': np.asarray(out, int), 'bones': [bone] * len(P), 'blend': [[] for _ in range(len(P))]}


def _taper_tube(a: np.ndarray, b: np.ndarray, ra: float, rb: float, bone_a: str, bone_b: str | None = None,
                segs: int = 3, sides: int = 6):
    d = b - a
    L = max(float(np.linalg.norm(d)), 1e-6)
    ax = d / L
    u = np.cross(ax, [0.0, 1.0, 0.0])
    if np.linalg.norm(u) < 0.2:
        u = np.cross(ax, [1.0, 0.0, 0.0])
    u /= np.linalg.norm(u)
    v = np.cross(ax, u)

    pts, owner, blend = [a.copy()], [bone_a], [((bone_a, 1.0),)]
    ring_starts = []
    for s in range(segs + 1):
        t = s / segs
        c = a + d * t
        r = ra + (rb - ra) * (t ** 0.8)
        rs = len(pts)
        for k in range(sides):
            th = 2.0 * pi * k / sides
            pts.append(c + r * (cos(th) * u + sin(th) * v))
            if bone_b is None:
                owner.append(bone_a)
                blend.append([])
            elif s == 0:
                owner.append(bone_a)
                blend.append(((bone_a, 1.0),))
            elif s < segs:
                owner.append(bone_a if t <= 0.5 else bone_b)
                blend.append(((bone_a, 1.0 - t), (bone_b, t)))
            else:
                owner.append(bone_b)
                blend.append(((bone_b, 1.0),))
        ring_starts.append(rs)
    tip = len(pts)
    pts.append(b + ax * (rb * 0.45))
    eb = bone_b or bone_a
    owner.append(eb)
    blend.append(((eb, 1.0),) if bone_b else [])

    tris = []
    r0 = ring_starts[0]
    for k in range(sides):
        k1 = (k + 1) % sides
        tris.append((0, r0 + k1, r0 + k))
    for s in range(segs):
        ra_i, rb_i = ring_starts[s], ring_starts[s + 1]
        for k in range(sides):
            k1 = (k + 1) % sides
            tris += [(ra_i + k, rb_i + k, rb_i + k1), (ra_i + k, rb_i + k1, ra_i + k1)]
    rl = ring_starts[-1]
    for k in range(sides):
        tris.append((rl + k, tip, rl + (k + 1) % sides))

    P = np.asarray(pts, float)
    T = np.asarray(tris, int)
    mid = 0.5 * (a + b)
    out = []
    for tri in T:
        c = P[tri].mean(0)
        nrm = np.cross(P[tri[1]] - P[tri[0]], P[tri[2]] - P[tri[0]])
        t_proj = np.clip((c - a) @ ax / L, 0.0, 1.0)
        axis_p = a + d * t_proj
        out.append(tri if nrm @ (c - axis_p) >= 0.0 else tri[::-1])
    return {'points': P, 'tris': np.asarray(out, int), 'bones': owner, 'blend': blend}




def feeder():
    from tripo import Body
    return Body('colossus_feeder', 1.0)


def frame(sp):
    # Local +Z points into the reach of this digit.
    axes = np.stack((sp['side_v'], [0, 1, 0], sp['fwd']))
    origin = sp['head'] + sp['scale'] * (.17 * sp['fwd'] - np.array([0, .44, 0]))
    return origin, axes * sp['scale'] * np.array([[.82], [1.02], [.96]])


def heads():
    from mesh_ops import decimate
    raw = feeder()
    points, faces = bd.shell(raw.P, raw.T, .035)
    pts, tris = decimate(points, faces, 180)
    for sp in bd.ALL_PAW_SPECS:
        origin, axes = frame(sp)
        lower = (pts[:, 1] < .28) & (pts[:, 2] > .18)
        bones = [sp['j_name'] if low else sp['h_name'] for low in lower]
        yield dict(points=origin + pts @ axes, tris=tris, bones=bones, blend=[[] for _ in pts])


def pieces_and_caps():
    """Construct closed meshes and matching capsules for twin hippo-sized 5-headed forepaws, and 20 tentacles."""
    pcs, caps = [], []
    for side, wrist, specs in (('L', bd.WRIST_L, bd.PAW_SPECS_L), ('R', bd.WRIST_R, bd.PAW_SPECS_R)):
        sx = 1.0 if side == 'L' else -1.0
        w_name = f'paw{side}'
        # Massive hippo-sized palm cushion enveloping the trimmed wrist down to Y=0.02
        palm_c = wrist + np.array([0.0, -0.56, 0.40])
        palm_c[1] = max(0.68, palm_c[1])
        pcs.append(_ellipsoid(palm_c, (1.16, 0.68, 0.94), (0.0, 0.0, 1.0), w_name, rings=4, sides=8))
        caps.append((w_name, palm_c - np.array([0.0, 0.0, 0.48]), palm_c + np.array([0.0, 0.0, 0.56]), 0.96))

        for sp in specs:
            sc = sp['scale']
            fwd = sp['fwd']
            sv = sp['side_v'] * sx
            # The locks on the back of each head bury the joint in the padded wrist.
            pcs.append(_taper_tube(sp['base'], sp['head'], .42 * sc, .34 * sc, sp['h_name'], segs=1, sides=6))
            caps.append((sp['h_name'], sp['base'], sp['snout'], .37 * sc))
            caps.append((sp['j_name'], sp['jaw'], sp['jaw_tip'], .22 * sc))

            # Twin parallel darting rigid tentacles (`paw*_t*a` -> `paw*_t*b`, keyed via `SCALES` 0.12 -> 1.15);
            # omitted from `caps` so retracted `SCALES` tentacles do not leave phantom air hitboxes via `farBones`.
            for ts in (-1.0, 1.0):
                off = sv * (ts * 0.11 * sc)
                pcs.append(_taper_tube(sp['t_root'] + off, sp['t_tip'] + off, 0.105 * sc, 0.034 * sc, sp['ta_name'], sp['tb_name'], segs=2, sides=5))

    return pcs, caps
