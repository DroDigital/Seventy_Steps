"""The game's own symbol face, Seventy Signs (2026-12-23): every mark the interface prints that is no letter, drawn here in code.

Each mark is a function that returns a shapely shape in a box a hundred units wide and tall, y up, which `build_fonts.py` puts on
the line beside the figures. The pen is `brush`: a line that swells and thins as an engraver's does, so that the marks sit with
Vollkorn and the Fell types and not with a system's symbols. `SIGNS` says which character prints which mark: the characters the
game's words already use (an arrow, a lozenge, a star-stone), then the interface's own from U+E000 on, each named in
`src/ui/signs.ts`.
"""

from math import cos, hypot, pi, sin

from shapely.affinity import rotate, scale, translate
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union

U = unary_union


def curve(points, closed=False, n=14):
    """A Catmull-Rom curve through the points."""
    p = list(points)
    if len(p) < 3 and not closed:
        return p
    q = [p[-1], *p, p[0], p[1]] if closed else [p[0], *p, p[-1]]
    out = []
    for i in range(1, len(q) - 2):
        a, b, c, d = q[i - 1], q[i], q[i + 1], q[i + 2]
        for k in range(n):
            t = k / n
            out.append(tuple(0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3) for j in (0, 1)))
    if not closed:
        out.append(p[-1])
    return out


def brush(points, widths, smooth=True, closed=False):
    """A stroke through the points, as wide at each as `widths` says (spread evenly along it)."""
    line = curve(points, closed) if smooth else list(points)
    if closed:
        line = [*line, line[0]]
    if isinstance(widths, (int, float)):
        widths = [widths, widths]
    run = [0.0]
    for a, b in zip(line, line[1:]):
        run.append(run[-1] + hypot(b[0] - a[0], b[1] - a[1]))
    total = run[-1] or 1
    def wide(s):
        f = s / total * (len(widths) - 1)
        i = min(int(f), len(widths) - 2)
        return widths[i] + (widths[i + 1] - widths[i]) * (f - i)
    parts = []
    for (a, sa), (b, sb) in zip(zip(line, run), zip(line[1:], run[1:])):
        parts.append(U([Point(a).buffer(max(0.05, wide(sa) / 2), 12), Point(b).buffer(max(0.05, wide(sb) / 2), 12)]).convex_hull)
    return U(parts)


def ring(x, y, r, w, ry=None):
    ry = ry or r
    return scale(Point(0, 0).buffer(1, 48), r + w / 2, ry + w / 2, origin=(0, 0)).difference(scale(Point(0, 0).buffer(1, 48), r - w / 2, ry - w / 2, origin=(0, 0))).buffer(0) if (x, y) == (0, 0) else translate(ring(0, 0, r, w, ry), x, y)


def disc(x, y, r, ry=None):
    return translate(scale(Point(0, 0).buffer(1, 48), r, ry or r, origin=(0, 0)), x, y)


def poly(*points):
    return Polygon(points).buffer(0)


def bowed(points, sag):
    """A polygon whose sides bow in (sag > 0) or out toward its middle, as a printer's lozenge does."""
    cx, cy = sum(p[0] for p in points) / len(points), sum(p[1] for p in points) / len(points)
    out = []
    for i, a in enumerate(points):
        b = points[(i + 1) % len(points)]
        m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        c = (m[0] + (cx - m[0]) * sag * 2, m[1] + (cy - m[1]) * sag * 2)
        for k in range(16):
            t = k / 16
            out.append(tuple((1 - t) ** 2 * a[j] + 2 * t * (1 - t) * c[j] + t * t * b[j] for j in (0, 1)))
    return Polygon(out).buffer(0)


def star(x, y, r, inner, n=5, turn=90, sag=0.0):
    pts = []
    for i in range(2 * n):
        a = (turn + i * 180 / n) * pi / 180
        q = r if i % 2 == 0 else inner
        pts.append((x + cos(a) * q, y + sin(a) * q))
    return bowed(pts, sag) if sag else Polygon(pts).buffer(0)


# ---------------------------------------------------------------- the marks the words use

def arrow(turn):
    shaft = brush([(6, 50), (50, 51), (84, 50)], [3, 8, 6])
    head = U([brush([(94, 50), (78, 57), (62, 74)], [9, 8, 2]), brush([(94, 50), (78, 43), (62, 26)], [9, 8, 2])])
    return rotate(U([shaft, head]), turn, origin=(50, 50))


