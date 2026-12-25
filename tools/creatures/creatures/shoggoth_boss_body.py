"""
Elder Shoggoth (`shoggoth_boss.py`, 6.30 m colossus) body geometry, skin weights, 24 surface-snapped 3D
eye-pustules, concealed inner `mawThroat`, five mouths that form and close, and 12 gradually extruding pseudopods dressed in a Tripo
tentacle (shoggoth_boss_pods.py). Reworked 2026-12-19 (the author: "the Shoggoth should consistently resemble a gelatinous mass ...
rather than appearing rigid"): its `belly` and four `skirt`s are its foot, planted on the root, and the rest of the mass rides on it,
so a lean or a heave bends the jelly over a base that never leaves the floor.
"""

from __future__ import annotations

import numpy as np

import shoggoth_boss_pods as pods
import shoggoth_kit as sk_kit
import tripo

ID = 'shoggoth_boss'
HEIGHT, RADIUS = 6.30, 3.24
MAW_R = 1.02
MAW_HINT = (0.0, 0.43, 0.88)

CORE_BONES = {
    'belly': ('root', (0.0, 0.5, 0.0), (0.0, 2.2, 0.0)),
    'core': ('belly', (0.0, 1.9, 0.0), (0.0, 4.1, 0.0)),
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

FOOT = (('belly', 'skirtF', 'skirtB', 'skirtL', 'skirtR'), 1.1)  # the planted foot's bones, and the height under which the mass
# gives way to them (shoggoth_kit.mass_and_maw_weights): at the floor it is wholly theirs

# Twelve pseudopods, no two alike (2026-12-19): a long whip, a heavy arm, a stub, each its own length, girth, taper, swellings, droop,
# sweep and twist of the tentacle's folds; their roots and ways out as they were (snapped to the mound: `snap_pod_specs`)
_LOOKS = {  # length, root and tip radius, taper, droop, sweep, swellings (along, more, width), twist and turns (degrees), mirrored
    'podL0': (4.0, 0.24, 0.06, 0.70, 0.30, 0.25, ((0.30, 0.22, 0.10),), 20.0, 140.0, False),
    'podL1': (2.7, 0.44, 0.13, 0.95, 0.15, -0.20, ((0.55, 0.18, 0.12),), 110.0, -60.0, True),
    'podL2': (1.9, 0.40, 0.15, 1.10, 0.35, 0.15, ((0.20, 0.25, 0.10), (0.70, 0.30, 0.08)), 200.0, 90.0, False),
    'podL3': (3.4, 0.30, 0.08, 0.80, -0.10, 0.30, ((0.45, 0.15, 0.15),), 290.0, 200.0, True),
    'podL4': (3.8, 0.27, 0.05, 0.60, 0.40, -0.25, (), 60.0, -160.0, False),
    'podL5': (2.6, 0.34, 0.10, 0.85, 0.10, 0.35, ((0.35, 0.20, 0.10),), 150.0, 70.0, True),
    'podR0': (3.3, 0.30, 0.09, 0.75, 0.20, -0.30, ((0.60, 0.20, 0.12),), 240.0, -120.0, False),
    'podR1': (3.9, 0.26, 0.06, 0.65, 0.35, 0.15, ((0.25, 0.15, 0.08),), 330.0, 180.0, True),
    'podR2': (2.4, 0.46, 0.14, 1.00, 0.20, -0.10, ((0.40, 0.22, 0.14), (0.80, 0.28, 0.07)), 10.0, -40.0, False),
    'podR3': (2.2, 0.38, 0.12, 1.05, 0.30, -0.25, ((0.50, 0.25, 0.10),), 170.0, 110.0, True),
    'podR4': (3.2, 0.32, 0.08, 0.80, 0.10, 0.20, (), 80.0, -200.0, False),
    'podR5': (4.2, 0.24, 0.05, 0.60, 0.25, -0.35, ((0.20, 0.18, 0.08), (0.65, 0.14, 0.10)), 300.0, 160.0, True),
}
_ROOTS = (  # name, parent, root, way out
    ('podL0', 'crestL', (1.15, 4.35, 1.35), (0.45, 0.25, 0.85)),
    ('podL1', 'flankFL', (1.58, 3.25, 1.65), (0.56, 0.10, 0.82)),
    ('podL2', 'flankFL', (1.82, 1.92, 1.55), (0.68, -0.06, 0.72)),
    ('podL3', 'flankL', (2.05, 3.55, 0.25), (0.92, 0.12, 0.36)),
    ('podL4', 'flankL', (2.18, 2.02, -0.35), (0.94, -0.05, -0.32)),
    ('podL5', 'flankL', (1.72, 2.85, -1.52), (0.70, 0.10, -0.71)),
    ('podR0', 'crestR', (-1.15, 4.35, 1.35), (-0.45, 0.25, 0.85)),
    ('podR1', 'flankFR', (-1.58, 3.25, 1.65), (-0.56, 0.10, 0.82)),
    ('podR2', 'flankFR', (-1.82, 1.92, 1.55), (-0.68, -0.06, 0.72)),
    ('podR3', 'flankR', (-2.05, 3.55, 0.25), (-0.92, 0.12, 0.36)),
    ('podR4', 'flankR', (-2.18, 2.02, -0.35), (-0.94, -0.05, -0.32)),
    ('podR5', 'flankR', (-1.72, 2.85, -1.52), (-0.70, 0.10, -0.71)),
)


def _pod(name, parent, root, way):
    length, r0, r1, taper, droop, sweep, swell, twist, turns, flip = _LOOKS[name]
    sp = sk_kit.make_pod_spec(name, parent, root, way, length, 6, r0, r1, droop=droop, sweep=sweep)
    sp.update(taper=taper, swell=swell, twist=twist, turns=turns, flip=flip)
    return sp


_RAW_POD_SPECS = [_pod(*r) for r in _ROOTS]

# 24 well-spaced 3D eye-pustules avoiding `maw` and pod roots, and their sizes: a few great eyes among many small (2026-12-19; they
# were all of a size, 0.88 to 1.25)
_RAW_EYE_SPOTS = np.array([
    (-0.58, 4.18, 1.58, 1.40),
    (0.62, 3.95, 1.64, 1.05),
    (0.06, 4.92, 1.15, 1.55),
    (-0.75, 5.18, 0.88, 0.75),
    (0.78, 5.05, 0.92, 0.80),
    (0.02, 5.38, 0.52, 0.70),
    (-1.35, 3.85, 1.05, 0.95),
    (1.38, 3.82, 1.02, 0.95),
    (-0.22, 3.82, 1.98, 0.65),
    (0.30, 4.38, 1.60, 0.62),
    (-1.18, 2.42, 1.95, 0.95),
    (1.20, 2.38, 1.92, 0.95),
    (-0.62, 1.38, 2.35, 1.20),
    (0.64, 1.35, 2.32, 0.60),
    (0.04, 1.12, 2.58, 1.35),
    (-1.82, 4.15, -0.25, 0.92),
    (1.85, 4.10, -0.22, 0.92),
    (-1.75, 1.48, 0.72, 0.70),
    (1.78, 1.45, 0.70, 0.70),
    (-1.05, 3.88, -1.35, 0.92),
    (1.08, 3.92, -1.32, 0.92),
    (-0.35, 4.65, -1.32, 1.30),
    (0.38, 4.72, -1.28, 0.62),
    (-0.08, 2.65, -1.98, 0.90),
    # (2026-12-21, its change of phase) eight more over the crest, sunk under the skin through its first phase, erupting in waves at
    # the change and kept open in its second (`NEW_EYES`)
    (-1.40, 4.85, 0.30, 0.85),
    (1.00, 5.25, 0.25, 0.75),
    (-0.55, 5.35, -0.20, 0.65),
    (0.60, 5.32, -0.15, 0.90),
    (-1.30, 4.70, -0.85, 0.70),
    (1.32, 4.66, -0.80, 0.80),
    (0.00, 5.45, -0.35, 1.10),
    (-1.40, 4.20, -0.60, 0.60),
], float)
EYE_RADIUS = 0.21
# The eyes that erupt across the crest at its change of phase (none open before it): the crest's own six and the eight above
NEW_EYES = (2, 3, 4, 5, 21, 22) + tuple(range(24, 32))
# Where the mass forms its mouths ("temporary mouths", the tale), clear of the eyes, the pods' roots and the great maw: a place on the
# mound (snapped to it) and the mouth's radius; shut, each is a puckered scar (shoggoth_boss_paint.py), open a hole with its lips out
MOUTHS = (
    (1.05, 4.60, 1.05, 0.42),
    (-1.30, 3.10, 1.75, 0.36),
    (1.35, 1.05, 2.20, 0.34),
    (-2.30, 2.75, 0.80, 0.38),
    (2.25, 4.20, -0.80, 0.40),
)
# (2026-12-21) Three more mouths that tear open at its change of phase, high on its front and crest, and stay open through its second:
# each its own morph (`tear0`..`tear2`), a place on the mound and its radius, as `MOUTHS`
TEARS = (
    (-1.05, 4.55, 1.30, 0.40),
    (1.55, 3.30, 1.45, 0.38),
    (1.95, 4.95, 0.15, 0.36),
)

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


def mouth_specs():
    """The five mouths where the mass may open one (`MOUTHS`): each snapped to the mound, its normal and its radius."""
    if 'mouths' not in _CACHE:
        P, _, N, _, _ = closed()
        out = []
        for x, y, z, r in MOUTHS:
            k = int(np.argmin(np.linalg.norm(P - np.array([x, y, z]), axis=1)))
            out.append({'surface': P[k].copy(), 'normal': N[k] / max(float(np.linalg.norm(N[k])), 1e-6), 'rad': float(r)})
        _CACHE['mouths'] = out
    return _CACHE['mouths']


def tear_specs():
    """The three mouths that tear open at its change (`TEARS`): each snapped to the mound, its normal, its radius and the mass bone
    nearest it, whence its black blood runs (`gore_<bone>`)."""
    if 'tears' not in _CACHE:
        P, _, N, _, _ = closed()
        names = list(CORE_BONES)
        heads = np.array([(np.asarray(CORE_BONES[k][1], float) + np.asarray(CORE_BONES[k][2], float)) / 2 for k in names])  # (each bone's middle)
        out = []
        for x, y, z, r in TEARS:
            k = int(np.argmin(np.linalg.norm(P - np.array([x, y, z]), axis=1)))
            bone = names[int(np.argmin(np.linalg.norm(heads - P[k], axis=1)))]
            out.append({'surface': P[k].copy(), 'normal': N[k] / max(float(np.linalg.norm(N[k])), 1e-6), 'rad': float(r), 'bone': bone})
        _CACHE['tears'] = out
    return _CACHE['tears']


POD_SPECS = pod_specs()
EYE_SPECS = eye_specs()
POD_PARTS = tuple(p['part'] for p in POD_SPECS)
POD_BONES = [b for p in POD_SPECS for b in p['bones']]
EYE_BONES = [sp['name'] for sp in EYE_SPECS]
MAW_BONES = ['mawBase', 'mawLipU', 'mawLipD', 'mawLipL', 'mawLipR', 'mawThroat']


def dressed_pods():
    """The twelve pods dressed in the Tripo tentacle (shoggoth_boss_pods.py), in POD_SPECS' order: they join the body before its
    collapse, so each level of detail lightens them with the mound."""
    if 'pods' not in _CACHE:
        _CACHE['pods'] = [pods.dress(sp) for sp in POD_SPECS]
    return _CACHE['pods']


def extra_meshes():
    """What is added to every level whole (the eyes and the throat; the pods are the body's since 2026-12-19), and the capsules of the
    pods and of those."""
    if 'extras' not in _CACHE:
        pod_caps = [c for sp in POD_SPECS for c in pods.caps(sp)]
        eye_pcs, eye_caps = sk_kit.build_eye_meshes(EYE_SPECS, HEIGHT, sides=6, rings=2)
        throat_pc, throat_cap, _ = sk_kit.build_maw_throat(maw_center(), MAW_R, HEIGHT, sides=10)
        _CACHE['extras'] = (eye_pcs + [throat_pc], pod_caps, eye_caps + [throat_cap])
    return _CACHE['extras']


class Whole:
    """Every point the body's weights are read from: the mound's, the dressed pods', and the eyes' and the throat's; `group` names
    which of them each point is on (0 the mound, then one a piece), so a point takes its weights from its own piece only."""

    def __init__(self):
        P_mound, *_ = closed()
        extras, _, _ = extra_meshes()
        self.pieces = dressed_pods() + extras
        self.P = np.concatenate([P_mound] + [pc['points'] for pc in self.pieces])
        self.n_mound = len(P_mound)
        self.group = np.concatenate([np.zeros(len(P_mound), int)] + [np.full(len(pc['points']), k + 1) for k, pc in enumerate(self.pieces)])


_WHOLE = []


def whole():
    if not _WHOLE:
        _WHOLE.append(Whole())
    return _WHOLE[0]


def body():
    """The mound and the twelve dressed pods, one mesh to be collapsed for each level."""
    P_mound, T_mound, *_ = closed()
    parts, tris, at = [P_mound], [T_mound], len(P_mound)
    for pc in dressed_pods():
        parts.append(pc['points'])
        tris.append(pc['tris'] + at)
        at += len(pc['points'])
    return np.concatenate(parts), np.concatenate(tris)


def weights_dense(sk):
    w = whole()
    mc = maw_center()
    mound_w = sk_kit.mass_and_maw_weights(w.P[:w.n_mound], sk, BONE_RADII, mc, MAW_R, FOOT)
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
