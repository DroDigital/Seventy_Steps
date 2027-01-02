"""What the five places need over the shared kit: a hatch in a floor, holes for ladders and lifts, the footprint above ground, a row and a ring of things."""
import math
from plan import *
from plan import Plan as _Plan

def arc(c, r, b0, b1, n=10):
    """points of a circle from one bearing to another (0 north, clockwise)"""
    return [(round(c[0] + r * math.sin(math.radians(b0 + (b1 - b0) * i / n)), 2), round(c[1] - r * math.cos(math.radians(b0 + (b1 - b0) * i / n)), 2)) for i in range(n + 1)]
def sector(c, r0, r1, b0, b1, n=14): return Polygon(arc(c, r1, b0, b1, n) + arc(c, r0, b1, b0, n))
def disc(c, r): return Point(c).buffer(r, 8)
def hole(c, w=1.2, l=None): l = l or w; return rect(c[0] - w / 2, c[1] - l / 2, c[0] + w / 2, c[1] + l / 2)
def look(d, how): d['look'] = how; return d
def row(ch, id, a, b, n, y, note=''):
    return [(ch, id, round(a[0] + (b[0] - a[0]) * i / max(1, n - 1), 2), round(a[1] + (b[1] - a[1]) * i / max(1, n - 1), 2), y, note) for i in range(n)]
def ringof(ch, id, c, r, n, y, b0=0, sweep=360, note=''):
    m = n if abs(sweep) >= 360 else n - 1
    return [(ch, id, round(c[0] + r * math.sin(math.radians(b0 + sweep * i / m)), 2), round(c[1] - r * math.cos(math.radians(b0 + sweep * i / m)), 2), y, note) for i in range(n)]

class Five(_Plan):
    def __init__(s, id, chambers, ways, limits=None, keep=None, foot=None, falls=()):
        super().__init__(id, chambers, ways, limits, keep); s.foot = foot; s.falls = falls
    def check(s):
        """a hatch joins a floor and the roof under it: the shared kit's rules for a doorway do not hold for it"""
        hs = [w for w in s.ways if w.kind == 'hatch']; rest = s.ways
        s.ways = [w for w in rest if w.kind != 'hatch']; bad = super().check(); s.ways = rest
        for w in hs:
            A, B = s.ch[w.a], s.ch[w.b]; h = hole(w.at, w.wide); w.long = A.y - B.top
            if not A.poly.contains(h): bad.append(f'hatch {w.a}-{w.b} is not in the floor of {w.a}')
            if not B.poly.contains(h): bad.append(f'hatch {w.a}-{w.b} is not in the roof of {w.b}')
            if not any(abs(v - w.y) < .05 for v in s.levels(A, *w.at)): bad.append(f'hatch {w.a}-{w.b}: no floor at {w.y}')
            if not any(d['k'] == 'ladder' and math.dist(d['at'], w.at) < 1 and abs(d['y1'] - w.y) < .05 for d in B.decks) and w.y - B.y > 7: bad.append(f'hatch {w.a}-{w.b}: no ladder comes up in it')
        if s.foot:
            f = box(*s.foot)
            for c in (s.ch[i] for i in s.order):
                if c.top > -1 and c.y > -3 and not f.buffer(.05).contains(c.poly): bad.append(f'{c.id} stands over the land outside {s.foot}: {tuple(round(v, 1) for v in c.poly.bounds)}')
        for c in (s.ch[i] for i in s.order):
            fl = [d for d in c.decks if d['k'] == 'floor']
            for d in c.decks:
                if d['k'] in ('ladder', 'lift'):
                    lo, hi = (d['y0'], d['y1']) if d['k'] == 'ladder' else (min(d['stops']), max(d['stops'])); r = .35 if d['k'] == 'ladder' else d['r']
                    for q in fl:
                        if lo + .1 < q['y'] <= hi + .01:
                            body = q['poly']
                            for h in q['holes']: body = body.difference(h)
                            if body.intersection(disc(d['at'], r)).area > .05: bad.append(f"{c.id}: the {d['k']} at {d['at']} goes through the deck at {q['y']}")
        return bad
    def nav(s, step=.5):
        rest = s.ways; s.ways = [w for w in rest if w.kind != 'hatch']; cells = super().nav(step); s.ways = rest
        # a hatch: the ladder of the chamber beneath joins the two floors, so the walk is given the upper floor's cells about it as that chamber's own
        for n, w in enumerate(rest):
            if w.kind != 'hatch': continue
            w.tag = f'way {w.a}-{w.b}#h{n}'
            for i in range(round(w.at[0] / step) - 3, round(w.at[0] / step) + 4):
                for j in range(round(w.at[1] / step) - 3, round(w.at[1] / step) + 4):
                    L = cells.get((i, j), [])
                    if any(q[1] == w.a and abs(q[0] - w.y) < .3 for q in L): L.append((w.y, w.tag, 'way'))
        return cells
    def walk(s, start, shut=True, step=.5):
        # inside the chambers named in `falls` one may step off a deck and land on what is under it (a broken stair, a tower's fallen floors): no way back
        rest = s.ways; n = len(rest)
        class F: kind = 'drop'; side = None
        real = s.nav
        def nav(step=.5):
            cells = real(step); s.ways = rest + [type('Fall', (F,), dict(tag=i, a=i, b=i))() for i in s.falls]; return cells
        s.nav = nav
        try: return super().walk(start, shut, step)
        finally: s.ways = rest; del s.nav