def minus():
    return box(12, 45, 88, 53)


def least():
    return U([brush([(18, 84), (80, 58), (18, 32)], [6, 9, 6], smooth=False), box(18, 12, 80, 19)])


def most():
    return scale(least(), -1, 1, origin=(49, 50))


def triangle(filled, turn=0):
    t = [(50, 88), (94, 14), (6, 14)]
    s = bowed(t, 0.05) if filled else Polygon(t).buffer(2, join_style=1).difference(Polygon(t).buffer(-7))
    return rotate(s, turn, origin=(50, 48))


def wedge():
    return bowed([(14, 66), (86, 66), (50, 26)], 0.05)


def lozenge(filled):
    pts = [(50, 96), (86, 50), (50, 4), (14, 50)]
    s = bowed(pts, 0.07)
    return s if filled else s.difference(bowed([(50, 80), (73, 50), (50, 20), (27, 50)], 0.07))


def square(filled):
    s = box(12, 12, 88, 88)
    return s if filled else s.difference(box(22, 22, 78, 78))


def circle():
    return ring(50, 50, 38, 10)


def cross():
    return U([brush([(14, 86), (50, 50), (86, 14)], [7, 10, 7], smooth=False), brush([(86, 86), (50, 50), (14, 14)], [7, 10, 7], smooth=False)])


def tick():
    return brush([(12, 50), (24, 40), (38, 18), (58, 58), (92, 92)], [4, 11, 12, 7, 2])


def star_stone():
    """The Elder Things' star-stone: five blunt arms and a mark cut in its middle."""
    s = star(50, 48, 52, 21, sag=0.05).buffer(-3, join_style=1).buffer(4, join_style=1)
    return s.difference(star(50, 48, 14, 6.4, turn=-90)).buffer(0)


def echo():
    """Echoes: a spark with four long points, a lesser one at its shoulder."""
    big = star(46, 47, 50, 9, n=4, sag=0.12)
    small = star(84, 84, 15, 3.4, n=4, sag=0.12)
    return U([big, small])


def insight():
    """The mind's eye: an almond lid, the iris and its slit."""
    lid = U([brush([(2, 48), (24, 68), (50, 76), (76, 68), (98, 48)], [2, 8, 9, 8, 2]), brush([(2, 48), (24, 30), (50, 22), (76, 30), (98, 48)], [2, 6, 7, 6, 2])])
    iris = disc(50, 49, 17.5).difference(disc(50, 49, 5, 12.5))
    rays = [brush([(50 + cos(a) * 34, 50 + sin(a) * 36), (50 + cos(a) * 45, 50 + sin(a) * 50)], [5, 1]) for a in (pi * 0.5, pi * 0.33, pi * 0.67)]
    return U([lid, iris, *rays])


# ---------------------------------------------------------------- the interface's own

def elder_sign():
    """Lovecraft's own: a branch, the strokes of the game's Elder Sign (src/ui/skins/offering.ts)."""
    stem = brush([(50, 2), (49, 40), (51, 70), (50, 99)], [7, 8.5, 7, 2])
    out = [stem]
    for y, l, up in ((26, 26, 21), (46, 31, 25), (66, 25, 22)):
        out.append(brush([(50, y), (50 - l * 0.55, y + up * 0.42), (50 - l, y + up)], [7, 6, 1.6]))
        if y != 46:
            out.append(brush([(50, y + 4), (50 + l * 0.55, y + 4 + up * 0.42), (50 + l, y + 4 + up)], [7, 6, 1.6]))
    out.append(brush([(50, 48), (68, 56), (83, 74)], [7, 6, 1.6]))
    return U(out)


def shard():
    """A splinter of the Shining Trapezohedron: a tall cut stone, its edges left open."""
    body = poly((46, 100), (74, 74), (66, 14), (44, 0), (24, 26), (30, 80))
    cuts = [brush([(46, 98), (52, 66), (44, 2)], [3, 5, 3], smooth=False), brush([(31, 78), (52, 66), (73, 73)], [3, 5, 3], smooth=False), brush([(25, 27), (47, 24), (65, 16)], [3, 4.4, 3], smooth=False)]
    return body.difference(U(cuts))


def syringe():
    """West's Reagent: the glass and its needle, lying aslant."""
    barrel = box(38, 34, 62, 80).difference(box(44, 40, 56, 74))
    full = box(44, 40, 56, 58)
    parts = [barrel, full, box(47, 80, 53, 93), box(38, 91, 62, 98), box(33, 78, 67, 84), poly((44, 34), (56, 34), (51.5, 24), (48.5, 24)), poly((48.4, 25), (51.6, 25), (50, 0))]
    return rotate(U(parts), -38, origin=(50, 50))


