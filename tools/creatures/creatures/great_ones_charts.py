"""
Where the Great One's skin and cloth are cut to be laid on its page (mesh_alt.py asks a creature that has a `charted`; uv_charts.py lays each
chart flat). Its body is cut as a body is, at its joints, each limb opened along the side nobody looks at, a hand into its palm and its
back, a foot into its sole and its upper side; the head into the face, whole from ear to ear, the skull under the hair and the crown, the
neck, the ears and their lobes, and the mouth's inside; the crown's band and each of its spires into an outside and an inside; the halo into its
four faces. What is of cloth or hair is a sheet and lies flat of itself: the skirt in four gores, the mantle in two.
"""

from __future__ import annotations

from functools import partial

import numpy as np

import great_ones_body as body
import great_ones_hands as hands
import great_ones_mouth as mouth
import great_ones_regalia as regalia
import great_ones_shells as shells
from tube_dress import _project

GORES = {'skirt': 4, 'mantle': 2}  # how many lengths a sheet is cut into, across
SHEETS = [n for n in shells.PARTS if n not in ('trunk', 'legL', 'legR')]
BAND = 0.13  # how high the crown's band goes before its spires part, along the crown
LOBE = 0.1335  # a lobe's own middle, across
MORE = [  # the labels past the parts' own
    'skull', 'neck', 'throat', 'hollow', 'mouth', *(a + s + b for a in ('ear', 'lobe') for s in 'LR' for b in ('out', 'in')),
    *(a + s for a in ('palm', 'sole', 'loin') for s in 'LR'),
    *(a + b for a in ('band', 'nape', 'spire') for b in ('out', 'in')), *(f'halo{b}' for b in ('fore', 'back', 'out', 'in')),
    *(f'{n}{k}' for n in SHEETS for k in range(GORES.get(n, 1))),
]
WRIST = (0.7223, 2.0977, 0.0285)
PALM = np.array([-0.9049, -0.4017, 0.1409])
SOLE = np.array([(0.084, 0.285, -0.330), (0.105, 0.130, -0.080), (0.117, 0.052, 0.015), (0.125, 0.030, 0.150)])  # a line through the foot, between its two sides
_KEPT = {}


def _along(line, c):
    """The nearest place of each point on a line of points, and the line's way there."""
    line = np.asarray(line, float)
    ends = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
    s = np.clip(_project(line, c), 0.0, ends[-1])
    on = np.stack([np.interp(s, ends, line[:, k]) for k in range(3)], 1)
    k = np.clip(np.searchsorted(ends, s, side='right') - 1, 0, len(line) - 2)
    way = np.diff(line, axis=0)[k]
    return on, way / np.linalg.norm(way, axis=1, keepdims=True)


def _toward(line, c, way):
    """How far each point stands off a line toward `way`, square to the line; and how near the line it is."""
    on, t = _along(line, c)
    square = way - (t @ way)[:, None] * t
    return np.einsum('ij,ij->i', c - on, square), np.linalg.norm(c - on, axis=1)


def _in_palm(c):
    """Which triangles of the left hand are on the palm's side of its bones."""
    off = [_toward([WRIST, *hands.line(f)], c, PALM) for f in hands.JOINTS]
    near = np.argmin([d for _, d in off], axis=0)
    return np.array([o for o, _ in off])[near, np.arange(len(c))] > 0.0


def _across(name, corner):
    """How far across a sheet each triangle lies, 0..1, by its corners' own places on it."""
    if name not in _KEPT:
        from scipy.spatial import cKDTree
        s = shells.sheet(name)
        _KEPT[name] = cKDTree(s.mesh()[0]), s.grid(s.across, s.down)[0]
    tree, places = _KEPT[name]
    u = places[tree.query(corner.reshape(-1, 3))[1]].reshape(-1, 3)
    if shells.sheet(name).closed:
        u = u[:, :1] + (u - u[:, :1] + 0.5) % 1.0 - 0.5
    return u.mean(1) % 1.0


