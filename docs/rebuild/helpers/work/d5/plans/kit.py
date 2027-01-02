"""A plan of chambers in metres (x east, z south, y up), checked, and drawn in characters."""
import math, sys, json
from shapely.geometry import Polygon, Point, LineString, box
from shapely import affinity
from shapely.ops import nearest_points, unary_union

TAN = lambda a: math.tan(math.radians(a))

def shape_pts(s):
    k = s[0]
    if k == 'rect':
        w, l = s[1] / 2, s[2] / 2
        c = s[3] if len(s) > 3 else 0
        if c: return [(-w + c, -l), (w - c, -l), (w, -l + c), (w, l - c), (w - c, l), (-w + c, l), (-w, l - c), (-w, -l + c)]
        return [(-w, -l), (w, -l), (w, l), (-w, l)]
    if k == 'round':
        n = 32
        return [(s[1] * math.cos(2 * math.pi * i / n), s[1] * math.sin(2 * math.pi * i / n)) for i in range(n)]
    if k == 'oval':
        n = 32
        return [(s[1] / 2 * math.cos(2 * math.pi * i / n), s[2] / 2 * math.sin(2 * math.pi * i / n)) for i in range(n)]
    if k == 'ngon':
        n, r = s[1], s[2]
        a0 = -math.pi / 2 + math.pi / n
        return [(r * math.cos(a0 + 2 * math.pi * i / n), r * math.sin(a0 + 2 * math.pi * i / n)) for i in range(n)]
    if k == 'apse':  # wide, long: half round at far (v+)
        w, l = s[1] / 2, s[2] / 2
        pts = [(-w, -l), (w, -l)]
        pts += [(w * math.cos(math.pi * i / 12), l - w + w * math.sin(math.pi * i / 12)) for i in range(13)]
        if len(s) > 3:
            pts = [(w * math.cos(math.pi * i / 12), l - w + w * math.sin(math.pi * i / 12)) for i in range(13)]
            pts += [(-w * math.cos(math.pi * i / 12), -l + w - w * math.sin(math.pi * i / 12)) for i in range(13)]
        return pts
    if k in ('poly', 'cave'): return list(s[1])
    raise ValueError(k)

class Ch:
    def __init__(self, id, kind, at, shape, high, rise=0, turn=0, decks=(), pits=(), foes=(), boss=None, ring=None, sky=False, world=None, sign=None, note='', roof='flat'):
        self.__dict__.update(locals()); del self.__dict__['self']
        if world: self.poly = Polygon(world); self.at = (round(self.poly.centroid.x, 1), at[1], round(self.poly.centroid.y, 1))
        else: self.poly = Polygon([self.w(p) for p in shape_pts(shape)])
        assert self.poly.is_valid, id
        self.y = at[1]; self.top = self.y + high + rise
    def w(self, p):
        a = math.radians(self.turn); u, v = p
        return (self.at[0] + u * math.cos(a) + v * math.sin(a), self.at[2] + u * math.sin(a) - v * math.cos(a))
    def deck_heights(self, pt):
        """heights of what is walked at a world point"""
        P = Point(pt); hs = [] if any(self.region(q).covers(P) for q in self.pits) else [self.y]
        for d in self.decks:
            if d['k'] == 'floor':
                if self.region(d).buffer(.05).covers(P): hs.append(d['y'])
            elif d['k'] == 'ring':
                if self.poly.exterior.distance(P) <= d['inner'] + .3: hs.append(d['y'])
            elif d['k'] == 'flight':
                a, b = d['a'], d['b']
                L = LineString([a, b])
                if L.buffer(d['wide'] / 2 + .4).covers(P):
                    t = L.project(P) / L.length; hs.append(d['y0'] + (d['y1'] - d['y0']) * t)
            elif d['k'] == 'spiral':
                c = d['at']; r = math.hypot(pt[0] - c[0], pt[1] - c[1])
                if d['r0'] - .6 <= r <= d['r1'] + 1.2:
                    ang = math.degrees(math.atan2(pt[1] - c[1], pt[0] - c[0]))
                    n = d['sweep']
                    k = -3
                    while k <= 8:
                        t = (ang + 360 * k - d['from']) / n
                        if -.06 <= t <= 1.06: hs.append(d['y0'] + (d['y1'] - d['y0']) * min(1, max(0, t)))
                        k += 1
            elif d['k'] == 'ladder':
                if math.hypot(pt[0] - d['at'][0], pt[1] - d['at'][1]) < 1.6: hs += [d['y0'], d['y1']]
            elif d['k'] == 'lift':
                if self.region(d).buffer(.6).covers(P): hs += list(d['stops'])
        return hs
    def region(self, d):
        if 'world' in d: return Polygon(d['world'])
        s = d['shape']; at = d['at']
        a = math.radians(d.get('turn', self.turn))
        return Polygon([(at[0] + u * math.cos(a) + v * math.sin(a), at[1] + u * math.sin(a) - v * math.cos(a)) for u, v in shape_pts(s)])