def vial():
    """Laudanum: a stoppered bottle, half full."""
    glass = curve([(42, 78), (41, 66), (24, 50), (20, 28), (26, 6), (50, 2), (74, 6), (80, 28), (76, 50), (59, 66), (58, 78)], n=10)
    body = Polygon(glass).buffer(0)
    inner = body.buffer(-6.5)
    level = inner.intersection(box(0, 0, 100, 34))
    return U([body.difference(inner), level, box(37, 78, 63, 84), poly((42, 86), (58, 86), (61, 98), (39, 98))])


def flask():
    """A flask of lamp oil: a tin with a spout."""
    body = poly((20, 4), (80, 4), (76, 52), (58, 68), (42, 68), (24, 52)).buffer(2, join_style=1)
    drop = Polygon(curve([(50, 46), (61, 27), (50, 15), (39, 27)], closed=True)).buffer(0)
    return U([body.difference(drop), box(41, 72, 59, 80), brush([(58, 77), (76, 82), (88, 96)], [6, 6, 3])])


def cartridge():
    round_ = U([box(24, 6, 42, 54), Polygon(curve([(24, 58), (25, 78), (33, 96), (41, 78), (42, 58)], n=10)).buffer(0), box(21, 0, 45, 5)])
    return U([round_, translate(round_, 34, 0)])


def blade():
    b = U([poly((50, 100), (57, 88), (55, 34), (45, 34), (43, 88)).difference(box(49, 40, 51, 86)), brush([(28, 30), (50, 33), (72, 30)], [4, 7, 4]), box(46.4, 8, 53.6, 30), disc(50, 5, 6)])
    return rotate(b, -42, origin=(50, 50))


def revolver():
    parts = [box(4, 60, 62, 70), box(4, 70, 8, 75), box(40, 46, 66, 74), poly((62, 72), (82, 72), (90, 80), (84, 58), (98, 14), (78, 8), (70, 46), (60, 46)), ring(58, 40, 10, 4)]
    return U(parts).difference(U([box(46, 55, 50, 65), box(55, 55, 59, 65)]))


def relic():
    """A talisman on its cord."""
    cord = U([brush([(50, 58), (30, 80), (22, 98)], [4, 4, 2]), brush([(50, 58), (70, 80), (78, 98)], [4, 4, 2])])
    disc_ = disc(50, 30, 30).difference(ring(50, 30, 23, 3.4)).difference(star(50, 30, 15, 6.2, n=4, turn=90))
    return U([cord, disc_, ring(50, 61, 5, 4)])


def keepsake():
    """A locket: a small case with a clasp."""
    heart = disc(50, 36, 32, 36)
    return U([heart.difference(ring(50, 36, 25, 3, 29)).difference(brush([(50, 56), (47, 36), (50, 16)], [2, 4, 2])), ring(50, 80, 7, 5), brush([(44, 86), (30, 96)], [4, 2]), brush([(56, 86), (70, 96)], [4, 2])])


def lantern():
    cage = U([box(24, 8, 76, 14), box(26, 60, 74, 66), box(27, 14, 32, 60), box(68, 14, 73, 60), poly((32, 66), (68, 66), (58, 80), (42, 80)), ring(50, 88, 9, 5), box(20, 2, 80, 8)])
    flame = Polygon(curve([(50, 54), (59, 34), (55, 21), (50, 19), (45, 21), (41, 34)], closed=True)).buffer(0)
    return U([cage, flame])


def skull():
    head = U([disc(50, 60, 38, 36), box(32, 14, 68, 44)]).buffer(3).buffer(-3)
    holes = [disc(35, 54, 10, 11), disc(65, 54, 10, 11), poly((50, 44), (56, 32), (44, 32)), box(41.4, 10, 44, 24), box(48.7, 10, 51.3, 24), box(56, 10, 58.6, 24)]
    return head.difference(U(holes)).buffer(0)