def _spires(p, tris, at):
    """For each triangle of the crown (`p` upright on its own seat): whether it is of a spire, and whether it lies on the crown's outside:
    of a spire, on the outer side of its own middle line, for a spire's flanks face every way."""
    import uv_charts
    c = p[tris].mean(1)
    spire = at & (c[:, 1] > BAND)
    out = np.zeros(len(tris), bool)
    n = np.cross(p[tris[:, 1]] - p[tris[:, 0]], p[tris[:, 2]] - p[tris[:, 0]])
    out[at] = n[at, 0] * c[at, 0] + n[at, 2] * c[at, 2] > 0.0
    piece = uv_charts._pieces(np.where(spire, 1, 0), uv_charts._edges(tris), len(tris))
    for k in np.unique(piece[spire]):
        of = piece == k
        q = p[np.unique(tris[of])]
        foot = q[q[:, 1] < q[:, 1].min() + 0.05].mean(0)
        way = foot * [1.0, 0.0, 1.0]
        out[of] = _toward([foot, q[q[:, 1].argmax()]], c[of], way / np.linalg.norm(way))[0] > 0.0
    return spire, out


# ---- the rules by which what is not left to Blender is laid

def _angles(d):
    """The angles of triangles' corners about an axis (from +z toward +x), each triangle's whole wherever the turn is cut."""
    a = np.arctan2(d[:, 0], d[:, 1]).reshape(-1, 3)
    c = d.reshape(-1, 3, 2).mean(1)
    middle = np.arctan2(c[:, 0], c[:, 1])[:, None]
    return (middle + (a - middle + np.pi) % (2.0 * np.pi) - np.pi).reshape(-1)


def _pressed(points):
    """A small thin thing pressed flat, on the plane it lies nearest."""
    c = points - points.mean(0)
    return c @ np.linalg.svd(c, full_matrices=False)[2][:2].T


def _rolled(axis, r, points):
    """A tube rolled open, cut behind: `axis(height)` its middle (x, z), `r` its radius."""
    return np.stack([_angles(points[:, [0, 2]] - axis(points[:, 1])) * r, points[:, 1]], 1)


def _neck(y):
    return np.stack([np.zeros(len(y)), body._axis(y)], 1)


def _loin(side, y):
    k = (y - body.KNEE[1]) / (body.HIP[1] - body.KNEE[1])
    return np.stack([side * (body.KNEE[0] + (body.HIP[0] - body.KNEE[0]) * k), body.KNEE[2] + (body.HIP[2] - body.KNEE[2]) * k], 1)


def _lobe(inner, points):
    """Half a lobe unrolled about its own middle: it is oval, broad from front to back (great_ones_body.py `_lobed`)."""
    q = body.own(points)
    deep = np.interp(q[:, 1], (0.560, 0.585, 0.610, 0.650, 0.690, 0.730), (0.010, 0.0165, 0.0175, 0.0125, 0.0145, 0.0230))
    thick = np.interp(q[:, 1], (0.560, 0.590, 0.650, 0.730), (0.007, 0.0095, 0.0075, 0.0085))
    across = (np.abs(q[:, 0]) - 0.1055) / thick * (-1.0 if inner else 1.0)
    turn = np.arctan2((q[:, 2] + 0.034 - 0.006 * np.sin(12.0 * (0.72 - q[:, 1]))) / deep, across)
    k = (np.arange(24) + 0.5) / 24
    t = turn[:, None] * k
    return np.stack([turn * np.hypot(thick[:, None] * np.sin(t), deep[:, None] * np.cos(t)).mean(1), q[:, 1]], 1) * body.SIZE


def _ring(face, points):
    """One face of the halo as a straight strip."""
    wide, middle, lean = regalia.RING
    p = regalia._turned(points - middle, -lean)
    return np.stack([_angles(p[:, :2]) * wide / 2, np.hypot(p[:, 0], p[:, 1]) if face in ('fore', 'back') else p[:, 2]], 1)


# ---- the labels

