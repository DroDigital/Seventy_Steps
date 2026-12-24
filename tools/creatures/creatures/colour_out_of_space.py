"""
The Colour Out of Space ("The Colour Out of Space", 1927): a bodiless form (docs/CREATURE_MODELS.md, "The formats": `form`), the first
horror on the plan. No mesh and no orb (docs/CREATURE_REVIEWS.md §7, decided 2026-12-06: the globule is its seed, not its body): a
skeleton posed by the same clips as every model and, in place of a skin, ribbons of vapour that are lit of themselves (formkit.py). The
sheet is docs/creature_models/colour_out_of_space.md.

The tale's words choose it: "jest a cloud of colour"; "a kind o' smoke"; "some hateful current of vapour"; "the shapeless stream of
unplaceable colour"; "that riot of luminous amorphousness ... seething, feeling, lapping, reaching, scintillating, straining"; the
column "began to weave itself into fantastic suggestions of shape". So nothing of it has an outline that holds: sheets of vapour
standing out from an axis, no two alike in height or breadth, each densest by the axis and all but nothing at
its edge, each breathing out and in on its own time (the column); two that reach out low to either hand (its arms, the column's "reaching"); and three low currents along the ground (the
stream). Every sheet lies in its own plane through the axis and moves only within it, so none can pass through another. Its hue is the
game's (the tale names none): magenta with the green accent. Its left is +x; it faces +z; metres. 3.5 m capsule, 1.5 m about (data/bodies.ts: orb, scale 5).
"""

from __future__ import annotations

import numpy as np

from formkit import Ribbon, stations
from rig import Skeleton, euler, quat

ID = 'colour_out_of_space'
PLAN = 'form'
KIND = 'horror'
HEIGHT, RADIUS = 3.5, 1.5
PAGE = 256
SKINS = ['base']
INNER = 0.05  # how far from the axis every sheet begins: no two meet there
TWIST = 0.0  # degrees a metre the sheets would wind round the axis as they rise: none (wound, a lick leaning out passed through the thinner sheet beside it)
ARM_LIFT = -20.0  # the most an arm lifts above where it rests, degrees (its top stays clear of the axis)
SPINE = [('s0', 0.25), ('s1', 0.9), ('s2', 1.6), ('s3', 2.3), ('s4', 2.9)]

# The licks of the column: the angle of its plane from ahead toward its left (degrees), where its foot is and how high it stands
# (metres), how far out it bellies, and what makes its edge its own. Nowhere mirrored, no two of a height; none stands in a current's
# wedge (a current lifts through it) or within 9 degrees of an arm.
LICKS = [(15, 0.16, 3.3, 1.4, 0.4), (45, 0.28, 2.45, 1.15, 1.7), (70, 0.14, 2.9, 1.25, 2.9), (108, 0.22, 3.46, 1.3, 4.3), (127, 0.12, 2.2, 1.45, 5.2),
         (180, 0.2, 2.75, 1.4, 0.9), (222, 0.14, 3.3, 1.35, 2.2), (244, 0.3, 2.5, 1.1, 3.6), (285, 0.18, 3.05, 1.3, 4.9), (340, 0.24, 2.42, 1.2, 5.8)]
GHOST = 14.0  # beside each lick a thinner sheet of it, so many degrees on, riding the lick's own bones: the two move as one


def _outline(foot, top, out, seed, rows=10, least=0.14):
    """A lick's outline, (height, how far out) from its foot to its tip: a belly low down, thinning upward, its edge uneven."""
    pts = []
    for i in range(rows):
        t = i / (rows - 1)
        belly = (t + 0.04) ** 0.55 * (1.0 - t) ** 0.85 / 0.56
        r = out * belly * (1.0 + 0.2 * np.sin(7.0 * t + seed) + 0.1 * np.sin(15.0 * t + 2.0 * seed))
        pts.append((round(foot + (top - foot) * t ** 0.9, 3), round(min(RADIUS, max(least, float(r))), 3)))
    return pts


