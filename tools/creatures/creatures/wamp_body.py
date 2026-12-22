"""
The wamp's trunk and head, and its body put together (docs/creature_models/wamp.md, Phase 16b). Tripo AI made the trunk with the
sheet's take a3 (brought by tripo_body.py to build/wamp): a low broad toad caked with grave-earth, its wide mouth a little open on a
real inside, its yellow eyes on the crown, and six clawed legs, which the wamp has not. Here it is closed on a grid as a distance field
(tripo_shaped.py) and pared: the six legs cut off along the trunk's own girth and the stumps closed smooth, the few fangs in the mouth
opened away (a rolling ball that fits the jaws and not a tooth), the curl on its chin taken off. It is slung clear of the ground, its
back arched a little in a hump over the shoulders with the head hung before it, as its frames have it; and the eight webbed legs
(wamp_legs.py) are sunk in its flanks, each a shell of its own, so that every level of detail collapses them with it.

What carries each point is said here too: the trunk by region (the head, the jaw under the mouth's line, the loose throat, the flank
about each hip moving a little with its leg), a leg by its place in the part. And the colour: one cloud of the generated points where
they were laid, each with its own texture's colour, for the page (wamp_paint.py). Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import region_skin as rs
import tripo
import tripo_shaped

import wamp_legs as legs

GROWN = 0.287  # the trunk's height as generated, on its belly (its eyes the top): a body a metre long
VOXEL = 0.005
DOWN = 0.01  # let into the ground while it is shaped, so that the shaper leaves it where it is
LIFT, BACK = 0.118, 0.02  # slung this far off the ground, and set this far back over its legs
HUMP = {'rise': 0.07, 'at': 0.02, 'long': 0.24}
SHAPE = 'v3'
#  the trunk's own girth, for paring the legs off: along it (as generated: z), half its width, its middle's height, half its height
GIRTH = ((-0.36, 0.010, 0.110, 0.020), (-0.31, 0.026, 0.112, 0.040), (-0.28, 0.040, 0.118, 0.060), (-0.24, 0.066, 0.122, 0.100),
         (-0.20, 0.098, 0.124, 0.118), (-0.16, 0.138, 0.122, 0.125), (-0.12, 0.146, 0.118, 0.130), (-0.08, 0.150, 0.114, 0.135),
         (-0.04, 0.155, 0.112, 0.138), (0.00, 0.165, 0.112, 0.138), (0.05, 0.176, 0.112, 0.138), (0.10, 0.174, 0.111, 0.138),
         (0.15, 0.160, 0.111, 0.136), (0.20, 0.146, 0.114, 0.134), (0.25, 0.136, 0.122, 0.128), (0.30, 0.128, 0.134, 0.122),
         (0.36, 0.112, 0.142, 0.118), (0.46, 0.090, 0.140, 0.110))
BALL = 0.0145  # the rolling ball that opens the fangs away, metres
MOUTH = {'low': (0.108, 0.114), 'high': (0.158, 0.166), 'back': (0.285, 0.300), 'side': (0.105, 0.095)}  # where it rolls (as generated)
CHIN = ((0.0, 0.10, 0.452), (0.03, 0.035, 0.021))  # the curl on the chin's end
LINE = ((0.0, 0.1390), (0.02, 0.1370), (0.05, 0.1260), (0.08, 0.1170), (0.10, 0.1150), (0.20, 0.1150))  # the mouth's middle line: aside, height
HINGE = (0.0, 0.128, 0.275)  # the jaw's hinge, as generated
_MADE, _TRUNK, _BODY, _CLOUD, _DENSE = [], [], [], [], []
KEPT = 70000  # the trunk's points kept for its colour and its weights


def made():
    """The trunk as generated and grown, let a little into the ground (its texture read for the page; read once)."""
    if not _MADE:
        b = tripo.Body('wamp', GROWN)
        b.P = b.P - [0.0, DOWN, 0.0]
        _MADE.append(b)
    return _MADE[0]


def raw(p):
    """The trunk's points as generated (one unit long, on its belly) from where the shaper has them."""
    return (np.asarray(p, float) + [0.0, DOWN, 0.0]) / made().k


def _girth(z):
    g = np.asarray(GIRTH)
    return (np.interp(z, g[:, 0], g[:, k]) for k in (1, 2, 3))