def charted(names, points, tris, part):
    """A label for each triangle, from its part's own (`names`, the parts in order) on: the page's first charts."""
    of = shells.of(points, tris)[tris[:, 0]]
    corner = points[tris]
    c = corner.mean(1)
    n = np.cross(corner[:, 1] - corner[:, 0], corner[:, 2] - corner[:, 0])
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    out = np.asarray(part, int).copy()
    label = {m: len(names) + i for i, m in enumerate(MORE)}
    is_ = {m: part == names.index(m) for m in ('crown', 'halo', 'head', 'handL', 'handR', 'footL', 'footR')}
    side = np.where(c[:, 0] > 0.0, 1.0, -1.0)
    a, y, z, face = np.abs(c[:, 0]), c[:, 1], c[:, 2], n[:, 0] * side

    for name in SHEETS:
        at = (of == shells.PARTS.index(name)) & ~is_['crown'] & ~is_['halo']
        out[at] = label[name + '0'] + (_across(name, corner[at]) * GORES.get(name, 1)).astype(int)

    out[is_['head'] & (y > 3.86) & (z < 0.02 + 0.18 * np.maximum(y - 4.10, 0.0))] = label['skull']  # behind the ears, and under the crown
    out[is_['head'] & (y < 3.90) & (z < 0.075)] = label['hollow']  # between the jaw's corner and the ear
    out[is_['head'] & (n[:, 1] < -0.35) & (y < 3.80) & (z < 0.205)] = label['throat']  # under the jaw
    out[is_['head'] & (y < 3.735) & (z < 0.115 + 0.4 * (y - 3.62))] = label['neck']
    lobe = is_['head'] & (a > 0.105) & (y < 3.925) & (z < 0.09) & (z > -0.02)
    ear = is_['head'] & (a > 0.1285) & (y > 3.90) & (y < 4.12) & (np.abs(z + 0.01) < 0.085) | lobe & (y > 3.865)
    lobe &= y <= 3.865
    for s, m in (('L', side > 0), ('R', side < 0)):
        for name, at, outer in (('ear', ear & m, face > -0.15), ('lobe', lobe & m, a > LOBE)):
            out[at] = np.where(outer[at], label[f'{name}{s}out'], label[f'{name}{s}in'])
        at = is_['hand' + s]
        mirrored = c[at] * [1.0 if s == 'L' else -1.0, 1.0, 1.0]
        out[at] = np.where(_in_palm(mirrored), label['palm' + s], out[at])
        at = is_['foot' + s]
        mirrored = c[at] * [1.0 if s == 'L' else -1.0, 1.0, 1.0]
        under = (_toward(SOLE, mirrored, np.array([0.0, -1.0, 0.0]))[0] > 0.0) & (mirrored[:, 1] < 0.32)
        out[at] = np.where(under, label['sole' + s], out[at])
        out[(of == shells.PARTS.index('leg' + s)) & (y > 1.38) & ~is_['crown'] & ~is_['halo']] = label['loin' + s]
    out[is_['head'] & (mouth.inside(points)[tris].mean(1) > 0.5)] = label['mouth']

    at = is_['crown']
    p = regalia._turned(points - regalia.SITS, -regalia.TILT)
    spire, outside = _spires(p, tris, at)
    behind = p[tris].mean(1)[:, 2] < 0.0
    out[at] = np.where(spire, label['spireout'], np.where(behind, label['napeout'], label['bandout']))[at] + ~outside[at]
    wide, middle, lean = regalia.RING
    p, m = regalia._turned(c - middle, -lean), regalia._turned(n, -lean)
    at = is_['halo']
    out[at] = np.select([m[at, 2] > 0.5, m[at, 2] < -0.5, m[at, 0] * p[at, 0] + m[at, 1] * p[at, 1] > 0.0],
                        [label['halofore'], label['haloback'], label['haloout']], label['haloin'])
    return out


def stretch(names):
    """What a chart bears before it is cut again (uv_charts.unwrap); the tubes no eye reaches, the halo, the crown's
    spires and the lobes are laid by rule, and the face, which bears its little stretch, is not cut again."""
    label = {m: len(names) + i for i, m in enumerate(MORE)}
    laid = {label['neck']: partial(_rolled, _neck, 0.080)}
    laid.update({label['loin' + s]: partial(_rolled, partial(_loin, 1.0 if s == 'L' else -1.0), 0.085) for s in 'LR'})
    laid.update({label['halo' + f]: partial(_ring, f) for f in ('fore', 'back', 'out', 'in')})
    laid.update({label[a]: _pressed for a in ('spireout', 'spirein')})
    laid.update({label[f'lobe{s}{b}']: partial(_lobe, b == 'in') for s in 'LR' for b in ('out', 'in')})
    laid.update({names.index('head'): None, label['skull']: None})
    return {'low': 0.12, 'high': 5.0, 'pull': 2.2, 'rounds': 6, 'laid': laid}