def horror():
    """A great head with feelers under it."""
    head = Polygon(curve([(50, 98), (76, 88), (84, 64), (72, 44), (28, 44), (16, 64), (24, 88)], closed=True)).buffer(0)
    eyes = [rotate(disc(35, 62, 9, 4.6), -18), rotate(disc(65, 62, 9, 4.6), 18)]
    arms = [brush([(30, 48), (20, 28), (28, 10), (14, 2)], [11, 9, 6, 2]), brush([(43, 46), (38, 26), (46, 10), (38, 0)], [10, 8, 5, 2]), brush([(57, 46), (62, 26), (54, 10), (62, 0)], [10, 8, 5, 2]), brush([(70, 48), (80, 28), (72, 10), (86, 2)], [11, 9, 6, 2])]
    return U([head, *arms]).difference(U(eyes))


def moon():
    return disc(48, 50, 44).difference(disc(66, 58, 38)).buffer(-0.6).buffer(0.6)


def book():
    left = poly((48, 12), (48, 82), (30, 88), (6, 84), (6, 16), (30, 20))
    right = scale(left, -1, 1, origin=(50, 50))
    lines = [box(14, y, 40, y + 4) for y in (66, 52, 38)] + [box(60, y, 86, y + 4) for y in (66, 52, 38)]
    return U([left, right]).difference(U(lines))


def chart():
    """A map folded in three, a way marked on it."""
    a = poly((4, 14), (34, 24), (34, 92), (4, 82))
    b = poly((37, 24), (63, 14), (63, 82), (37, 92))
    c = poly((66, 14), (96, 24), (96, 92), (66, 82))
    way = [disc(x, y, 3.6) for x, y in ((14, 34), (23, 46), (43, 50), (54, 40), (72, 44))] + [brush([(78, 64), (88, 54)], 5, smooth=False), brush([(88, 65), (78, 53)], 5, smooth=False)]
    return U([a, b, c]).difference(U(way))


def laurel():
    """What one has done: a star in a wreath."""
    out = [star(50, 54, 22, 9.4)]
    for side in (-1, 1):
        out.append(brush([(50, 4), (50 + side * 26, 14), (50 + side * 41, 42), (50 + side * 36, 74)], [2, 4, 3, 1]))
        for k in range(5):
            a = (-62 + k * 25) * pi / 180  # up the ring from its foot
            x, y = 50 + side * cos(a) * 41, 48 + sin(a) * 43
            leaf = Polygon(curve([(0, -10), (5.4, 0), (0, 13), (-5.4, 0)], closed=True)).buffer(0)
            out.append(translate(rotate(leaf, -side * (40 - k * 20), origin=(0, 0)), x + side * 3, y))
    return U(out)


def pair():
    """Two who walk together."""
    def man(x, h, s):
        return U([disc(x, h, 11 * s), Polygon(curve([(x - 20 * s, h - 78 * s + 8), (x - 17 * s, h - 34 * s), (x, h - 15 * s), (x + 17 * s, h - 34 * s), (x + 20 * s, h - 78 * s + 8)], n=10)).buffer(0)])
    front = man(66, 80, 1.0)
    return U([front, man(30, 74, 0.9).difference(front.buffer(5))])


def cog():
    teeth = [rotate(box(44, 80, 56, 98), a, origin=(50, 50)) for a in range(0, 360, 45)]
    return U([*teeth, ring(50, 50, 29, 13), disc(50, 50, 7)])


def quill():
    vane = Polygon(curve([(30, 30), (44, 62), (72, 88), (96, 98), (90, 70), (68, 42), (40, 27)], closed=True)).buffer(0)
    return U([vane.difference(U([brush([(26, 22), (60, 58), (92, 94)], [4, 3.4, 1.4]), brush([(60, 40), (68, 54)], [4, 1]), brush([(46, 32), (54, 46)], [4, 1])])), brush([(6, 2), (18, 14), (32, 32)], [2, 6, 5])])


def door():
    frame = U([box(16, 0, 84, 8), poly((22, 8), (22, 70), (78, 70), (78, 8)).union(disc(50, 70, 28, 26))])
    leaf = U([box(30, 8, 70, 68), disc(50, 68, 20, 18)])
    return U([frame.difference(leaf), poly((34, 8), (34, 68), (58, 60), (58, 2)).difference(disc(53, 34, 3.2))])


def steps():
    """The seventy steps, going down."""
    return U([box(4, 74, 32, 82), box(26, 52, 32, 82), box(26, 52, 54, 60), box(48, 30, 54, 60), box(48, 30, 76, 38), box(70, 8, 76, 38), box(70, 8, 98, 16)])


def heart():
    return Polygon(curve([(50, 78), (68, 92), (90, 80), (88, 52), (50, 6), (12, 52), (10, 80), (32, 92)], closed=True)).buffer(0).difference(brush([(28, 76), (22, 62), (28, 48)], [2, 6, 2]))