# The sheets: name, part, the angle of its plane, then its outline.
SHEETS = [(f'lick{k}', 'column', deg, _outline(foot, top, out, seed)) for k, (deg, foot, top, out, seed) in enumerate(LICKS)] + [
    ('armL', 'armL', 90, [(0.74, 0.35), (0.84, 0.9), (0.94, 1.3), (1.02, 1.44), (1.1, 1.24), (1.22, 0.95), (1.38, 0.72), (1.55, 0.55)]),
    ('armR', 'armR', 270, [(0.7, 0.3), (0.8, 0.85), (0.9, 1.25), (0.98, 1.44), (1.06, 1.26), (1.16, 0.98), (1.3, 0.74), (1.48, 0.52)]),
]
# The stream: three currents lying along the ground under the sheets: name, the angle of its middle, half its breadth (degrees), then
# (how far out, its height there) from where it leaves the column to its end.
STREAMS = [
    ('stream0', 152, 13, [(0.3, 0.3), (0.6, 0.2), (0.9, 0.13), (1.2, 0.1), (1.5, 0.09), (1.72, 0.08)]),
    ('stream1', 206, 11, [(0.3, 0.28), (0.55, 0.19), (0.8, 0.12), (1.0, 0.1), (1.18, 0.08)]),
    ('stream2', 324, 12, [(0.3, 0.3), (0.6, 0.18), (0.85, 0.12), (1.1, 0.09), (1.3, 0.08)]),
]


def axis(y):
    """The axis the sheets stand out from, at height `y`: all but straight (a sheet leans in its own plane; were the axis far from it, a lick leant out would pass through the thinner sheet beside it)."""
    return np.array([0.02 * np.sin(1.9 * y + 0.4), y, 0.015 * np.sin(2.6 * y + 1.1)])


def way(deg, y=0.0):
    """Out from the axis in the plane at `deg`, wound on with the height."""
    a = np.radians(deg + TWIST * y)
    return np.array([np.sin(a), 0.0, np.cos(a)])


def across(deg, y=0.0):
    """The level line square to a sheet's plane: a turn about it leans the sheet out (or lifts a current off the ground)."""
    a = np.radians(deg + TWIST * y)
    return np.array([np.cos(a), 0.0, -np.sin(a)])


