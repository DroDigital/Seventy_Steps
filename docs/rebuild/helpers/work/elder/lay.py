"""Helpers of this folder's plans: tubes, stars, arcs, and sloping floors cut to a tube."""
from plan import *
SOLID = 'solid'
def corners(pg): return [(round(x, 2), round(z, 2)) for x, z in list(pg.exterior.coords)[:-1]]
def tube(pts, w): return corners(LineString(pts).buffer(w / 2, cap_style=2, join_style=2))
def at(c, r, b): t = math.radians(b); return (round(c[0] + r * math.sin(t), 2), round(c[1] - r * math.cos(t), 2))
def star(c, R, r, rot=0, flat=1.3, n=5):
    out = []
    for i in range(n):
        out.append(at(c, R, rot + 360 / n * i))
        m = at(c, r, rot + 360 / n * (i + .5)); t = math.radians(rot + 360 / n * (i + .5)); d = (math.cos(t), math.sin(t))
        out += [(round(m[0] - d[0] * flat, 2), round(m[1] - d[1] * flat, 2)), (round(m[0] + d[0] * flat, 2), round(m[1] + d[1] * flat, 2))]
    return out
def slopes(poly, runs, lands, w):
    """runs: (a, b, y0, y1); lands: (point, y, name): what is left of the tube beside the runs"""
    pg = Polygon(poly); out = []
    for a, b, y0, y1 in runs:
        pg = pg.difference(LineString([a, b]).buffer(w / 2 + .3, cap_style=2)); out.append(flight(a, b, y0, y1, round(w + .1, 1), True))
    parts = [pg] if pg.geom_type == 'Polygon' else [g for g in pg.geoms if g.area > .5]
    for p, y, name in lands:
        g = min(parts, key=lambda q: q.distance(Point(p))); out.append(named(floor(Polygon(corners(g)), y, SOLID), name))
    return out
def crescent(c, r0, r1, b0, b1, n=6):
    B = [b0 + (b1 - b0) * i / n for i in range(n + 1)]
    return [at(c, r0, b) for b in B] + [at(c, r1, b) for b in reversed(B)]