def lungs():
    """The breath: three lines of air."""
    return U([brush([(4, 66), (40, 68), (70, 70), (82, 84), (68, 94), (58, 84)], [3, 8, 8, 8, 7, 3]), brush([(10, 46), (50, 48), (84, 48), (97, 60), (90, 70)], [3, 8, 8, 7, 3]), brush([(4, 28), (36, 28), (58, 26), (68, 12), (56, 4), (47, 12)], [3, 8, 8, 8, 7, 3])])


def fist():
    """Might: a closed hand."""
    fingers = [box(18 + k * 16, 44, 32 + k * 16, 84).buffer(-4).buffer(4) for k in range(4)]
    return U([*fingers, poly((18, 40), (80, 40), (84, 28), (72, 12), (70, 0), (30, 0), (30, 12), (18, 28)).buffer(-3).buffer(3), brush([(20, 42), (40, 34), (56, 44)], [10, 12, 8])]).difference(brush([(22, 37), (40, 29), (58, 38)], [1, 4, 1]))


def wheel():
    spokes = [rotate(box(47.6, 50, 52.4, 90), a, origin=(50, 50)) for a in range(0, 360, 45)]
    return U([ring(50, 50, 42, 8), ring(50, 50, 9, 7), *spokes]).difference(disc(50, 50, 4))


def arch():
    """A gate, and the light in it."""
    outer = U([box(12, 0, 88, 56), disc(50, 56, 38, 40)])
    inner = U([box(28, 0, 72, 56), disc(50, 56, 22, 25)])
    return U([outer.difference(inner), star(50, 40, 19, 4, n=4, sag=0.1), box(4, 0, 96, 6)])


def glass():
    """An hourglass."""
    body = U([poly((20, 90), (80, 90), (54, 52), (54, 48), (80, 10), (20, 10), (46, 48), (46, 52))])
    hollow = U([poly((30, 84), (70, 84), (62, 72), (38, 72)), poly((50, 44), (62, 26), (38, 26))])
    return U([body.difference(hollow), box(14, 90, 86, 98), box(14, 2, 86, 10)])


def key_sign():
    return U([ring(28, 66, 18, 9), brush([(40, 54), (84, 10)], 9, smooth=False), brush([(70, 24), (82, 36)], 8, smooth=False), brush([(80, 14), (92, 26)], 8, smooth=False)])


def speaker():
    return U([poly((6, 36), (24, 36), (48, 14), (48, 86), (24, 64), (6, 64)), brush([(60, 34), (66, 50), (60, 66)], [3, 7, 3]), brush([(72, 22), (83, 50), (72, 78)], [3, 7, 3])])


def hand():
    """The printer's fist, that points: the mark beside what is spoken or asked."""
    cuff = poly((2, 22), (20, 26), (20, 74), (2, 78)).difference(box(8, 30, 11, 70))
    palm = Polygon(curve([(22, 28), (22, 70), (40, 78), (58, 70), (94, 66), (97, 58), (92, 52), (62, 52), (64, 40), (60, 26), (44, 20)], closed=True, n=8)).buffer(0)
    folds = [brush([(46, 41), (62, 41)], [1, 3.4]), brush([(46, 31), (59, 31)], [1, 3.4]), brush([(44, 53), (62, 53)], [1, 3.4])]
    return U([cuff, palm.difference(U(folds))])


def tentacle():
    return brush([(20, 2), (34, 30), (70, 40), (82, 66), (62, 88), (40, 78), (44, 60), (58, 62)], [20, 17, 14, 11, 8, 6, 4, 2])


def deep():
    """Deep Slumber: a closed eye, its lashes, and the moon over it."""
    lid = brush([(4, 44), (26, 28), (50, 22), (74, 28), (96, 44)], [2, 7, 9, 7, 2])
    lashes = [brush([(x, y), (x + dx, y - 16)], [6, 1.4]) for x, y, dx in ((20, 30, -8), (35, 24, -4), (50, 21, 0), (65, 24, 4), (80, 30, 8))]
    return U([lid, *lashes, translate(scale(moon(), 0.5, 0.5, origin=(50, 50)), 0, 22)])


