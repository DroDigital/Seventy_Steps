"""
Yig's page (docs/creature_models/yig.md, the reference synthesis: "Dark olive-bronze with ochre diamond bands down the back, the
rattlesnake of the tale; the belly plates bone-pale"). One hide from the head to the rattle, the torso part's: above the waist the
texture Tripo AI painted on the torso part (the hooded horned head, the plated chest, the long clawed arms) as it is; below it the coil
and the tail wear that same texture, read off the torso's back for their upper side and off its plated belly for their under side, laid
along the spine (mirrored back and forth so it never jumps). Down the front of the trunk the torso's own plates run on, whole, as they are
seen from straight ahead, past where the torso was cut off and into the coil (`_plates`). What is painted of the wings is the a4's, which
they wear. The rattle a dry horn ringed darker, the forked tongue near black.

Since 2026-12-28 the torso and the wings wear those pictures themselves (yig_wear.py). Of this page the coil, the tail, the rattle, the
tongue and the plates at his waist are seen; the rest is only what build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter, gaussian_filter1d, map_coordinates

import tripo_paint as tp

HORN = np.array([0x6c, 0x60, 0x48]) / 255
NEAR = (0.06, 0.02)  # the torso's colour comes in as a point comes within these of its surface (metres)
BACK = {'x': 0.42, 'y': (2.0, 3.0), 'span': 1.0}  # the torso's back the coil's upper side is read off: half its width, its heights,
BELLY = {'x': 0.28, 'y': (1.7, 2.5), 'span': 0.8}  # the plated belly its under side is read off; metres of spine to one pass
LIFT = 1.3  # the coil's upper side lifted over the back it is read off (his darkest hide: the coil was lost on the floor)
WAIST = {'y': 2.22, 'x': 0.8, 'back': 1.40}  # under this height, this near the middle, the trunk stands out from the torso set in it, but for its back,
# which runs on to there: the torso's picture is not worn there (yig_wear.py) but painted (`_plates`)
SEEN = {'x': 0.38, 'y': (1.08, 2.80), 'step': 0.0018}  # the torso's front as it is seen from straight ahead: half its breadth, its heights, metres a texel
GROOVES = (1.180, 0.105), (2.385, 0.140)  # two grooves between its plates: how high each is in the middle, and how far it has risen at `EDGE` to either side.
EDGE = 0.23  # Under the first, the last whole one of the torso, the plates run on as they lie under the second
FADE = 0.22  # metres under the groove within which the one's bend goes over into the other's
PALER = (1.15, 1.40, 1.50, 2.00, 2.20), (1.70, 1.55, 1.28, 1.20, 1.00)  # how much lighter the last plates are laid, which the generator had left in the shade
# under the ribs: at which heights, and by how much
_READ = {}


def _along(p, bone, mod):
    """How far along the spine each point lies (metres, roughly): up the trunk, round the coil, out along the tail."""
    y = p[..., 1]
    ang = np.arctan2(p[..., 0], p[..., 2] + 0.35)
    coil = 5.0 - ang * 0.95
    tail = 12.0 + y * 1.3
    names = np.array(mod.CNAMES)
    on_coil = np.isin(bone, names)
    on_tail = np.isin(bone, np.array([*mod.TNAMES, 'rattle']))
    return np.where(on_tail, tail, np.where(on_coil, coil, -y))


def _side(p, n, bone, mod):
    """Each point's place round the body, -1 to 1 from one flank to the other: across the trunk and the tail, out from the turn's middle
    on the coil."""
    ring = np.asarray(mod.RING['centre'], float)
    d = np.stack([p[:, 0] - ring[0], p[:, 2] - ring[1]], 1)
    d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-6)
    out = n[:, 0] * d[:, 0] + n[:, 2] * d[:, 1]
    return np.clip(np.where(np.isin(bone, np.array(mod.CNAMES)), out, n[:, 0]), -1.0, 1.0)


def _back(P):
    return (P[:, 2] < -0.9) & (P[:, 1] > 1.9) & (P[:, 1] < 3.1) & (np.abs(P[:, 0]) < 0.55)


def _belly(P):
    return (P[:, 2] > -0.3) & (P[:, 1] > 1.6) & (P[:, 1] < 2.6) & (np.abs(P[:, 0]) < 0.35)


def _patch(name, keep):
    """The torso's surface over one patch, as a lookup from (x, y) to the depth there (read once)."""
    from scipy.spatial import cKDTree
    import yig_body as made_by
    if name not in _READ:
        P = made_by.made().P
        q = P[keep(P)]
        _READ[name] = (cKDTree(q[:, :2]), q[:, 2])
    return _READ[name]