def _outside(r):
    """How far each point (as generated) lies outside the trunk's own girth, metres (negative inside)."""
    half, mid, high = _girth(r[:, 2])
    return (np.sqrt((r[:, 0] / half) ** 2 + ((r[:, 1] - mid) / high) ** 2) - 1.0) * np.minimum(half, high) * made().k


def _mouth(r):
    """How much each point (as generated) is in the open mouth's reach: where the ball rolls."""
    lift = np.interp(np.abs(r[:, 0]), [0.0, 0.05, 0.09], [0.004, 0.0, -0.006])
    y = r[:, 1] - lift
    return (rs.smooth(*MOUTH['low'], y) * rs.smooth(MOUTH['high'][1], MOUTH['high'][0], y) * rs.smooth(*MOUTH['back'], r[:, 2])
            * rs.smooth(*MOUTH['side'], np.abs(r[:, 0])))


def _max(a, b, k):
    """The greater of two fields, the crease between them rounded over `k` metres."""
    h = np.maximum(k - np.abs(a - b), 0.0) / k
    return np.maximum(a, b) + h * h * k * 0.25


def _edit(f, g):
    """The trunk's field pared: the fangs opened away, the chin's curl and the six legs taken off."""
    from scipy import ndimage
    n = tuple(int(round(v)) + 1 for v in (g.max(0) - g.min(0)) / VOXEL)
    r = raw(g)
    core = f.reshape(n) < -BALL
    opened = (ndimage.distance_transform_edt(~core) * VOXEL - BALL).ravel()
    at = _mouth(r)
    f = np.where(at > 0.01, f + (np.maximum(f, opened - 0.6 * VOXEL) - f) * at, f)
    centre, half = np.asarray(CHIN[0]), np.asarray(CHIN[1])
    f = _max(f, -tripo_shaped.ellipsoid(r, centre, half) * made().k, 0.004)
    return _max(f, _outside(r), 0.02)


def pared():
    """The trunk pared, on its belly: (points, quads); cached in build/wamp."""
    if not _TRUNK:
        key = (SHAPE, GIRTH, BALL, tuple(MOUTH.items()), CHIN)
        _TRUNK.append(tripo_shaped.shaped('wamp', made(), VOXEL, _edit, key))
    return _TRUNK[0]


def _hump(z):
    return HUMP['rise'] * np.exp(-((z - HUMP['at']) / HUMP['long']) ** 2)


def sling(p):
    """The trunk's points where it hangs between its legs: lifted, set back, its back arched."""
    p = np.asarray(p, float) + [0.0, DOWN + LIFT, -BACK]
    return p + np.stack([np.zeros(len(p)), _hump(p[:, 2]), np.zeros(len(p))], 1)


def slung(r):
    """One point as generated, where it hangs."""
    return sling((np.asarray(r, float) * made().k - [0.0, DOWN, 0.0])[None])[0]


def body():
    """The whole body the builder collapses: the trunk, and each leg's shell sunk in it: (points, tris)."""
    if not _BODY:
        P, Q = pared()
        pts, tris = [sling(P)], [np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]])]
        at = len(P)
        for _, p, t in legs.meshes():
            pts.append(p)
            tris.append(t + at)
            at += len(p)
        _BODY.append((np.concatenate(pts), np.concatenate(tris)))
    return _BODY[0]


def _kept():
    """The trunk's generated points that are left on it (none off a leg, a fang or the curl), as generated: indices into them."""
    from scipy.spatial import cKDTree
    b = made()
    r = raw(b.P)
    pick = np.flatnonzero(_outside(r) < 0.004)
    pick = np.random.default_rng(3).choice(pick, min(3 * KEPT, len(pick)), replace=False)
    d, _ = cKDTree(pared()[0]).query(b.P[pick])
    pick = pick[d < 0.006]
    return pick[:KEPT]


