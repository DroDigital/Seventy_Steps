"""
The Shunned House entity's vapour (its sheet, docs/creature_models/shunned_house_entity.md): "a vaporous corpse-light, yellow and
diseased, which bubbled and lapped to a gigantic height in vague outlines half-human and half-monstrous, through which I could see the
chimney and fireplace beyond", "the rugose insect-like head dissolved at the top to a thin stream of mist which curled putridly about".
Built as the Colour's licks were (colour_out_of_space.py; formkit.py): sheets of vapour, each in its own plane through an axis and
moving only in it, so none can pass through another; densest by the axis and all but nothing at the edge. Their outlines together are
a stooped giant's (`FIGURE`): broad at its foot where it steams out of the floor, a narrower middle, shoulders, the left one heaped
higher (half-monstrous), two vague arms let hang; licks behind it lap up past its head. Low currents creep over the floor round it
(`CREEP`, on one bone that turns, `lap`: its close blow laps them round). A thread of mist leaves the crown of the head (a mesh,
shunned_house_entity_clay.py) and curls up and away. Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

from formkit import Ribbon, path_rows, stations
from rig import euler, quat

INNER = 0.05  # how far from the axis every sheet begins
SPINE = [('v1', 0.6), ('v2', 1.3), ('v3', 1.95), ('v4', 2.45)]
STOOP = 0.05  # metres a metre the axis leans forward as it rises (stooped)
# Its figure, by height: half its breadth (x) and half its depth (z), the left shoulder heaped higher than the right.
FIGURE = [(0.45, 0.66, 0.6), (0.8, 0.56, 0.47), (1.2, 0.48, 0.38), (1.6, 0.6, 0.4), (2.0, 0.84, 0.46), (2.3, 1.0, 0.5), (2.52, 0.8, 0.42), (2.7, 0.34, 0.3)]
HUMP = (2.42, 0.32)  # where its left shoulder is heaped up, and by how much more

# The licks: the angle of its plane from ahead toward its left, its foot, its top, and what makes its edge its own. Those behind lap past the head.
LICKS = [(12, 0.46, 2.5, 0.4), (46, 0.5, 2.62, 1.7), (96, 0.47, 2.86, 2.9), (126, 0.52, 3.3, 4.3), (157, 0.48, 3.62, 5.2),
         (196, 0.46, 3.42, 0.9), (228, 0.5, 3.05, 2.2), (262, 0.47, 2.56, 3.6), (300, 0.5, 2.44, 4.9), (334, 0.46, 2.66, 5.8)]
ARMS = [('gropeL', 68, [(0.98, 1.18), (1.2, 1.2), (1.5, 1.12), (1.8, 1.05), (2.05, 1.02), (2.3, 0.98), (2.48, 0.8)]),  # its vague arms, let hang
        ('gropeR', 288, [(0.82, 1.22), (1.06, 1.26), (1.38, 1.16), (1.7, 1.08), (1.98, 1.04), (2.22, 1.0), (2.4, 0.78)])]  # (the right lower, longer)
# The currents over the floor: the angle of its middle, half its breadth (degrees), then (how far out, its height there).
CREEP = [('creep0', 0, 13, [(0.4, 0.3), (0.7, 0.21), (1.0, 0.15), (1.3, 0.11), (1.6, 0.09), (1.85, 0.08)]),  # (ahead: the one that laps furthest)
         ('creep1', 62, 12, [(0.4, 0.28), (0.66, 0.2), (0.92, 0.13), (1.16, 0.1), (1.36, 0.08)]),
         ('creep2', 118, 13, [(0.4, 0.3), (0.7, 0.19), (0.98, 0.13), (1.24, 0.1), (1.46, 0.08)]),
         ('creep3', 178, 12, [(0.4, 0.27), (0.62, 0.19), (0.86, 0.13), (1.08, 0.1), (1.26, 0.08)]),
         ('creep4', 242, 13, [(0.4, 0.29), (0.7, 0.2), (1.0, 0.14), (1.28, 0.1), (1.52, 0.08)]),
         ('creep5', 300, 12, [(0.4, 0.28), (0.64, 0.19), (0.9, 0.13), (1.12, 0.1), (1.3, 0.08)])]
CROWN = np.array([0.0, 2.97, 0.13])  # the top of the head, where the mist leaves it
MIST = [CROWN, CROWN + (0.04, 0.2, 0.05), CROWN + (0.12, 0.42, 0.1), CROWN + (0.1, 0.62, 0.2), CROWN + (-0.02, 0.8, 0.26),
        CROWN + (-0.14, 0.96, 0.2), CROWN + (-0.18, 1.1, 0.06)]  # its thread, curling up and over its face (the licks behind rise higher)
MIST_W = [0.2, 0.18, 0.15, 0.12, 0.09, 0.06, 0.04]
FUMES = [('fume1', 1), ('fume2', 3), ('fume3', 5)]  # the mist's bones: at which of its points


def axis(y):
    """The axis the sheets stand out from: stooped, leaning forward as it rises."""
    return np.array([0.0, y, STOOP * max(0.0, y - 0.6)])


def way(deg):
    a = np.radians(deg)
    return np.array([np.sin(a), 0.0, np.cos(a)])


def across(deg):
    a = np.radians(deg)
    return np.array([np.cos(a), 0.0, -np.sin(a)])


def chimney(y):
    """How far out from the axis the licks stand above its shoulders: they rise round the head and leave the mist off its crown its
    own way up between them."""
    t = min(1.0, max(0.0, (y - 2.72) / 0.4))
    return 0.42 * t * t * (3 - 2 * t)


def figure(deg, y):
    """How far out its figure is at height `y` in the direction `deg`: its round there, the left shoulder heaped."""
    ys = [r[0] for r in FIGURE]
    a = float(np.interp(y, ys, [r[1] for r in FIGURE]))
    b = float(np.interp(y, ys, [r[2] for r in FIGURE]))
    s, c = np.sin(np.radians(deg)), np.cos(np.radians(deg))
    r = 1.0 / np.sqrt((s / a) ** 2 + (c / b) ** 2)
    hump = HUMP[1] * max(0.0, s) ** 2 * np.exp(-((y - HUMP[0]) / 0.22) ** 2)
    return r + hump


def _outline(deg, foot, top, seed, rows=9):
    """A lick's outline, (height, how far out): the figure's round, uneven at its edge ("bubbled and lapped"), thinning to its tip."""
    pts = []
    for i in range(rows):
        t = i / (rows - 1)
        y = foot + (top - foot) * t ** 0.92
        r = figure(deg, min(y, 2.7)) * (1.0 + 0.16 * np.sin(7.0 * t + seed) + 0.08 * np.sin(17.0 * t + 2.0 * seed))
        if y > 2.45:  # above the shoulders it narrows to a tongue of vapour
            r *= max(0.18, 1.0 - (y - 2.45) / (max(top, 2.7) - 2.3))
        r *= 1.0 - 0.75 * max(0.0, (t - 0.82) / 0.18) ** 1.5  # its tip
        pts.append((round(y, 3), round(max(0.12, float(r)) + chimney(y), 3)))
    return pts


SHEETS = [(f'reek{k}', 'vapour', deg, _outline(deg, foot, top, seed)) for k, (deg, foot, top, seed) in enumerate(LICKS)] + \
         [(name, 'vapour', deg, outline) for name, deg, outline in ARMS]


def _thirds(outline):
    y0, y1 = outline[0][0], outline[-1][0]
    ys = [y0, y0 + (y1 - y0) / 3, y0 + 2 * (y1 - y0) / 3]
    rs = np.interp(ys, [p[0] for p in outline], [p[1] for p in outline])
    return list(zip(ys, rs))


def build(sk):
    """The vapour's bones: the whole of it (`reek`), its axis, each sheet's three, the currents' turning bone and theirs, the head and the mist."""
    sk.bone('reek', 'root', (0.0, 0.1, 0.0))
    parent = 'reek'
    for name, y in SPINE:
        sk.bone(name, parent, axis(y))
        parent = name
    sk.bone('head', 'v4', (0.0, 2.6, 0.12))
    parent = 'head'
    for name, k in FUMES:
        sk.bone(name, parent, MIST[k])
        parent = name
    for name, _, deg, outline in SHEETS:
        parent = 'reek'
        for c, (y, r) in zip('abc', _thirds(outline)):
            sk.bone(name + c, parent, axis(y) + way(deg) * r)
            parent = name + c
    sk.bone('lap', 'root', (0.0, 0.02, 0.0))
    for name, deg, _, path in CREEP:
        parent = 'lap'
        for c, k in zip('abc', (0, len(path) // 3, 2 * len(path) // 3)):
            r, y = path[k]
            sk.bone(name + c, parent, np.array([0.0, y, 0.0]) + way(deg) * r)
            parent = name + c


def _drawn(outline, margin=0.05):
    """How far each of a sheet's three bones may be drawn in toward the axis (at `narrow` 1): no further than the nearest of the rows
    it carries (between its neighbours' stations; the last, every row above it) is out from the axis, so no edge ever passes it."""
    ys = [y for y, _ in _thirds(outline)]
    slack = [(y, r - INNER - chimney(y) - margin) for y, r in outline]
    out = []
    for i in range(3):
        lo = ys[i - 1] if i else -9.0
        hi = ys[i + 1] if i < 2 else 9.0
        out.append(max(0.0, min(s for y, s in slack if lo <= y <= hi)))
    return out


TRUNK = stations([(y, n) for n, y in SPINE])


def _sheet(name, part, deg, outline, arm=False):
    edge = stations([(y, name + c) for c, (y, _) in zip('abc', _thirds(outline))])
    rows = []
    for i, (y, r) in enumerate(outline):
        t = i / (len(outline) - 1)
        there = (0.4 + 0.6 * t / 0.18) if t < 0.18 else 1.0 - ((t - 0.18) / 0.82) ** 1.7
        rows.append(((axis(y) + way(deg) * (INNER + chimney(y)), TRUNK(y), 0.9 * there, t), (axis(y) + way(deg) * r, edge(y), (0.45 if arm else 0.3) * there, t)))
    return Ribbon(name, part, rows, light=True)


def _creep(name, deg, half, path):
    ks = [0, len(path) // 3, 2 * len(path) // 3]
    bones = stations([(-path[k][0], name + c) for c, k in zip('abc', ks)])
    rows = []
    for i, (r, y) in enumerate(path):
        t = i / (len(path) - 1)
        h = np.radians(half) * (1.0 - 0.7 * t)
        a = np.radians(deg)
        left = np.array([np.sin(a - h) * r, y + 0.02, np.cos(a - h) * r])
        right = np.array([np.sin(a + h) * r, y - 0.01, np.cos(a + h) * r])
        there = 0.92 * (1.0 - t ** 2.2)
        rows.append(((left, bones(-r), there, t), (right, bones(-r), there, t)))
    return Ribbon(name, 'creep', rows, light=True)


def _mist():
    fume = stations([(MIST[k][1], n) for n, k in FUMES] + [(MIST[0][1], 'head')])
    return Ribbon('mist', 'mist', path_rows(MIST, MIST_W, (1.0, 0.0, 0.25), lambda p: fume(p[1]), (0.85, 0.6, 0.0)), light=True)


def ribbons(sk):
    """Its ribbons: the licks and the arms, the currents over the floor, and the mist off its crown."""
    return [_sheet(n, p, d, o, arm=n.startswith('grope')) for n, p, d, o in SHEETS] + [_creep(*c) for c in CREEP] + [_mist()]


def capsules(sk):
    """What a blade passes through: the axis' broad body, each sheet's edge, the currents, the mist (bone: two ends and a radius)."""
    out = {'reek': ((0.0, 0.15, 0.0), tuple(axis(0.6)), 0.55)}
    ys = [y for _, y in SPINE] + [2.62]
    for (name, y), top in zip(SPINE, ys[1:]):
        out[name] = (tuple(axis(y)), tuple(axis(top)), min(0.6, 0.85 * figure(90, y)) if y < 2.4 else 0.4)
    for name, _, deg, outline in SHEETS:
        ends = [axis(y) + way(deg) * r for y, r in _thirds(outline)] + [axis(outline[-1][0]) + way(deg) * outline[-1][1]]
        for j, c in enumerate('abc'):
            out[name + c] = (tuple(np.round(ends[j], 4)), tuple(np.round(ends[j + 1], 4)), 0.14)
    for name, deg, _, path in CREEP:
        ks = [0, len(path) // 3, 2 * len(path) // 3, len(path) - 1]
        ends = [np.array([0.0, path[k][1], 0.0]) + way(deg) * path[k][0] for k in ks]
        for j, c in enumerate('abc'):
            out[name + c] = (tuple(np.round(ends[j], 4)), tuple(np.round(ends[j + 1], 4)), 0.1)
    for (name, k), nxt in zip(FUMES, [3, 5, 6]):
        out[name] = (tuple(MIST[k]), tuple(MIST[nxt]), 0.07)
    return out


def solve(sk, ch, rot, pos):
    """The vapour's channels: `float` (the whole of it, metres), `reek`, the axis' bones, `head` and the fumes (pitch, yaw, roll);
    a sheet's name (how far its foot, middle and top lean out from the axis, degrees: a little in at most); `narrow` (the share of
    their reach every sheet is drawn in toward the axis, in its own plane); `lap` (degrees the currents are turned round); a current's
    name (how far its three bones lift, degrees); `reach` (metres every current is drawn out, its tip the most) and `creep0_out`
    (metres more for the one ahead)."""
    for name in ['reek', 'head'] + [n for n, _ in SPINE] + [n for n, _ in FUMES]:
        v = ch.v(name)
        if np.any(v):
            rot[name] = euler(*v)
    narrow = float(np.asarray(ch.get('narrow', 0.0)).ravel()[0])
    for name, _, deg, outline in SHEETS:
        lean = 0.0
        for c, (y, r), out in zip('abc', _thirds(outline), ch.v(name)):
            out = max(out, -6.0 - lean)  # (never far in: there it would pass the axis)
            lean += out
            if out:
                rot[name + c] = quat(across(deg), out)
        if narrow:  # each of its bones drawn in by its own share (a child's offset is from its parent's)
            ds = _drawn(outline)
            for c, d, before in zip('abc', ds, [0.0] + ds[:2]):
                pos[name + c] = -way(deg) * narrow * (d - before)
    if 'lap' in ch:
        rot['lap'] = euler(0.0, float(np.asarray(ch['lap']).ravel()[0]), 0.0)
    reach = float(np.asarray(ch.get('reach', 0.0)).ravel()[0])
    for name, deg, _, _ in CREEP:
        for c, lift in zip('abc', ch.v(name)):
            if lift:
                rot[name + c] = quat(across(deg), -lift)
        more = reach + (float(np.asarray(ch.get('creep0_out', 0.0)).ravel()[0]) if name == 'creep0' else 0.0)
        if more:
            for c, share in zip('bc', (0.4, 0.6)):
                pos[name + c] = way(deg) * more * share
    if 'float' in ch:
        pos['reek'] = ch.v('float')
        pos['lap'] = np.array([0.0, min(0.0, float(ch.v('float')[1])), 0.0])  # (sunk, its currents sink with it, into the floor)