def _read(name, keep, spec, side, s):
    """The torso's colour on one patch at points `side` across it and `s` metres along the spine (mirrored at each end)."""
    import yig_body as made_by
    tree, depth = _patch(name, keep)
    lo, hi = spec['y']
    t = (s / spec['span']) % 2.0
    t = np.where(t > 1.0, 2.0 - t, t)
    xy = np.stack([side * spec['x'], lo + (hi - lo) * t], 1)
    z = depth[tree.query(xy)[1]]
    return made_by.made().colour(np.column_stack([xy, z]))


def waist(p, n, above=0.0):
    """Whether each point `p`, facing the way `n`, is of the trunk under the torso's last whole plates, where he is wider than the torso was; or so many metres
    `above` that."""
    front = (p[:, 1] < WAIST['y'] + above) & (n[:, 2] > -0.3)
    return (np.abs(p[:, 0]) < WAIST['x']) & (front | (p[:, 1] < WAIST['back']))


def _seen():
    """The torso's front as it is seen from straight ahead, a picture (rows up from the lowest, 0..1), and the two grooves of it: heights, a column each."""
    import yig_body as made_by
    if 'seen' not in _READ:
        t, step = made_by.made(), SEEN['step']
        q = t.P[(np.abs(t.P[:, 0]) < SEEN['x'] + 0.05) & (t.P[:, 2] > -0.75)]
        cell, (lo, hi) = 0.02, SEEN['y']
        depth = np.full((int((hi - lo) / cell) + 5, int(2 * SEEN['x'] / cell) + 5), -np.inf)
        i, j = np.round((q[:, 1] - lo) / cell).astype(int) + 2, np.round((q[:, 0] + SEEN['x']) / cell).astype(int) + 2
        on = (i >= 0) & (i < depth.shape[0]) & (j >= 0) & (j < depth.shape[1])
        np.maximum.at(depth, (i[on], j[on]), q[on, 2])
        depth = np.where(np.isfinite(depth), depth, -0.5)
        x, y = np.meshgrid(np.arange(-SEEN['x'], SEEN['x'], step), np.arange(lo, hi, step))
        z = map_coordinates(depth, [(y - lo) / cell + 2, (x + SEEN['x']) / cell + 2], order=1, mode='nearest')
        rgb = t.colour(np.stack([x, y, z], -1))
        _READ['seen'] = rgb, [_groove(rgb, x[0], *g) for g in GROOVES]
    return _READ['seen']


def _groove(rgb, x, middle, rise):
    """The dark line between two plates, found from one side to the other within 4 cm of where it is said to run: its height at every column."""
    step, about = SEEN['step'], int(0.04 / SEEN['step'])
    guess = middle + rise * np.minimum(np.abs(x) / EDGE, 1.0)
    base = np.round((guess - SEEN['y'][0]) / step).astype(int)
    dark = gaussian_filter(tp.luma(rgb), 1.5)
    row = np.clip(base[None] + np.arange(-about, about + 1)[:, None], 0, len(dark) - 1)
    cost = np.take_along_axis(dark, row, 0) + 0.05 * (np.arange(-about, about + 1)[:, None] / about) ** 2
    first, last = np.searchsorted(x, [-EDGE, EDGE])
    best, came = cost[:, first].copy(), np.zeros(cost.shape, int)
    for c in range(first + 1, last):
        shift = base[c] - base[c - 1]
        ways = np.stack([np.pad(best, 4, constant_values=np.inf)[4 + shift + k:4 + shift + k + len(best)] + 0.02 * abs(k) for k in (-1, 0, 1)])
        came[:, c] = ways.argmin(0) - 1 + shift
        best = ways.min(0) + cost[:, c]
    at = np.zeros(len(x))
    k = int(best.argmin())
    for c in range(last - 1, first - 1, -1):
        at[c] = guess[c] + (k - about) * step
        k = int(np.clip(k + came[k, c], 0, len(best) - 1))
    at[:first], at[last:] = at[first], at[last - 1]
    return gaussian_filter1d(at, 3.0)


