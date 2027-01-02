"""The plan kit, with what five houses need besides: hatches (a hole in a floor through the roof beneath, `kind='hatch'`, as src/data/chambers.ts has it), solid masses in a room
(a chimney, a core, a pier), a roof that runs with a sloping passage, and a check of the head room under every deck. Imported by each plan here; it only adds to bin/plankit/plan.py."""
import sys, os, inspect
HERE = os.path.dirname(os.path.abspath(__file__)); S = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, f'{S}/bin/plankit')
import plan as K
from plan import *

SOLID = 'solid'
def mass(poly, y0, y1, what, look='brick'):
    return {'poly': poly if isinstance(poly, Polygon) else Polygon(poly), 'y0': y0, 'y1': y1, 'what': what, 'look': look}
def Cm(*a, masses=(), **k):
    c = K.Ch(*a, **k); c.masses = list(masses); return c
def deck(poly, y, name='', under='open', holes=()):
    d = floor(poly, y, under, holes)
    if name: d['name'] = name
    return d
def nm(d, name): d['name'] = name; return d
def R(id, kind, x0, x1, z0, z1, y, high, roof=('flat', 0), **k):
    """a square-set room by its walls"""
    return Cm(id, kind, (round((x0 + x1) / 2, 3), y, round((z0 + z1) / 2, 3)), ('rect', round(x1 - x0, 3), round(z1 - z0, 3)), high, roof, **k)
def slope(id, kind, a, b, y0, y1, wide, head, lead=1.8, tail=1.8, note='', roof='slant'):
    """a passage that falls (or climbs) straight from a to b, its roof running with it: level for `lead` at a and `tail` at b"""
    L = math.dist(a, b); ux, uz = (b[0] - a[0]) / L, (b[1] - a[1]) / L; turn = math.degrees(math.atan2(ux, -uz)) % 360; lo = min(y0, y1); d = abs(y1 - y0)
    def at(t, s=0): return (a[0] + ux * t - uz * s, a[1] + uz * t + ux * s)
    w = wide / 2; decks = []
    if y0 > lo: decks.append(deck([at(0, -w), at(lead, -w), at(lead, w), at(0, w)], y0, '', SOLID))
    if y1 > lo: decks.append(deck([at(L - tail, -w), at(L, -w), at(L, w), at(L - tail, w)], y1, '', SOLID))
    decks.append(flight(at(lead), at(L - tail), y0, y1, wide, ramp=True))
    mid = at(L / 2)
    return Cm(id, kind, (round(mid[0], 2), lo, round(mid[1], 2)), ('rect', wide, round(L, 2)), head, (roof, d), turn=round(turn, 2), decks=decks, note=note)

_surf = K.Ch.surfaces
def surfaces(s):
    out = []
    for pg, h, what in _surf(s):
        if not isinstance(pg, str) and what in ('floor', 'solid', 'deck'):
            q = pg.representative_point() if not pg.is_empty else None
            y = h(q.x, q.y) if q else 0
            for m in getattr(s, 'masses', []):
                if m['y0'] - .1 <= y < m['y1']: pg = pg.difference(m['poly'])
        out.append((pg, h, what))
    return out
K.Ch.surfaces = surfaces

_check = K.Plan.check
def check(s):
    ways = s.ways; s.ways = [w for w in ways if w.kind != 'hatch']
    low = {c.id: c.top for c in s.ch.values() if c.roof[0] == 'sky'}
    bad = [b for b in _check(s) if not (': head ' in b and any(f'over {i} top' in b for i in low))]; s.ways = ways
    for w in ways:
        if w.kind != 'hatch': continue
        A, B = s.ch[w.a], s.ch[w.b]; P = Point(w.at)
        for c in (A, B):
            if not c.poly.buffer(-w.wide / 2).contains(P): bad.append(f'hatch {w.a}-{w.b} at {w.at} is not inside {c.id}')
        fall = w.y - B.y
        if not (1.2 <= fall <= 7): bad.append(f'hatch {w.a}-{w.b} falls {fall:.1f}')
        if not any(abs(v - w.y) <= .46 for v in s.levels(A, *w.at)): bad.append(f'hatch {w.a}-{w.b}: no floor of {w.a} at {w.y}')
        if A.y > B.top + 2.5: bad.append(f'hatch {w.a}-{w.b}: {A.y - B.top:.1f} m of solid between')
    for c in s.ch.values():
        for d in c.decks:
            top = max(d.get(k, -999) for k in ('y', 'y1', 'y0'))
            if c.roof[0] != 'sky' and d['k'] in ('floor', 'ring', 'flight', 'spiral') and top + 2.2 > c.top + .01: bad.append(f'{c.id}: {top:g} is too near its roof {c.top:g}')
    return bad + head(s)