def light():
    """Light Slumber: a candle still lit."""
    flame = Polygon(curve([(50, 100), (61, 78), (56, 64), (50, 62), (44, 64), (39, 78)], closed=True)).buffer(0).difference(disc(50, 72, 3.4, 6))
    return U([flame, box(48.6, 54, 51.4, 63), box(39, 14, 61, 54).difference(brush([(57, 54), (56, 40), (57, 30)], [3, 4, 1])), Polygon(curve([(16, 14), (24, 4), (50, 1), (76, 4), (84, 14)], n=10)).buffer(0), brush([(80, 10), (94, 16), (88, 28), (78, 22)], [5, 5, 5, 3])])


def nightmare():
    """Nightmare: the eye wide open, ringed by what looks back."""
    eye = U([brush([(2, 50), (26, 72), (50, 80), (74, 72), (98, 50)], [2, 8, 9, 8, 2]), brush([(2, 50), (26, 28), (50, 20), (74, 28), (98, 50)], [2, 8, 9, 8, 2]), disc(50, 50, 20).difference(poly((50, 67), (54.6, 50), (50, 33), (45.4, 50)))])
    spines = [brush([(50 + cos(a) * 36, 50 + sin(a) * 37), (50 + cos(a) * 44 - sin(a) * 5, 50 + sin(a) * 47 + cos(a) * 5), (50 + cos(a) * 52, 50 + sin(a) * 58)], [8, 5, 1]) for a in (pi * 0.28, pi * 0.5, pi * 0.72, -pi * 0.28, -pi * 0.5, -pi * 0.72)]
    return U([eye, *spines])


def salts():
    """A chemist's paper opened out, its crystals heaped on it."""
    paper = U([brush([(2, 26), (22, 8), (50, 4), (78, 8), (98, 26)], [3, 8, 9, 8, 3]), poly((2, 26), (12, 34), (20, 12)), poly((98, 26), (88, 34), (80, 12))])
    tall = poly((50, 98), (62, 84), (59, 24), (41, 24), (38, 84)).difference(brush([(50, 95), (53, 78), (51, 26)], [2, 4, 3], smooth=False))
    left = poly((22, 66), (33, 60), (37, 24), (20, 24), (14, 52)).difference(brush([(23, 63), (26, 50), (28, 26)], [2, 3.6, 2.6], smooth=False))
    right = poly((76, 76), (86, 60), (80, 24), (63, 24), (66, 66)).difference(brush([(76, 73), (74, 58), (71, 26)], [2, 3.6, 2.6], smooth=False))
    return U([paper, tall, left, right])


def coins():
    """Foreign gold: a coin seen full, a wave struck on it, and two lying under it."""
    face = disc(40, 62, 36).difference(ring(40, 62, 28, 3.4)).difference(brush([(20, 58), (30, 70), (40, 60), (50, 52), (60, 66)], [2, 6, 6, 6, 2]))
    lying = disc(66, 20, 31, 13).difference(ring(66, 22, 21, 3, 7))
    under = brush([(35, 12), (48, 2), (66, -2), (84, 2), (97, 12)], [3, 7, 8, 7, 3])
    return U([face.difference(disc(66, 20, 36, 18)), lying, under])


def ruby():
    """A great cut stone: its table, its crown and the point below."""
    body = poly((24, 88), (76, 88), (99, 62), (50, 2), (1, 62))
    cuts = [brush([(4, 62), (96, 62)], 4.6, smooth=False), brush([(26, 86), (36, 62), (50, 6)], [3, 5, 3], smooth=False), brush([(74, 86), (64, 62), (50, 6)], [3, 5, 3], smooth=False), brush([(50, 87), (36, 62)], [3, 4.4], smooth=False), brush([(50, 87), (64, 62)], [3, 4.4], smooth=False)]
    return body.difference(U(cuts))


def leaf():
    """A leaf torn out of its book, written on, a corner turned."""
    torn = [(20, 98), (17, 88), (23, 80), (15, 70), (21, 60), (14, 50), (22, 40), (15, 29), (21, 20), (16, 10), (20, 2)]
    sheet = poly(*torn, (84, 2), (84, 76), (64, 98))
    lines = [box(33, y, 73, y + 4.6) for y in (56, 43)] + [box(33, 30, 60, 34.6)]
    fold = brush([(63, 97), (64, 77), (83, 76)], [3, 5, 3], smooth=False)
    seal = ring(66, 18, 7, 3.6)
    return U([sheet.difference(U([*lines, fold, disc(66, 18, 11), box(33, 69, 54, 73.6)])), seal])