def cloud():
    """The generated points of every part where they were laid, for the page: {points, normals, rgb, leg (0 the trunk, 1 a leg), raw}."""
    if not _CLOUD:
        import mesh_ops
        b = made()
        pick = _kept()
        uv = np.zeros((len(b.P), 2))
        uv[np.asarray(b.T).ravel()] = np.asarray(b.UV, float).reshape(-1, 2)
        nrm = mesh_ops.normals(b.P, np.asarray(b.T, int))
        h, w = b.tex.shape[:2]
        rgb = b.tex[np.clip(((1 - uv[pick, 1]) * h).astype(int), 0, h - 1), np.clip((uv[pick, 0] * w).astype(int), 0, w - 1), :3] / 255.0
        out = {'P': [sling(b.P[pick])], 'N': [nrm[pick]], 'rgb': [rgb], 'leg': [np.zeros(len(pick))], 'raw': [raw(b.P[pick])]}
        lp, ln, lc = legs.cloud()
        for side in legs.SIDES:
            p, n = legs.lay(side, lp, ln)
            for k, v in (('P', p), ('N', n), ('rgb', lc), ('leg', np.ones(len(p))), ('raw', lp)):
                out[k].append(v)
        _CLOUD.append({k: np.concatenate(v) for k, v in out.items()})
    return _CLOUD[0]


def _regions(p, seg):
    """The trunk by region, first come first served: the head before the shoulders, the rest to the three bones of the trunk."""
    z = p[:, 2]
    return [(z > 0.36, ['head'], 0.03), (z > 0.20, ['chest', 'head'], 0.05), (z > -9.0, ['hips', 'spine', 'chest'], 0.09)]


def mouth_line(x):
    """The height of the mouth's middle line `x` aside from the middle (as generated)."""
    m = np.asarray(LINE)
    return np.interp(np.abs(x), m[:, 0], m[:, 1])


def trunk_weights(names, sk, r):
    """The trunk's points (as generated) weighted to its bones, and a share of the flank about each hip to the thigh that leaves it."""
    p = sling(np.asarray(r, float) * made().k - [0.0, DOWN, 0.0])
    x, y, z = r[:, 0], r[:, 1], r[:, 2]
    line = mouth_line(x)
    jaw = rs.smooth(0.262, 0.318, z) * rs.smooth(line + 0.004, line - 0.004, y) * rs.smooth(0.250, 0.330, z + 0.45 * y)
    sac = np.sqrt((x / 0.135) ** 2 + ((y - 0.022) / 0.085) ** 2 + ((z - 0.292) / 0.140) ** 2)
    throat = rs.smooth(1.0, 0.36, sac) * rs.smooth(line, line - 0.03, y) * (1.0 - 0.5 * rs.smooth(0.36, 0.42, z))
    snout = 0.9 * rs.smooth(0.352, 0.400, z) * rs.smooth(line - 0.004, line + 0.004, y)  # (the end of the upper jaw, that sniffs)
    shares = [(jaw, 'jaw', ('head', 'chest')), (throat, 'throat', ('jaw', 'head', 'chest')), (snout, 'snout', ('head',))]
    for side in legs.SIDES:
        hip, knee, _, _ = legs.joints(side)
        d = (knee - hip) / np.linalg.norm(knee - hip)
        out = hip + 0.07 * d
        shares.append((0.38 * rs.smooth(0.105, 0.035, np.linalg.norm(p - out, axis=1)), 'thigh' + side, ('chest', 'spine', 'hips')))
    trunk = [n for n in names if n in ('hips', 'spine', 'chest', 'head', 'snout', 'jaw', 'throat') or n.startswith('thigh')]
    w = rs.weights(p, sk, trunk, _regions, shares)
    out = np.zeros((len(p), len(names)), np.float32)
    for k, n in enumerate(trunk):
        out[:, names.index(n)] = w[:, k]
    return out


def leg_weights(names, side, r, holds):
    """A leg's points (as generated) weighted to its bones, its sunk end to the bone of the trunk that holds it."""
    out = np.zeros((len(r), len(names)), np.float32)
    for bone, share in legs.shares(side, r).items():
        out[:, names.index(holds if bone == 'trunk' else bone + side)] += share
    return out


def dense(names, sk):
    """Points of the whole body with their weights: (points, weights, which shell: 0 the trunk, 1.. each leg)."""
    if not _DENSE:
        pick = _kept()
        r = raw(made().P[pick])
        lp = legs.cloud()[0][:9000]
        pts, w, shell = [sling(made().P[pick])], [trunk_weights(names, sk, r)], [np.zeros(len(pick), int)]
        for k, side in enumerate(legs.SIDES):
            holds = sk.names[sk.parent[sk.index('thigh' + side)]]
            pts.append(legs.lay(side, lp))
            w.append(leg_weights(names, side, lp, holds))
            shell.append(np.full(len(lp), k + 1))
        _DENSE.append((np.concatenate(pts), np.concatenate(w), np.concatenate(shell)))
    return _DENSE[0]
