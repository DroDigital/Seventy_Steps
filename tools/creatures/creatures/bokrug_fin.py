"""
Bokrug's webbed fin (docs/creature_models/bokrug.md, Phase 16d): one line of thick blunt spines with a web between them, from the back of
the skull down the whole back to the root of the tail, where the scutes Tripo gave his tail go on from it. Tripo AI made it alone (its
first take; the sheet has the tasks, and why the other two were refused; brought to build/bokrug_fin): ten spines on a straight rail, as
thick as planks, the web between them a net of strings, the foremost the tallest. Here it is grown along his back, thinned to a fin's
thickness, its height drawn to rise from the skull and stand highest over the shoulders (`TIPS`), its net closed into one skin (its own
outline from the side, its small holes filled), and its rail sunk in the hide.

    made()       the part with its texture, as it is built: where the page finds its colours
    piece()      points and triangles, at its share of them
    SPINES       {bone: (its foot, its tip)}, front to back: one bone each (fin1 the foremost), turned back to lay the fin down
    weights(p)   each point's share of the ten spines (N, 10): a spine's own, or the web's between two
"""

from __future__ import annotations

import numpy as np

import region_skin as rs
import tripo
import tripo_shaped

LONG, FRONT = 5.9, -0.245  # metres to one of the part's units along his back, and where its middle comes
THIN = 1.35  # metres to a unit across
SUNK = 0.17  # how far the rail's underside lies under the back's line
VOXEL = 0.025
SKIN = 0.032  # half the web's thickness
WEB = (0.80, 0.17)  # how high up the spines the web reaches (a share of their height), and how far it sags between two
TRIANGLES = 2500
SHAPE = 'f3'  # bumped when anything below changes what is drawn
# the spines as Tripo made them: where each stands along the part (its foot, its middle, its top), and how high its tip is
AS_MADE = [((0.372, 0.403, 0.393), 0.81), ((0.298, 0.318, 0.308), 0.80), ((0.212, 0.237, 0.217), 0.75), ((0.118, 0.153, 0.133), 0.69),
           ((0.036, 0.068, 0.048), 0.625), ((-0.057, -0.018, -0.035), 0.555), ((-0.128, -0.100, -0.100), 0.49), ((-0.206, -0.188, -0.185), 0.42),
           ((-0.281, -0.265, -0.262), 0.33), ((-0.347, -0.340, -0.338), 0.25)]
TIPS = (1.20, 1.78, 2.18, 2.34, 2.28, 2.06, 1.78, 1.46, 1.12, 0.84)  # and how high each is to stand over the back, metres
# the back's middle line under it, along him: (along, how high)
BACK = ((-3.2, 2.10), (-2.6, 2.28), (-2.2, 2.44), (-1.9, 2.60), (-1.5, 2.72), (-0.95, 2.88), (-0.37, 2.99), (0.2, 3.06), (0.8, 3.08), (1.4, 3.09), (2.0, 3.10), (2.8, 3.08))
_KEPT = {}


def back(z):
    """The height of the back's middle line at z."""
    line = np.array(BACK)
    return np.interp(z, line[:, 0], line[:, 1])


def _grown(x):
    """Metres to a unit of height, by where a point stands along the part: each spine's as `TIPS` asks, and between them as between."""
    at = np.array([s[0][1] for s in AS_MADE])[::-1]
    k = np.array([t / s[1] for t, s in zip(TIPS, AS_MADE)])[::-1]
    return np.interp(x, at, k)


def warped(u):
    """Points of the part (as brought: along +x, up +y) carried to where they are built on his back."""
    u = np.asarray(u, float)
    z = LONG * u[:, 0] + FRONT
    return np.stack([-THIN * u[:, 2], back(z) - SUNK + _grown(u[:, 0]) * u[:, 1], z], 1)


def made():
    if 'made' not in _KEPT:
        b = tripo.Body('bokrug_fin', 0.81567383)
        b.P = warped(b.P)
        b.k = LONG
        _KEPT['made'] = b
    return _KEPT['made']


def _edge(z):
    """The height the web's edge hangs at: up each spine by its share, and sagging between two."""
    x = (np.asarray(z, float) - FRONT) / LONG
    at = np.array([s[0][1] for s in AS_MADE])[::-1]
    between = np.interp(x, at, np.arange(len(at)))
    return back(z) + np.interp(x, at, TIPS[::-1]) * (WEB[0] - WEB[1] * np.sin(np.pi * (between % 1.0)))