def _plates(p):
    """The plates down the front of the trunk: as they lie on the torso, seen from straight ahead, to the last groove that is whole; under it they run on
    as they do under a groove higher up, the bend of the one going over into the bend of the other."""
    rgb, (low, high) = _seen()
    step, (lo, _) = SEEN['step'], SEEN['y']
    c = (np.clip(p[:, 0], -SEEN['x'], SEEN['x']) + SEEN['x']) / step
    ends, starts = (np.interp(c, np.arange(len(g)), g) for g in (low, high))
    under = ends - p[:, 1]
    middle = len(low) // 2
    even = high[middle] - low[middle]
    y = p[:, 1] + even + (starts - ends - even) * tp.ramp(FADE, 0.0, under)

    def read(heights):
        return np.stack([map_coordinates(rgb[..., k], [np.maximum(heights - lo, 0.0) / step, c], order=1, mode='nearest') for k in range(3)], -1)
    soft = 0.002 + 0.055 * tp.ramp(EDGE - 0.03, EDGE + 0.03, np.abs(p[:, 0]))  # (past the plates' ends there is no groove: the scales go over into one another)
    first = read(p[:, 1]) * np.interp(p[:, 1], *PALER)[:, None]
    return np.clip(first + (read(y) - first) * tp.ramp(-1.0, 1.0, under / soft)[:, None], 0.0, 1.0)


def paint(surf, kit, skin, mod, sk):
    import yig_body as made_by
    import yig_pieces as pieces
    import yig_wings as wings
    m, p, n = surf.mask, surf.pos, surf.nrm
    bone = np.array(sk.names)[surf.bone]
    upright = np.isin(bone, ['hips', 'spine', 'chest', 'neck', 'nape', 'head', 'jaw'])
    back = np.where(upright, -n[..., 2], n[..., 1])  # the dorsal side: behind on the reared trunk, up on the coil
    flat, nf, bf = p[m], n[m], bone[m]
    s = _along(flat, bf, mod)
    side = _side(flat, nf, bf, mod)
    top = np.clip(_read('back', _back, BACK, side, s) * LIFT, 0.0, 1.0)
    under = _read('belly', _belly, BELLY, side, s)
    hide = top + (under - top) * tp.ramp(0.15, 0.55, -back[m])[:, None]
    own = made_by.made().colour(flat)
    on = tp.ramp(NEAR[0], NEAR[1], made_by.near(flat))
    which = wings.which(flat)
    for sx in (1.0, -1.0):
        mine = which == sx
        if mine.any():
            own[mine] = wings.colour(flat[mine], sx)
            on[mine] = 1.0
    shade = 0.78 + 0.26 * surf.ao
    ahead = waist(flat, nf, 0.4) & upright[m]  # (a piece cut off at the line is told where the whole triangle it came from lies: wear.py, `CodeMade`)
    share = tp.ramp(0.10, 0.45, nf[ahead, 2]) * tp.ramp(SEEN['x'] + 0.04, SEEN['x'] - 0.05, np.abs(flat[ahead, 0]))
    hide[ahead] = top[ahead] + (_plates(flat[ahead]) - top[ahead]) * share[:, None]
    on[ahead] *= 1.0 - share
    within = np.zeros(len(flat))
    within[ahead] = np.maximum(share, on[ahead])
    shade[m] += (1.0 - shade[m]) * within  # (what goes on from the torso's picture there is as light as that is)
    hide = hide + (own - hide) * on[:, None]
    col = np.zeros(p.shape)
    col[m] = hide
    rattle = bone == 'rattle'
    ring = np.sin(np.linalg.norm(p - np.asarray(mod.RATTLE[0]), axis=-1) * 2 * np.pi / 0.055) > 0.55
    col = np.where(rattle[..., None], np.where(ring[..., None], HORN * 0.55, HORN), col)
    col = np.where(np.isin(bone, ['tongue1', 'tongue2'])[..., None], np.array(pieces.TONGUE_COLOUR) / 255, col)
    col *= shade[..., None]
    glow = np.zeros(m.shape)
    return np.clip(col, 0, 1) * m[..., None], glow * m