def drop(x, y, r, tall):
    """A hanging drop: its round foot at (x, y), its point `tall` over it."""
    return U([disc(x, y, r), Polygon(curve([(x - r * 0.97, y + r * 0.25), (x - r * 0.62, y + r * 0.95), (x - r * 0.16, y + tall * 0.72), (x, y + tall), (x + r * 0.16, y + tall * 0.72), (x + r * 0.62, y + r * 0.95), (x + r * 0.97, y + r * 0.25)])).buffer(0)]).buffer(r * 0.5).buffer(-r * 0.5)


def oiled():
    """A blade standing on its point, and what it is wet with running down to it in a drop."""
    blade = poly((60, 100), (73, 88), (70, 28), (53, 4), (47, 20), (47, 92)).difference(brush([(58, 90), (58, 26)], [3, 4.6], smooth=False))
    return U([blade, drop(24, 22, 17, 52), drop(27, 86, 6, 17)])


def bleeding():
    """A wound, its lips open, and what runs from it."""
    lips = Polygon(curve([(1, 92), (26, 101), (56, 95), (82, 78), (99, 53), (74, 62), (48, 72), (24, 82)], closed=True)).buffer(0)
    gape = Polygon(curve([(25, 92), (48, 89), (70, 77), (80, 68), (62, 74), (42, 83)], closed=True)).buffer(0)
    return U([lips.difference(gape), drop(34, 20, 19, 58), drop(69, 24, 11.5, 40)])


def poison():
    """The death cap: gills under its hat, the torn skirt on its stalk, the cup it stands in."""
    hat = Polygon(curve([(4, 55), (12, 74), (29, 91), (49, 100), (71, 93), (88, 77), (96, 57), (73, 48), (50, 45), (26, 47)], closed=True)).buffer(0)
    gills = U([brush([(50 + 8.6 * i, 47.5 + abs(i) * 0.9), (50 + 11 * i, 58 + 0.3 * abs(i)), (50 + 11.4 * i, 65 - 0.55 * i * i)], [4.8, 3.6, 1], smooth=False) for i in range(-3, 4)])
    stalk = poly((42, 48), (43, 30), (38, 8), (62, 8), (57, 30), (58, 48))
    skirt = poly((42, 42), (25, 26), (36, 29), (43, 23), (50, 29), (59, 22), (65, 29), (77, 25), (58, 42)).buffer(1).buffer(-0.4)
    cup = Polygon(curve([(26, 17), (32, 3), (50, -2), (68, 3), (74, 17), (62, 11), (50, 9), (38, 11)], closed=True)).buffer(0)
    return U([hat.difference(gills), stalk, skirt, cup])


def burning():
    """A fire of four tongues, and a fifth of the dark within."""
    out = Polygon(curve([(50, 0), (24, 5), (9, 26), (10, 46), (20, 60), (17, 78), (31, 66), (37, 76), (36, 90), (46, 105), (60, 86), (65, 66), (75, 76), (78, 91), (90, 70), (93, 46), (90, 26), (76, 6)], closed=True)).buffer(0)
    return out.difference(brush([(51, 13), (40, 25), (42, 40), (52, 52), (50, 70)], [14, 17, 12, 7.5, 1.5]))


def freezing():
    """A crystal of frost: a plate of six sides, and from each corner an arm with a barb and a blade at its end."""
    arm = U([brush([(50, 50), (50, 92)], [9, 8.5], smooth=False), poly((50, 104), (57, 93), (50, 80), (43, 93)), brush([(28, 88), (50, 68), (72, 88)], [3.4, 9, 3.4], smooth=False)])
    def plate(r, turn):
        return poly(*((50 + r * cos(i * pi / 3 + turn), 50 + r * sin(i * pi / 3 + turn)) for i in range(6)))
    return U([*(rotate(arm, 60 * i, origin=(50, 50)) for i in range(6)), plate(19, 0)]).difference(plate(8, pi / 6))


def delirium():
    """An eye whose pupil winds in upon itself."""
    lids = U([brush([(-2, 48), (22, 76), (50, 86), (78, 76), (102, 48)], [2, 10, 12, 10, 2]), brush([(-2, 48), (24, 22), (50, 14), (76, 22), (102, 48)], [2, 6.5, 8, 6.5, 2])])
    turn = [(50 + (2 + 25 * t) * cos(t * 3.5 * pi + 2.6), 49 + (2 + 25 * t) * sin(t * 3.5 * pi + 2.6)) for t in (i / 46 for i in range(47))]
    return U([lids, brush(turn, [13, 11, 9, 7.5, 2.6], smooth=False)])