# decks take world coordinates (x, z)
def floor(at, shape, y, **k): return dict(k='floor', at=at, shape=shape, y=y, **k)
def wfloor(world, y, **k): return dict(k='floor', world=world, y=y, **k)
def ring(inner, y, **k): return dict(k='ring', inner=inner, y=y, **k)
def flight(a, b, y0, y1, wide, ramp=False, **k): return dict(k='flight', a=a, b=b, y0=y0, y1=y1, wide=wide, ramp=ramp, **k)
def spiral(at, r0, r1, y0, y1, frm, sweep, **k): return dict(k='spiral', at=at, r0=r0, r1=r1, y0=y0, y1=y1, sweep=sweep, **{'from': frm}, **k)
def ladder(at, y0, y1, look, **k): return dict(k='ladder', at=at, y0=y0, y1=y1, look=look, **k)
def lift(at, shape, stops, **k): return dict(k='lift', at=at, shape=shape, stops=stops, **k)

class Way:
    def __init__(self, a, b, at=None, y=None, wide=2.4, high=3, head='flat', kind='open', leaf='', note='', lens=None):
        self.__dict__.update(locals()); del self.__dict__['self']

class Plan:
    def __init__(self, id, chambers, ways, foot=None, below=None, name=''):
        self.id, self.ch, self.ways, self.foot, self.below, self.name = id, chambers, ways, foot, below, name
        self.by = {c.id: c for c in chambers}
    def check(self):
        E = []; W = []
        C = self.ch
        for i, a in enumerate(C):
            for b in C[i + 1:]:
                g = a.poly.distance(b.poly)
                vgap = max(b.y - a.top, a.y - b.top)
                if g < 1.0 - 1e-6 and vgap < 1.0 - 1e-6: E.append(f'{a.id}/{b.id}: plan gap {g:.2f}, height gap {vgap:.2f}')
            for d in a.decks:
                if d['k'] == 'flight':
                    run = math.dist(d['a'], d['b']); ang = math.degrees(math.atan2(abs(d['y1'] - d['y0']), run))
                    if ang > (24.1 if d['ramp'] else 38.1): E.append(f"{a.id}: flight {d['y0']}>{d['y1']} at {ang:.1f}")
                    d['ang'] = ang
                    if not a.poly.buffer(.15).covers(LineString([d['a'], d['b']]).buffer(d['wide'] / 2, cap_style=2)): W.append(f"{a.id}: flight {d['y0']}>{d['y1']} leaves the outline")
                if d['k'] == 'spiral':
                    m = (d['r0'] + d['r1']) / 2; run = m * math.radians(abs(d['sweep'])); ang = math.degrees(math.atan2(abs(d['y1'] - d['y0']), run)); d['ang'] = ang
                    if ang > (24.1 if d.get('ramp') else 38.1): E.append(f"{a.id}: spiral {d['y0']}>{d['y1']} at {ang:.1f}")
                    per = abs(d['y1'] - d['y0']) * 360 / abs(d['sweep'])
                    if abs(d['sweep']) > 360 and per < 2.6: E.append(f"{a.id}: spiral headroom {per:.1f}")
                    if not a.poly.buffer(.1).covers(Point(d['at']).buffer(d['r1'])): W.append(f"{a.id}: spiral leaves the outline")
                if d['k'] == 'ladder':
                    if abs(d['y1'] - d['y0']) > 12.01: E.append(f"{a.id}: ladder {d['y0']}>{d['y1']}")
                    if not a.poly.buffer(.05).covers(Point(d['at'])): E.append(f"{a.id}: ladder outside")
                if d['k'] in ('floor', 'lift') and not a.poly.buffer(.15).covers(a.region(d)): W.append(f"{a.id}: deck {d.get('y', d.get('stops'))} leaves the outline by {a.region(d).difference(a.poly).area:.1f} m2")
                for q in ('y', 'y0', 'y1'):
                    if q in d and (d[q] < a.y - .01 or d[q] > a.top): E.append(f"{a.id}: deck at {d[q]} outside {a.y}..{a.top}")
            if a.ring:
                (rx, rz), r = a.ring
                if not a.poly.buffer(.01).covers(Point(rx, rz).buffer(r)): E.append(f'{a.id}: ring leaves the chamber')
            if self.foot and a.top > -1 and not box(*self.foot).buffer(.01).covers(a.poly): W.append(f'{a.id}: over the land outside the footprint ({[round(q, 1) for q in a.poly.bounds]}, top {a.top})')
            if self.below and not box(*self.below).covers(a.poly): E.append(f'{a.id}: past the border less 10')
        for w in self.ways:
            a = self.by[w.a]; b = self.by.get(w.b) if w.b else None
            if b is None:
                w.len = 0; w.p = w.at; continue
            if w.kind == 'hatch':
                w.len = 0; P = Point(w.at); w.seg = P.buffer(w.wide / 2); w.y = b.y if w.y is None else w.y
                if not (a.poly.covers(P) and b.poly.covers(P)): E.append(f'hatch {w.a}>{w.b} is not under both')
                if abs(b.y - a.top) > 2.6: E.append(f'hatch {w.a}>{w.b}: {b.y - a.top:.1f} m of solid')
                if not any(d['k'] in ('ladder', 'flight') for d in a.decks): E.append(f'hatch {w.a}>{w.b}: no ladder')
                continue
            if w.at:
                P = Point(w.at); pa = nearest_points(a.poly, P)[0]; pb = nearest_points(b.poly, P)[0]
            else:
                pa, pb = nearest_points(a.poly, b.poly); w.at = (round((pa.x + pb.x) / 2, 1), round((pa.y + pb.y) / 2, 1))
            L = math.hypot(pa.x - pb.x, pa.y - pb.y); w.len = L
            y = w.y if w.y is not None else max(a.y, b.y); w.y = y
            if L > 9: W.append(f'way {w.a}>{w.b}: {L:.1f} m through the solid')
            if L > .01:
                seg = LineString([pa, pb]).buffer(w.wide / 2, cap_style=2)
                w.seg = seg
                for c in C:
                    if c is a or c is b: continue
                    if c.y < y + w.high + .5 and c.top > y - .5 and c.poly.intersects(seg): E.append(f'way {w.a}>{w.b} crosses {c.id}')
            else: w.seg = Point(w.at).buffer(w.wide / 2)
            if w.kind in ('open', 'shortcut', 'drop'):
                for side, c, p, o in (('a', a, pa, pb), ('b', b, pb, pa)):
                    # a point half a metre inside
                    dx, dz = (p.x - o.x, p.y - o.y) if L > .05 else (c.at[0] - p.x, c.at[2] - p.y)
                    n = math.hypot(dx, dz) or 1; q = (p.x + dx / n * .6, p.y + dz / n * .6)
                    hs = c.deck_heights(q)
                    if not hs: E.append(f'way {w.a}>{w.b}: over a pit in {c.id}'); continue
                    near = min(hs, key=lambda h: abs(h - y))
                    if abs(near - y) > .46:
                        if w.kind == 'drop' and side == 'b' and near < y: w.fall = y - near; continue
                        E.append(f'way {w.a}>{w.b}: sill {y} but {c.id} stands at {[round(h, 1) for h in hs]} there {[round(k, 1) for k in q]}')
                if w.wide < 1.1 or w.high < 2.2: E.append(f'way {w.a}>{w.b}: too small')
            for c in (a, b):
                if y + w.high > c.top + .3: W.append(f'way {w.a}>{w.b}: head {y + w.high:.1f} over the roof of {c.id} ({c.top:.1f})')
                if y < c.y - .01: E.append(f'way {w.a}>{w.b}: sill under {c.id}')
        # reach
        adj = {}
        for w in self.ways:
            if w.b and w.kind in ('open', 'shortcut', 'drop', 'hatch'):
                adj.setdefault(w.a, []).append(w.b)
                if w.kind != 'drop': adj.setdefault(w.b, []).append(w.a)
        seen = {C[0].id}; st = [C[0].id]
        while st:
            for n in adj.get(st.pop(), []):
                if n not in seen: seen.add(n); st.append(n)
        for c in C:
            if c.id not in seen and not c.note.startswith('seen'): E.append(f'{c.id} is not reached')
        return E, W
    def grid(self, cs, y0, y1, bounds=None, sx=2.0, sz=4.0, keys=None, marks=()):
        polys = [self.by[c].poly for c in cs]
        u = unary_union(polys); x0, z0, x1, z1 = bounds or u.bounds
        x0 = math.floor(x0 / sx) * sx - sx; z0 = math.floor(z0 / sz) * sz
        nx = int(math.ceil((x1 - x0) / sx)) + 1; nz = int(math.ceil((z1 - z0) / sz)) + 1
        out = []
        for j in range(nz):
            row = ''
            for i in range(nx):
                p = Point(x0 + (i + .5) * sx, z0 + (j + .5) * sz); ch = ' '
                cell = box(x0 + i * sx, z0 + j * sz, x0 + (i + 1) * sx, z0 + (j + 1) * sz)
                best = 0
                for c in cs:
                    a = self.by[c].poly.intersection(cell).area / cell.area
                    if a > max(best, .38): best = a; ch = (keys or {}).get(c, '?')
                    if ch != ' ' and self.by[c].ring and best == a and a > 0:
                        (rx, rz), r = self.by[c].ring
                        if Point(rx, rz).buffer(r).covers(p): ch = '.'
                if ch == ' ':
                    for w in self.ways:
                        if w.b and w.a in cs and w.b in cs and y0 <= w.y <= y1 and getattr(w, 'seg', None) is not None and w.seg.intersection(cell).area / cell.area > .12:
                            ch = {'open': '+', 'shortcut': '%', 'drop': 'v', 'window': 'o', 'balcony': 'o', 'hatch': '^'}[w.kind]
                for (mx, mz, m) in marks:
                    if cell.covers(Point(mx, mz)): ch = m
                row += ch
            out.append(row.rstrip())
        while out and not out[-1]: out.pop()
        while out and not out[0]: out.pop(0); z0 += sz
        return x0, z0, out
    def text_plan(self, title, cs, y0, y1, keys, **k):
        x0, z0, rows = self.grid(cs, y0, y1, keys=keys, **k)
        sz = k.get('sz', 4.0); sx = k.get('sx', 2.0)
        head = f'{title}   ({sx:g} m a letter across, {sz:g} m a row; first column x {x0:g}; + a way, % a shortcut, v a drop, o a window)'
        return head + '\n' + '\n'.join(f'z{z0 + i * sz:>5g} |{r}' for i, r in enumerate(rows))
    def section(self, title, cs, axis, keys, lo, hi, sx=2.0, sy=2.0, extra=()):
        """projected on x or z; chambers painted in the order given (the last in front)"""
        B = [(self.by[c], (self.by[c].poly.bounds[0], self.by[c].poly.bounds[2]) if axis == 'x' else (self.by[c].poly.bounds[1], self.by[c].poly.bounds[3])) for c in cs]
        a0 = math.floor(min(b[1][0] for b in B) / sx) * sx - sx; a1 = max(b[1][1] for b in B)
        nx = int(math.ceil((a1 - a0) / sx)) + 1
        rows = []
        y = hi
        while y > lo:
            r = ''
            for i in range(nx):
                m = a0 + (i + .5) * sx; my = y - sy / 2; ch = ' '
                for c, (p, q) in B:
                    if p - .01 <= m <= q + .01 and c.y - sy * .5 <= my <= max(c.top, c.y + sy * .6): ch = keys[c.id]
                r += ch
            rows.append(f'{y:>5g} |{r.rstrip()}'); y -= sy
        return f'{title}   ({sx:g} m a letter across, {sy:g} m a row, so heights look twice as tall; first column {axis} {a0:g})\n' + '\n'.join(rows)
    def desc(self, c):
        s = c.shape
        w = c.world
        x0, z0, x1, z1 = c.poly.bounds
        if w: form = f'{"cave" if c.kind == "cave" else "irregular"}, {x1 - x0:.1f} m across (x) by {z1 - z0:.1f} (z)'
        elif s[0] == 'rect': form = f'{s[1]:g} broad by {s[2]:g} long' + (f', its corners cut off by {s[3]:g}' if len(s) > 3 else '')
        elif s[0] == 'round': form = f'round, radius {s[1]:g}'
        elif s[0] == 'oval': form = f'oval, {s[1]:g} by {s[2]:g}'
        elif s[0] == 'ngon': form = f'{s[1]}-sided, radius {s[2]:g}'
        elif s[0] == 'apse': form = f'{s[1]:g} broad by {s[2]:g} long, ' + ('both ends round' if len(s) > 3 else 'its far end round')
        else: form = f'{s[0]}, {x1 - x0:.1f} across (x) by {z1 - z0:.1f} (z)'
        t = f', turned {c.turn:g}' if c.turn and not w else ''
        r = 'open to the sky' if c.sky else f'{c.high:g} high' + (f' to the springing and {c.rise:g} more of {c.roof}' if c.rise else f', {c.roof}')
        if c.sky: r = f'walls {c.high:g} high, ' + r
        out = f'{c.kind}; {form}{t}; middle ({c.at[0]:g}, {c.at[2]:g}); floor {c.y:+g}; {r}'
        if w: out += '; corners ' + ' '.join(f'({p[0]:g},{p[1]:g})' for p in w)
        return out
    def decks_text(self, c):
        o = []
        f = lambda p: f'({p[0]:g}, {p[1]:g})'
        for d in c.decks:
            n = (' ' + d['n']) if d.get('n') else ''
            if d['k'] == 'floor': o.append(f"floor {d['y']:+g}{n}")
            if d['k'] == 'ring': o.append(f"gallery {d['y']:+g}, {d['inner']:g} deep{n}")
            if d['k'] == 'flight': o.append(f"{'ramp' if d['ramp'] else 'flight'} {d['y0']:+g} to {d['y1']:+g}, {d['wide']:g} broad, from {f(d['a'])} to {f(d['b'])}, {d['ang']:.0f} degrees{n}")
            if d['k'] == 'spiral': o.append(f"winding stair {d['y0']:+g} to {d['y1']:+g} about {f(d['at'])}, radius {d['r0']:g} to {d['r1']:g}, {abs(d['sweep']):g} degrees round, {d['ang']:.0f} degrees steep{n}")
            if d['k'] == 'ladder': o.append(f"ladder ({d['look']}) {d['y0']:+g} to {d['y1']:+g} at {f(d['at'])}{n}")
            if d['k'] == 'lift': o.append(f"lift at {f(d['at'])}, stops {', '.join(f'{s:+g}' for s in d['stops'])}{n}")
        return '; '.join(o)
    def ways_table(self):
        o = ['| From | To | At (x, z), sill | Broad × high, head | Kind, leaf | What it is |', '|---|---|---|---|---|---|']
        for w in self.ways:
            y = w.y if w.y is not None else self.by[w.a].y
            o.append(f"| `{w.a}` | {('`' + w.b + '`') if w.b else 'the open air'} | ({w.at[0]:g}, {w.at[1]:g}), {y:+g} | {w.wide:g} × {w.high:g}, {w.head} | {w.kind}{', ' + w.leaf if w.leaf else ''} | {w.note}{f' ({w.len:.1f} m through the solid)' if w.len > 2.5 else ''} |")
        return '\n'.join(o)
    def picture(self, path, cs=None, scale=6):
        from PIL import Image, ImageDraw
        cs = [self.by[c] for c in cs] if cs else self.ch
        b = unary_union([c.poly for c in cs]).bounds
        W, H = int((b[2] - b[0] + 10) * scale), int((b[3] - b[1] + 10) * scale)
        im = Image.new('RGB', (W, H), 'white'); d = ImageDraw.Draw(im, 'RGBA')
        t = lambda p: ((p[0] - b[0] + 5) * scale, (p[1] - b[1] + 5) * scale)
        ys = [c.y for c in cs]; lo, hi = min(ys), max(ys)
        for c in sorted(cs, key=lambda c: c.y):
            k = 0 if hi == lo else (c.y - lo) / (hi - lo)
            col = (int(60 + 180 * k), 110, int(230 - 180 * k), 90)
            d.polygon([t(p) for p in c.poly.exterior.coords], fill=col, outline=(0, 0, 0, 255))
            for q in c.pits: d.polygon([t(p) for p in c.region(q).exterior.coords], fill=(0, 0, 0, 90))
            for q in c.decks:
                if q['k'] in ('floor', 'lift'): d.polygon([t(p) for p in c.region(q).exterior.coords], outline=(200, 0, 0, 255))
                if q['k'] == 'flight': d.line([t(q['a']), t(q['b'])], fill=(0, 120, 0, 255), width=max(1, int(q['wide'] * scale / 3)))
                if q['k'] == 'ladder': d.ellipse([t(q['at'])[0] - 4, t(q['at'])[1] - 4, t(q['at'])[0] + 4, t(q['at'])[1] + 4], fill=(255, 0, 255, 255))
            if c.ring: (rx, rz), r = c.ring; d.ellipse([*t((rx - r, rz - r)), *t((rx + r, rz + r))], outline=(255, 0, 0, 255))
            d.text(t((c.at[0] - 3, c.at[2] - 1)), f'{c.id}\n{c.y:g}..{c.top:g}', fill=(0, 0, 0, 255))
        for w in self.ways:
            if w.b and getattr(w, 'seg', None) is not None: d.polygon([t(p) for p in w.seg.exterior.coords], fill=(255, 200, 0, 200))
            elif not w.b: d.ellipse([t(w.at)[0] - 5, t(w.at)[1] - 5, t(w.at)[0] + 5, t(w.at)[1] + 5], fill=(255, 0, 0, 255))
        im.save(path)
    def counts(self):
        f = sum(int(q.split()[0]) for c in self.ch for q in c.foes); fl = sorted({c.y for c in self.ch})
        return len(self.ch), f, fl

def report(p, pic=None):
    E, W = p.check()
    n, f, fl = p.counts()
    print(p.id, n, 'chambers', f, 'foes', 'floors', fl, 'ways', len(p.ways))
    for e in E: print('  ERROR', e)
    for w in W: print('  warn', w)
    if pic: p.picture(pic)
    return E

def fill(plan, src, out, extra):
    """fill a book's template: {{ch:id}} the facts of a chamber, {{ways}}, and {{key}} from extra"""
    import re
    t = open(src).read()
    def f(m):
        k = m.group(1)
        if k.startswith('ch:'):
            c = plan.by[k[3:]]; dt = plan.decks_text(c)
            s = '*' + plan.desc(c) + (('; ' + dt) if dt else '') + '.*'
            if c.foes: s += ' **Foes:** ' + ', '.join(c.foes) + '.'
            return s
        if k == 'ways': return plan.ways_table()
        return extra[k]
    r = re.sub(r'\{\{([^}]+)\}\}', f, t)
    open(out, 'w').write(r)
    miss = [c.id for c in plan.ch if '{{ch:' + c.id + '}}' not in t]
    print(out, len(r.splitlines()), 'lines', len(r), 'letters', 'MISSING ' + str(miss) if miss else '')
