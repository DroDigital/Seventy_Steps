"""Tripo's toothed, many-eyed Polyp. Two smaller bodies bud from the underside.
Each keeps its own face and tail, all three sharing one closed skin and one texture.
"""

from functools import cache

import numpy as np
from scipy.spatial import cKDTree

import flying_polyp_kit as kit
import mesh_close
import tripo

HEIGHT, RADIUS = 5.84, 2.0
ID = 'flying_polyp_boss'
# The download brought in with --ahead=-y faces along +x. Turn the mouth forward.
# Bearing, width and height scales, place of the curled tail's lowest point.
SACS = [
    (0, .80, .935, (0, .28, 0)),
    (-34, .455, .515, (-.70, .10, .51)),
    (39, .404, .45, (.77, .52, .48)),
]


@cache
def raw():
    return tripo.Body(ID, 5.50)


def basis(sac):
    angle, width, height, _ = sac
    return np.array([width*kit.way(angle), [0, height, 0], -width*kit.across(angle)])


def place(p, sac):
    return p @ basis(sac) + sac[3]


def original(p, sac):
    return (p - sac[3]) @ np.linalg.inv(basis(sac))


@cache
def body():
    p, t = mesh_close.largest_closed(raw().P, raw().T, .032)
    points = np.vstack([place(p, sac) for sac in SACS])
    faces = np.vstack([t + i*len(p) for i in range(len(SACS))])
    return mesh_close.largest_closed(points, faces, .025)


@cache
def skin():
    return cKDTree(raw().P)


def nearest(p, reach=.10):
    """Carry the detail of each bulb back from its place on the original."""
    best = np.full(len(p), np.inf)
    source = np.empty_like(p)
    for sac in SACS:
        q = original(p, sac)
        dist = skin().query(q, distance_upper_bound=reach/sac[1])[0] * sac[1]
        closer = dist < best
        best[closer] = dist[closer]
        source[closer] = q[closer]
    # Far from two of the sacs, an unlimited search through a million vertices
    # dominates the paint pass. Only search again where all three missed.
    missed = ~np.isfinite(best)
    if missed.any() and np.isfinite(reach):
        best[missed], source[missed] = nearest(p[missed], np.inf)
    return best, source


def anchor(deg, y):
    """Where a tentacle emerges. Start outside and search inward along the chosen bearing."""
    along = kit.way(deg)
    query = np.arange(.3, 2.5, .025)[:, None] * along + [0, y, 0]
    dist, _ = nearest(query)
    near = np.flatnonzero(dist < .035)
    return query[near[-1] if len(near) else dist.argmin()]


def siphon_pt():
    return place(np.array([1.98, 3.64, .06]), SACS[0])


# The original mouth projects towards +x, between y=3 and 4.26. Draw the lips
# together, letting the loose flesh around them follow at the corners.
def opening(beat):
    def delta(p, n, bones, weights):
        flesh = np.isin(bones[:, 0], list(core_bones()))
        d = np.zeros_like(p)
        for i, sac in enumerate(SACS):
            x, y, z = original(p, sac).T
            front = kit.smooth01((x-.84)/.61) * flesh
            if i == beat:
                f = kit.smooth01((1.42-np.hypot((z-.06)/.92, (y-3.63)/.72))/.58) * front
                d[:, 1] -= .94*sac[2]*(y-3.63)*f
                d -= (.23*f*sac[1])[:, None]*kit.way(sac[0])
            if beat == 3 and i:
                for center in (-.62, .78):
                    f = kit.smooth01((.64-np.hypot(z-center, y-4.57))/.29)*front
                    d[:, 1] -= .94*sac[2]*(y-4.57)*f
                    d -= (.31*f*sac[1])[:, None]*kit.way(sac[0])
        return d
    return delta


def trail(p, n, bones, weights):
    """The hooked tails lag the moving sacs, most at their thin ends."""
    d = np.zeros_like(p)
    flesh = np.isin(bones[:, 0], list(core_bones()))
    for i, sac in enumerate(SACS):
        x, y, z = original(p, sac).T
        tip = kit.smooth01((1.62-y)/1.17) * kit.smooth01((z+.46)/2.3)
        f = tip * kit.smooth01((.93-abs(x+.67))/.55) * flesh
        d += (sac[1]*f)[:, None]*(kit.way(sac[0]) + [0, .10, 0])
    return d


@cache
def core_bones():
    bones = kit.make_core_bones(HEIGHT, RADIUS, siphon_pt())[0]
    for i, at in enumerate(pad_sites()):
        bones[f'pad{i}'] = ('base', at + [0, .12, 0], at)
    return bones


def bone_radii():
    return kit.make_core_bones(HEIGHT, RADIUS, siphon_pt())[1]


@cache
def veil_layout():
    return kit.make_veil_layout(HEIGHT, RADIUS, n_gust=10, n_vort=6)


@cache
def pod_specs():
    # Keep the attack lengths, bend and named tips of the first build.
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
    # Roots spaced along either side of the mouths. The attack solver follows their skin as it deforms.
    for i, sp in enumerate(raw_pods):
        deg, y = [(48, 3.81), (66, 3.15), (78, 2.57), (89, 1.94),
                  (118, 2.34), (133, 3.55), (155, 2.12)][i//2]
        deg *= 1 if i%2 == 0 else -1
        sp['surface'] = anchor(deg, y)
        sp['normal'] = kit.way(deg)
        sp['joints'] += sp['surface'] + .10*sp['normal'] - sp['joints'][0]
    return raw_pods


def pod_parts():
    return tuple(sp['part'] for sp in pod_specs())


def pod_bones():
    return [b for sp in pod_specs() for b in sp['bones']]


def pad_bones():
    return [f'pad{k}' for k in range(5)]


def veil_bones():
    return ['v_hub'] + [g['name'] + c for g in veil_layout()['gusts'] for c in 'ab']


def creep_bones():
    return ['v_vort'] + [v['name'] + c for v in veil_layout()['vorts'] for c in 'ab']


@cache
def feelers():
    """Always present between the attacks. The tips double back in the current."""
    out = []
    for i, (deg, y, length) in enumerate([
        (-75, 4.85, 2.26), (69, 4.99, 2.05), (-113, 4.25, 2.64), (113, 4.05, 2.55),
        (-60, 3.74, 2.1), (64, 3.62, 2.18), (155, 4.98, 1.76), (-156, 3.46, 2.45),
        (104, 1.93, 1.74), (-83, 1.85, 1.90), (-53, 2.34, 1.79), (51, 1.95, 1.53),
    ]):
        normal = kit.way(deg)
        root = anchor(deg, y) - .09 * normal
        parent = 'mid' if y > 3 else 'core'
        sp = kit.make_pod_spec(f'curl{i}', parent, root, normal, length, 8, .119, .017, droop=0)
        sp.update(surface=root, normal=normal, angle=deg)
        out.append(sp)
    return out


@cache
def pad_sites():
    # Five suction discs carried under the larger sac, clear of the curling tail.
    return [anchor(deg, 1.65) for deg in (82, 138, 182, 232, 280)]


def extra_meshes():
    lashes, caps = kit.build_pod_meshes(pod_specs(), sides=6)
    pads, toes = kit.build_pad_meshes(HEIGHT, 1.18, sides=8)
    for i, at in enumerate(pad_sites()):
        name, a, b, r = toes[i]
        shift = at - (a+b)/2
        pads[i]['points'] += shift
        toes[i] = (name, a+shift, b+shift, r)
    curls, _ = kit.build_pod_meshes(feelers(), sides=5)
    return lashes + pads + curls, caps + toes