# character: (mark, advance in units of a hundred, how tall it is drawn as a share of the box, name for src/ui/signs.ts or None)
SIGNS = {
    0x2190: (lambda: arrow(180), 96, 0.62, None), 0x2191: (lambda: arrow(90), 74, 0.72, None), 0x2192: (lambda: arrow(0), 96, 0.62, None), 0x2193: (lambda: arrow(-90), 74, 0.72, None),
    0x2197: (lambda: arrow(45), 84, 0.7, None), 0x2212: (minus, 78, 0.62, None), 0x2264: (most, 78, 0.6, None), 0x2265: (least, 78, 0.6, None),
    0x25A0: (lambda: square(True), 88, 0.66, None), 0x25A1: (lambda: square(False), 88, 0.72, None), 0x25B2: (lambda: triangle(True), 82, 0.6, None), 0x25B3: (lambda: triangle(False), 92, 0.72, None),
    0x25BC: (lambda: triangle(True, 180), 82, 0.6, None), 0x25BE: (wedge, 74, 0.6, None), 0x25C6: (lambda: lozenge(True), 72, 0.62, None), 0x25C7: (lambda: lozenge(False), 72, 0.62, None),
    0x25C8: (insight, 110, 0.86, 'insight'), 0x25CB: (circle, 92, 0.72, None), 0x2605: (star_stone, 98, 0.8, 'stone'), 0x2713: (tick, 92, 0.7, None), 0x2715: (cross, 90, 0.68, None), 0x2726: (echo, 100, 0.84, 'echo'),
    0xE000: (elder_sign, 84, 1, 'elder'), 0xE001: (shard, 70, 0.92, 'shard'), 0xE002: (syringe, 100, 1, 'reagent'), 0xE003: (vial, 86, 0.94, 'laudanum'), 0xE004: (flask, 90, 0.92, 'oil'),
    0xE005: (cartridge, 82, 0.86, 'rounds'), 0xE006: (blade, 100, 1, 'blade'), 0xE007: (revolver, 106, 0.94, 'revolver'), 0xE008: (relic, 84, 0.96, 'relic'), 0xE009: (keepsake, 84, 0.94, 'keepsake'),
    0xE00A: (lantern, 84, 0.96, 'lantern'), 0xE00B: (skull, 92, 0.92, 'skull'), 0xE00C: (horror, 94, 0.96, 'horror'), 0xE00D: (moon, 84, 0.88, 'moon'), 0xE00E: (book, 108, 0.94, 'book'),
    0xE00F: (chart, 108, 0.94, 'chart'), 0xE010: (laurel, 104, 0.98, 'laurel'), 0xE011: (pair, 104, 0.96, 'pair'), 0xE012: (cog, 106, 0.94, 'cog'), 0xE013: (quill, 106, 0.96, 'quill'),
    0xE014: (door, 92, 0.96, 'door'), 0xE015: (steps, 108, 0.94, 'steps'), 0xE016: (heart, 98, 0.86, 'body'), 0xE017: (lungs, 106, 0.9, 'breath'), 0xE018: (fist, 94, 0.88, 'might'),
    0xE019: (wheel, 104, 0.96, 'wheel'), 0xE01A: (arch, 104, 0.96, 'gate'), 0xE01B: (glass, 86, 0.94, 'time'), 0xE01C: (key_sign, 104, 0.92, 'key'), 0xE01D: (speaker, 98, 0.86, 'sound'),
    0xE01E: (hand, 108, 0.92, 'hand'), 0xE01F: (tentacle, 92, 0.96, 'tentacle'), 0xE020: (deep, 108, 1, 'deep'), 0xE021: (light, 100, 1, 'light'), 0xE022: (nightmare, 112, 1.04, 'nightmare'), 0xE023: (salts, 104, 0.96, 'salts'),
    0xE024: (coins, 104, 0.94, 'coins'), 0xE025: (ruby, 104, 0.88, 'ruby'), 0xE026: (leaf, 88, 0.94, 'leaf'),
    0xE027: (oiled, 78, 1, 'oiled'), 0xE028: (bleeding, 100, 0.98, 'bleed'), 0xE029: (poison, 98, 1, 'poison'), 0xE02A: (burning, 92, 1, 'burn'), 0xE02B: (freezing, 104, 1.04, 'frost'), 0xE02C: (delirium, 108, 0.92, 'delirium'),
}