def _fore(y, z):
    """How far each place stands ahead of the fin's fore edge: from the skull up into the first spine, the ragged end Tripo left there cut off."""
    up = y - back(z)
    return z - np.interp(up, (0.0, 0.12, 0.35, 0.65, 1.25), (2.66, 2.46, 2.29, 2.27, 2.16))


def _skin(f, g):
    """The net between the spines made one skin: the part's outline from the side, its small holes filled, as a thin sheet laid in it;
    and its strings, thinner than a hand at his size, smoothed into it."""
    from scipy import ndimage
    n = tuple(len(np.unique(np.round(g[:, k], 4))) for k in range(3))
    F = np.asarray(f, np.float32).reshape(n)
    seen = (F < 0.0).any(0)
    r = int(round(0.11 / VOXEL))
    ball = np.hypot(*np.mgrid[-r:r + 1, -r:r + 1]) <= r + 0.3
    pad = np.pad(seen, r + 1)
    y, z = (g[:, k].reshape(n)[0] for k in (1, 2))
    skin = seen | (ndimage.binary_closing(pad, ball)[r + 1:-r - 1, r + 1:-r - 1] & (y < _edge(z)))
    holes, count = ndimage.label(~skin)
    for i in range(1, count + 1):
        if (holes == i).sum() * VOXEL * VOXEL < 0.12:
            skin[holes == i] = True
    edge = (ndimage.distance_transform_edt(~skin) - ndimage.distance_transform_edt(skin)) * VOXEL
    edge = ndimage.gaussian_filter(edge.astype(np.float32), 1.2)
    x = g[:, 0].reshape(n)
    sheet = np.maximum(np.abs(x) - SKIN, edge[None])
    whole = np.maximum(np.minimum(F, sheet), _fore(y, z)[None])
    return ndimage.gaussian_filter(whole, 0.75).reshape(-1)


def dense():
    if 'dense' not in _KEPT:
        _KEPT['dense'] = tripo_shaped.shaped('bokrug_fin', made(), VOXEL, _skin, (SHAPE, LONG, FRONT, THIN, SUNK, SKIN, WEB, TIPS, BACK), far=0.2, stand=False)
    return _KEPT['dense']


def piece():
    if 'piece' not in _KEPT:
        import mesh_ops
        _KEPT['piece'] = mesh_ops.decimate(*dense(), TRIANGLES, smooth=1)
    return _KEPT['piece']


def _at(i, up):
    """Where spine i stands along the part at a height `up` (a share of its own, 0..1)."""
    foot, mid, top = AS_MADE[i][0]
    return np.interp(up, (0.05, 0.5, 1.0), (foot, mid, top))


def _spines():
    out = {}
    for i, (_, tall) in enumerate(AS_MADE):
        foot, tip = warped([[_at(i, 0.0), 0.10, 0.0], [_at(i, 1.0), tall, 0.0]])
        foot[1] = back(foot[2]) - 0.06
        out[f'fin{i + 1}'] = (foot * [0.0, 1.0, 1.0], tip * [0.0, 1.0, 1.0])
    return out


SPINES = _spines()
STOUT = 0.024  # half a spine's width along the part


def weights(points):
    p = np.asarray(points, float)
    x = (p[:, 2] - FRONT) / LONG
    tall = np.interp(x, [s[0][1] for s in AS_MADE][::-1], TIPS[::-1])
    up = np.clip((p[:, 1] - back(p[:, 2])) / np.maximum(tall, 0.3), 0.0, 1.0)
    places = np.stack([_at(i, up) for i in range(len(AS_MADE))], 1)  # (front to back: falling)
    out = np.zeros((len(p), len(AS_MADE)))
    for i in range(len(AS_MADE) - 1):
        a, b = places[:, i] - STOUT, places[:, i + 1] + STOUT
        m = (x <= places[:, i]) & (x > places[:, i + 1])
        t = np.clip((a[m] - x[m]) / np.maximum(a[m] - b[m], 1e-4), 0.0, 1.0)
        out[m, i], out[m, i + 1] = 1.0 - t, t
    out[x > places[:, 0], 0] = 1.0
    out[x <= places[:, -1], -1] = 1.0
    return out / out.sum(1, keepdims=True)


def rooted(points):
    """How much of each point is the back's it stands on, not the spines' (its rail and the web's foot, sunk in the hide)."""
    p = np.asarray(points, float)
    return rs.smooth(0.16, -0.02, p[:, 1] - back(p[:, 2]))