K.Plan.check = check
def head(s):
    """under a flat deck that is open beneath, 2.3 m of air over whatever can be walked there (a flight's own foot apart)"""
    bad = []
    for c in s.ch.values():
        sf = [(pg, h, w) for pg, h, w in c.surfaces() if not isinstance(pg, str) and not pg.is_empty]
        for pg, h, w in sf:
            if w != 'deck': continue
            y = h(*pg.representative_point().coords[0])
            for q, g, v in sf:
                if q is pg or v == 'deck' and g(0, 0) >= y: continue
                I = pg.buffer(-.15).intersection(q.buffer(-.1))
                if I.area < .4: continue
                pts = [I.representative_point()] + [Point(p) for part in (I.geoms if hasattr(I, 'geoms') else [I]) if part.geom_type == 'Polygon' for p in part.exterior.coords]
                for p in pts:
                    a = y - .35 - g(p.x, p.y)
                    if -.35 + .02 < a < 2.05 and v in ('flight', 'ramp') or 0 < a < 2.25 and v not in ('flight', 'ramp'):
                        bad.append(f'{c.id}: {a:.1f} m of head under the deck at {y:g}, over a {v} near ({p.x:.1f}, {p.y:.1f})'); break
    return bad

src = inspect.getsource(K.Plan.walk)
src = src.replace("        dist = {best: 0}; Q", """        for w in s.ways:
            if w.kind != 'hatch': continue
            A, B = s.ch[w.a], s.ch[w.b]; i0, j0 = round(w.at[0] / step), round(w.at[1] / step)
            up = [(i, j, k) for i in range(i0 - 5, i0 + 6) for j in range(j0 - 5, j0 + 6) for k, q in enumerate(cells.get((i, j), [])) if q[1] == w.a and abs(q[0] - w.y) < .5]
            dn = [(i, j, k) for i in range(i0 - 3, i0 + 4) for j in range(j0 - 3, j0 + 4) for k, q in enumerate(cells.get((i, j), [])) if q[1] == w.b and q[0] < w.y - 1]
            if up and dn:
                b = max(dn, key=lambda q: cells[q[:2]][q[2]][0])
                for a in up: jumps.setdefault(a, []).append((b, 2))
                for d in B.decks:
                    if d['k'] == 'ladder' and math.dist(d['at'], w.at) < 1.6 and abs(max(d['y0'], d['y1']) - w.y) < .5:
                        a = min(up, key=lambda q: math.hypot(q[0] * step - w.at[0], q[1] * step - w.at[1])); foot = min(dn, key=lambda q: math.hypot(q[0] * step - d['at'][0], q[1] * step - d['at'][1])); jumps.setdefault(foot, []).append((a, abs(d['y1'] - d['y0']) * 1.4))
        dist = {best: 0}; Q""")
src = src.replace("else: print('   no floor by the', d['k'], 'of', id, 'at', y)", "elif not any(w.kind == 'hatch' and w.b == id and math.dist(w.at, d['at']) < 1.6 for w in s.ways): print('   no floor by the', d['k'], 'of', id, 'at', y)")
ns = dict(K.__dict__); exec('class _X:\n' + src, ns); K.Plan.walk = ns['_X'].walk
src = inspect.getsource(K.Plan.waytable).replace("'balcony': 'balcony'}", "'balcony': 'balcony', 'hatch': 'hatch in the floor'}")
ns = dict(K.__dict__); exec('class _X:\n' + src, ns); K.Plan.waytable = ns['_X'].waytable
_dl = K.Plan.decklines
def decklines(s, id):
    out = _dl(s, id)
    for m in getattr(s.ch[id], 'masses', []):
        b = m['poly'].bounds; out.append(f'{m["what"]}: solid, x {b[0]:g} to {b[2]:g}, z {b[1]:g} to {b[3]:g}, from {m["y0"]:+g} to {m["y1"]:+g}'.replace('+0 ', '0 '))
    return out
K.Plan.decklines = decklines