def _thirds(outline):
    """Where a sheet's three bones sit along its outer edge: its foot, a third up and two thirds up."""
    y0, y1 = outline[0][0], outline[-1][0]
    ys = [y0, y0 + (y1 - y0) / 3, y0 + 2 * (y1 - y0) / 3]
    rs = np.interp(ys, [p[0] for p in outline], [p[1] for p in outline])
    return list(zip(ys, rs))


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    sk.bone('whorl', 'root', (0, 0.1, 0))  # all of it turns, leans and sinks on this
    parent = 'whorl'
    for name, y in SPINE:
        sk.bone(name, parent, axis(y))
        parent = name
    for name, _, deg, outline in SHEETS:
        parent = 'whorl'
        for c, (y, r) in zip('abc', _thirds(outline)):
            sk.bone(name + c, parent, axis(y) + way(deg, y) * r)
            parent = name + c
    for name, deg, _, path in STREAMS:
        parent = 'whorl'
        for c, k in zip('abc', (0, len(path) // 3, 2 * len(path) // 3)):
            r, y = path[k]
            sk.bone(name + c, parent, np.array([0.0, y, 0.0]) + way(deg) * r)
            parent = name + c
    return sk


def _tip(name):
    """The outermost point of a sheet (an arm's end)."""
    _, _, deg, outline = next(s for s in SHEETS if s[0] == name)
    y, r = max(outline, key=lambda p: p[1])
    return tuple(np.round(axis(y) + way(deg, y) * r, 4))


ANCHORS = {  # a named point on a bone, in the rest pose
    'heart': ('s2', (0.0, 1.75, 0.0)),  # where it is brightest: the bloom and the flare leave from it, and its light is here
    'crown': ('s4', (0.0, 3.3, 0.0)),
    'tipL': ('armLb', _tip('armL')),
    'tipR': ('armRb', _tip('armR')),
    'wisp': ('stream0c', tuple(np.round(np.array([0.0, 0.08, 0.0]) + way(152) * 1.68, 4))),  # the end of the longest current: the piece that comes away leaves here
}

STRIKES = {'colour_bloom': ('heart',), 'colour_flare': ('heart',)}  # the two blows with a sphere of their own are the whole of it flaring: the sphere is about its heart (check.py)
LOOSES = {}  # it throws nothing (2026-12-06: the globules cut)
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}  # a guard broken or a parry are its stagger

PARTS = {  # what the game reads: what performs its blows (data/bossMovesFirst.ts `by`) and what a blade passes through
    'column': ['whorl'] + [n for n, _ in SPINE] + [s[0] + c for s in SHEETS if s[1] == 'column' for c in 'abc'],
    'armL': ['armL' + c for c in 'abc'],
    'armR': ['armR' + c for c in 'abc'],
    'stream': [s[0] + c for s in STREAMS for c in 'abc'],
}
# The layers beside its ribbons (formbuild.py writes them into the file; src/data/formTuning.ts holds how strong each is in the game):
# its light at its heart, the motes it sheds from its tips ("scintillating"), and what of it shimmers.
FORM = {
    'light': [{'anchor': 'heart', 'colour': '#e02090', 'size': 16}],
    'matter': {'kind': 'vapour', 'from': [s[0] for s in SHEETS], 'at': 'tip'},
    'distortion': {'kind': 'shimmer', 'parts': list(PARTS)},
}
JOINED = []
SEVER = {}  # nothing is severed: it has no matter a blade could part for good

CHAINS = []  # none: a chain swings as a weight on a spring, out of its sheet's plane, and the sheets passed through each other (formhit.py); what never rests is keyed in every clip, each sheet in its own plane (`seethe`)


def capsules(sk):
    """A capsule about each bone (the overlay draws them; a part's chain swings toward its far end): bone, two ends, a radius."""
    out = {'whorl': ((0, 0.1, 0), (0, 0.25, 0), 0.5)}
    ys = [y for _, y in SPINE] + [3.4]
    for (name, y), top in zip(SPINE, ys[1:]):
        out[name] = (tuple(axis(y)), tuple(axis(top)), 0.55 if y < 2.3 else 0.35)
    for name, _, deg, outline in SHEETS:
        ends = [axis(y) + way(deg, y) * r for y, r in _thirds(outline)] + [axis(outline[-1][0]) + way(deg, outline[-1][0]) * outline[-1][1]]
        for j, c in enumerate('abc'):
            out[name + c] = (tuple(ends[j]), tuple(ends[j + 1]), 0.14)
    for name, deg, _, path in STREAMS:
        ks = [0, len(path) // 3, 2 * len(path) // 3, len(path) - 1]
        ends = [np.array([0.0, path[k][1], 0.0]) + way(deg) * path[k][0] for k in ks]
        for j, c in enumerate('abc'):
            out[name + c] = (tuple(ends[j]), tuple(ends[j + 1]), 0.1)
    return out


TRUNK = stations([(y, n) for n, y in SPINE])


def _sheet(name, part, deg, outline, bones=None, dense=1.0, free=False):
    """A sheet's rows: its inner edge on the axis' bones, its outer edge on its own three (or those of the lick it goes beside):
    densest by the axis, all but nothing at its outer edge, soft at its foot and gone at its tip: no line of it holds."""
    edge = stations([(y, (bones or name) + c) for c, (y, _) in zip('abc', _thirds(outline))])
    arm = part != 'column'
    rows = []
    for i, (y, r) in enumerate(outline):
        t = i / (len(outline) - 1)
        there = (0.36 + 0.64 * t / 0.2) if t < 0.2 else 1.0 - ((t - 0.2) / 0.8) ** 1.6  # soft at its foot, whole above it, nothing at its tip
        outer = axis(y) + way(deg, y) * max(r, INNER + 0.04)
        inner = axis(y) + way(deg, y) * (min(0.45 * r + 0.12, 0.8 * max(r, INNER + 0.04)) if free else INNER)  # (a thinner sheet begins clear of the axis: by it, it would lie on its lick)
        rows.append(((inner, TRUNK(y), 0.95 * there * dense, t), (outer, edge(y), (0.5 if arm else 0.06) * there * dense, t)))
    return Ribbon(name, part, rows, light=True)


def _ghost(k, deg, foot, top, out, seed):
    """The thinner sheet beside lick `k`: lower, narrower, of another edge, on that lick's bones."""
    main = SHEETS[k][3]
    outline = _outline(foot + 0.12, foot + (top - foot) * 0.8, out * 0.78, seed + 1.3, rows=8, least=0.26)
    ribbon = _sheet(f'veil{k}', 'column', deg + GHOST, outline, bones=f'lick{k}', dense=0.9, free=True)
    assert outline[0][0] >= main[0][0] and outline[-1][0] <= main[-1][0]
    return ribbon


def _stream(name, deg, half, path):
    """A current along the ground: rows across it, narrowing to its end, on its own three bones."""
    ks = [0, len(path) // 3, 2 * len(path) // 3]
    bones = stations([(-path[k][0], name + c) for c, k in zip('abc', ks)])  # (by how far out: the nearest first)
    rows = []
    for i, (r, y) in enumerate(path):
        t = i / (len(path) - 1)
        h = np.radians(half) * (1.0 - 0.75 * t)
        a = np.radians(deg)
        left = np.array([np.sin(a - h) * r, y + 0.03, np.cos(a - h) * r])
        right = np.array([np.sin(a + h) * r, y - 0.02, np.cos(a + h) * r])
        there = 0.95 * (1.0 - t ** 2.2)
        rows.append(((left, bones(-r), there, t), (right, bones(-r), there, t)))
    return Ribbon(name, 'stream', rows, light=True)


def ribbons(sk) -> list[Ribbon]:
    """Its layers of ribbon: the column's licks, its two arms, the thinner sheet beside each lick, and the three currents of the stream (formkit.py)."""
    return [_sheet(n, p, d, o) for n, p, d, o in SHEETS] + [_ghost(k, *lick) for k, lick in enumerate(LICKS)] + [_stream(*s) for s in STREAMS]


# A clip's channels: `float` (the whorl's offset, metres), `whorl` and each spine bone's own turn (pitch, yaw, roll: degrees), a sheet's
# name (how far its foot, its middle and its top lean out from the axis, degrees: never across to a neighbour, and never in past where it rests), and a current's name
# (how far its three bones lift off the ground, degrees).
def solve(sk, ch):
    rot, pos = {}, {}
    for name in ['whorl'] + [n for n, _ in SPINE]:
        v = ch.v(name)
        if np.any(v):
            rot[name] = euler(*v)
    for name, part, deg, outline in SHEETS:
        lean, least = 0.0, (0.0 if part == 'column' else ARM_LIFT)
        for c, (y, _), out in zip('abc', _thirds(outline), ch.v(name)):
            out = max(out, least - lean)  # never in past the axis: there it would pass through every other sheet
            lean += out
            if out:
                rot[name + c] = quat(across(deg, y), out)
    for name, deg, _, _ in STREAMS:
        for c, lift in zip('abc', ch.v(name)):
            if lift:
                rot[name + c] = quat(across(deg), -lift)
    if 'float' in ch:
        pos['whorl'] = ch.v('float')
    return rot, pos, []


def clips(sk):
    import sys
    import colour_out_of_space_arrive as come
    import colour_out_of_space_blows as blows
    import colour_out_of_space_clips as carried
    mod = sys.modules[__name__]
    return carried.clips(sk, mod) + [come.arrive(sk, mod)] + blows.clips(sk, mod)
