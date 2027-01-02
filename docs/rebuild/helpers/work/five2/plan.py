"""A plan of chambers as data, its checks, and its drawings in characters (my own tool, for five arenas and a dungeon)."""
import sys, math, heapq
sys.path.insert(0, '$S/work/five/lib')
import numpy as np
from shapely.geometry import Polygon, Point, LineString, box
from shapely.prepared import prep

T38 = math.tan(math.radians(38.01)); T24 = math.tan(math.radians(24.05))

def uv2xz(at, turn, u, v):
    t = math.radians(turn)
    return (at[0] + u * math.cos(t) + v * math.sin(t), at[1] + u * math.sin(t) - v * math.cos(t))

def shape_uv(s):
    k = s[0]
    if k == 'rect':
        w, l = s[1] / 2, s[2] / 2
        c = s[3] if len(s) > 3 else 0
        if not c: return [(-w, -l), (w, -l), (w, l), (-w, l)]
        return [(-w + c, -l), (w - c, -l), (w, -l + c), (w, l - c), (w - c, l), (-w + c, l), (-w, l - c), (-w, -l + c)]
    if k == 'round':
        return [(s[1] * math.sin(2 * math.pi * i / 24), s[1] * math.cos(2 * math.pi * i / 24)) for i in range(24)]
    if k == 'oval':
        return [(s[1] / 2 * math.sin(2 * math.pi * i / 24), s[2] / 2 * math.cos(2 * math.pi * i / 24)) for i in range(24)]
    if k == 'ngon':
        n, r = s[1], s[2]
        return [(r * math.sin(math.pi + math.pi / n + 2 * math.pi * i / n), r * math.cos(math.pi + math.pi / n + 2 * math.pi * i / n)) for i in range(n)]
    if k == 'apse':
        w, l = s[1] / 2, s[2] / 2
        arc = [(w * math.cos(a), l - w + w * math.sin(a)) for a in [math.pi * i / 10 for i in range(11)]]
        return [(-w, -l), (w, -l)] + arc
    raise ValueError(k)

class Ch:
    def __init__(s, id, kind, at, shape, high, roof=('flat', 0), turn=0, decks=(), pits=(), note='', name=''):
        s.id, s.kind, s.at, s.shape, s.high, s.roof, s.turn = id, kind, at, shape, high, roof, turn
        s.decks, s.pits, s.note = list(decks), list(pits), note
        if shape[0] in ('poly', 'cave'): pts = [tuple(p) for p in shape[1]]            # given in the dungeon's frame (x, z)
        else: pts = [uv2xz((at[0], at[2]), turn, u, v) for u, v in shape_uv(shape)]
        s.poly = Polygon(pts)
        assert s.poly.is_valid, id
        s.y = at[1]; s.top = s.y + high + (roof[1] if len(roof) > 1 else 0)
    def surfaces(s):
        """(polygon, height function, what)"""
        base = s.poly
        for p in s.pits: base = base.difference(p['poly'])
        solids = [(d['y'], d['poly'].buffer(-.02)) for d in s.decks if d['k'] == 'floor' and d.get('under') == 'solid']
        def bare(pg, y):
            for yy, q in solids:
                if yy > y + .01: pg = pg.difference(q)
            return pg
        base = bare(base, s.y)
        for d in s.decks:
            if d['k'] == 'flight' and d.get('under') == 'solid':
                L = math.dist(d['a'], d['b']); w = d['wide'] / 2 - .05; ux, uz = (d['b'][0] - d['a'][0]) / L, (d['b'][1] - d['a'][1]) / L
                (x0, z0), (x1, z1) = d['a'], d['b']
                f = Polygon([(x0 - uz * w, z0 + ux * w), (x1 - uz * w, z1 + ux * w), (x1 + uz * w, z1 - ux * w), (x0 + uz * w, z0 - ux * w)])
                base = base.difference(f)
        out = [(base, (lambda x, z, y=s.y: y), 'floor')]
        for d in s.decks:
            k = d['k']
            if k == 'floor':
                pg = d['poly'].intersection(s.poly.buffer(0.01))
                for h in d.get('holes', []): pg = pg.difference(h)
                if d.get('under') == 'solid': pg = bare(pg, d['y'])
                out.append((pg, (lambda x, z, y=d['y']: y), 'solid' if d.get('under') == 'solid' else 'deck'))
            elif k == 'ring':
                pg = s.poly.difference(s.poly.buffer(-d['inner']))
                for g in d.get('gap', []): pg = pg.difference(g)
                out.append((pg, (lambda x, z, y=d['y']: y), 'deck'))
            elif k == 'flight':
                (x0, z0), (x1, z1) = d['a'], d['b']
                L = math.hypot(x1 - x0, z1 - z0); ux, uz = (x1 - x0) / L, (z1 - z0) / L
                w = d['wide'] / 2
                pg = Polygon([(x0 - uz * w, z0 + ux * w), (x1 - uz * w, z1 + ux * w), (x1 + uz * w, z1 - ux * w), (x0 + uz * w, z0 - ux * w)])
                def h(x, z, x0=x0, z0=z0, ux=ux, uz=uz, L=L, y0=d['y0'], y1=d['y1']):
                    t = min(1, max(0, ((x - x0) * ux + (z - z0) * uz) / L)); return y0 + (y1 - y0) * t
                out.append((pg, h, 'ramp' if d.get('ramp') else 'flight'))
            elif k == 'spiral':
                out.append(('spiral', d, 'spiral'))
        return out

def floor(poly, y, under='open', holes=()): 
    return {'k': 'floor', 'poly': poly if isinstance(poly, Polygon) else Polygon(poly), 'y': y, 'under': under, 'holes': list(holes)}
def rect(x0, z0, x1, z1): return box(min(x0, x1), min(z0, z1), max(x0, x1), max(z0, z1))
def flight(a, b, y0, y1, wide, ramp=False, under='solid'): return {'k': 'flight', 'a': a, 'b': b, 'y0': y0, 'y1': y1, 'wide': wide, 'ramp': ramp, 'under': under}
def ring(inner, y, gap=()): return {'k': 'ring', 'inner': inner, 'y': y, 'gap': list(gap)}
def spiral(at, r0, r1, y0, y1, frm, sweep, ramp=False): return {'k': 'spiral', 'at': at, 'r0': r0, 'r1': r1, 'y0': y0, 'y1': y1, 'from': frm, 'sweep': sweep, 'ramp': ramp}
def ladder(at, y0, y1): return {'k': 'ladder', 'at': at, 'y0': y0, 'y1': y1}
def lift(at, r, stops): return {'k': 'lift', 'at': at, 'r': r, 'stops': stops}
def pit(poly, what='pit'): return {'poly': poly if isinstance(poly, Polygon) else Polygon(poly), 'what': what}

class Way:
    def __init__(s, a, b, at, y, wide=2.4, high=3, head='flat', kind='open', leaf='', note='', side=None):
        s.side = side
        s.a, s.b, s.at, s.y, s.wide, s.high, s.head, s.kind, s.leaf, s.note = a, b, at, y, wide, high, head, kind, leaf, note

class Plan:
    def __init__(s, id, chambers, ways, limits=None, keep=None):
        s.id = id; s.ch = {c.id: c for c in chambers}; s.order = [c.id for c in chambers]; s.ways = ways; s.limits = limits; s.keep = keep or []
    def check(s):
        bad = []
        cs = [s.ch[i] for i in s.order]
        for i, a in enumerate(cs):
            for b in cs[i + 1:]:
                if a.y - .5 < b.top + .5 - 1e-6 and b.y - .5 < a.top + .5 - 1e-6:
                    d = a.poly.distance(b.poly)
                    if d < 1 - 1e-6: bad.append(f'{a.id} and {b.id} meet: {d:.2f} m apart, y {a.y:.1f}..{a.top:.1f} and {b.y:.1f}..{b.top:.1f}')
            for d in a.decks:
                if d['k'] == 'flight':
                    L = math.dist(d['a'], d['b']); r = abs(d['y1'] - d['y0']) / L
                    if r > (T24 if d['ramp'] else T38): bad.append(f'{a.id}: flight {math.degrees(math.atan(r)):.1f} deg from {d["a"]} to {d["b"]}')
                    d['deg'] = math.degrees(math.atan(r))
                    if not a.poly.buffer(.05).contains(LineString([d['a'], d['b']])): bad.append(f'{a.id}: a flight leaves its chamber {d["a"]} {d["b"]}')
                if d['k'] == 'spiral':
                    rm = (d['r0'] + d['r1']) / 2; L = abs(d['sweep']) * math.pi / 180 * rm; r = abs(d['y1'] - d['y0']) / L
                    d['deg'] = math.degrees(math.atan(r))
                    if r > (T24 if d['ramp'] else T38): bad.append(f'{a.id}: spiral {d["deg"]:.1f} deg')
                    per = abs(d['y1'] - d['y0']) * 360 / abs(d['sweep'])
                    if abs(d['sweep']) > 360 and per < 2.7: bad.append(f'{a.id}: spiral winds {per:.1f} m over itself')
                if d['k'] == 'ladder' and abs(d['y1'] - d['y0']) > 12.01: bad.append(f'{a.id}: ladder {abs(d["y1"]-d["y0"]):.1f} m')
                if d['k'] in ('floor',) and not a.poly.buffer(.6).contains(d['poly']): bad.append(f'{a.id}: deck at {d["y"]} leaves its chamber')
        for w in s.ways:
            A = s.ch[w.a]; P = Point(w.at)
            ends = [A] + ([s.ch[w.b]] if w.b else [])
            for e in ends:
                if e.poly.contains(P) and e.poly.exterior.distance(P) > .3: bad.append(f'way {w.a}-{w.b} at {w.at} lies {e.poly.exterior.distance(P):.1f} m inside {e.id}')
                dd = e.poly.distance(P)
                if dd > 4: bad.append(f'way {w.a}-{w.b}: {dd:.1f} m from {e.id}')
                if w.kind in ('open', 'shortcut') :
                    q = e.poly.exterior.interpolate(e.poly.exterior.project(P)); c = e.poly.centroid
                    lv = s.levels(e, q.x, q.y)
                    if not any(abs(v - w.y) <= .46 for v in lv): bad.append(f'way {w.a}-{w.b} sill {w.y}: {e.id} has {[round(v,2) for v in lv]} there')
                if w.y + w.high > e.top + .01: bad.append(f'way {w.a}-{w.b}: head {w.y+w.high:.1f} over {e.id} top {e.top:.1f}')
            if w.b:
                B = s.ch[w.b]; gap = A.poly.distance(B.poly)
                w.long = gap
                pa = A.poly.exterior.interpolate(A.poly.exterior.project(P)); pb = B.poly.exterior.interpolate(B.poly.exterior.project(P))
                seg = LineString([pa, pb]) if pa.distance(pb) > .01 else None
                if seg is not None:
                    w.long = seg.length
                    body = seg.buffer(w.wide / 2 + .3, cap_style=2)
                    for c in cs:
                        if c.id in (w.a, w.b): continue
                        if c.y - .5 < w.y + w.high + .5 and w.y - .5 < c.top + .5 and c.poly.intersects(body): bad.append(f'way {w.a}-{w.b} crosses {c.id}')
        if s.limits:
            x0, z0, x1, z1 = s.limits
            for c in cs:
                b = c.poly.bounds
                if b[0] < x0 or b[1] < z0 or b[2] > x1 or b[3] > z1: bad.append(f'{c.id} leaves the limits {tuple(round(v,1) for v in b)}')
        for name, x, z, r in s.keep:
            for c in cs:
                d = c.poly.distance(Point(x, z))
                if d < r and c.top > -1: bad.append(f'{c.id} is {d:.1f} m from {name}')
        return bad
    def levels(s, c, x, z):
        out = []
        for pg, h, what in c.surfaces():
            if pg == 'spiral':
                d = h; r = math.dist(d['at'], (x, z))
                if d['r0'] - .6 <= r <= d['r1'] + .8: out += s.spiral_y(d, x, z)
                continue
            if pg.distance(Point(x, z)) < .75: out.append(h(x, z))
        return out
    @staticmethod
    def spiral_y(d, x, z):
        # degrees: 0 = north (-z), clockwise from above
        a = math.degrees(math.atan2(x - d['at'][0], -(z - d['at'][1]))); out = []
        sw = d['sweep']; sg = 1 if sw > 0 else -1
        t = ((a - d['from']) * sg) % 360
        while t <= abs(sw) + 4:
            out.append(d['y0'] + (d['y1'] - d['y0']) * min(1, t / abs(sw))); t += 360
        return out
    def nav(s, step=.5):
        """cells: (i, j, k) -> y; graph by neighbours within a step; ways as bridges"""
        cells = {}; 
        def put(i, j, y, c, what):
            L = cells.setdefault((i, j), [])
            for q in L:
                if abs(q[0] - y) < .2 and q[1] == c: return
            L.append((y, c, what))
        for id in s.order:
            c = s.ch[id]
            surf = c.surfaces()
            for pg, h, what in surf:
                if pg == 'spiral':
                    d = h; R = d['r1']
                    for i in range(int((d['at'][0] - R) / step) - 1, int((d['at'][0] + R) / step) + 2):
                        for j in range(int((d['at'][1] - R) / step) - 1, int((d['at'][1] + R) / step) + 2):
                            x, z = i * step, j * step; r = math.dist(d['at'], (x, z))
                            if d['r0'] <= r <= d['r1']:
                                for y in s.spiral_y(d, x, z): put(i, j, y, id, what)
                    continue
                geoms = [pg] if pg.geom_type == 'Polygon' else list(pg.geoms)
                for g in geoms:
                    if g.is_empty: continue
                    pp = prep(g.buffer(.02)); b = g.bounds
                    for i in range(math.floor(b[0] / step), math.ceil(b[2] / step) + 1):
                        for j in range(math.floor(b[1] / step), math.ceil(b[3] / step) + 1):
                            x, z = i * step, j * step
                            if pp.contains(Point(x, z)): put(i, j, h(x, z), id, what)
        for n, w in enumerate(s.ways):
            w.tag = f'way {w.a}-{w.b}#{n}'
            if w.kind not in ('open', 'shortcut', 'drop'): continue
            A = s.ch[w.a]; P = Point(w.at)
            pa = A.poly.exterior.interpolate(A.poly.exterior.project(P))
            if w.b: pb = s.ch[w.b].poly.exterior.interpolate(s.ch[w.b].poly.exterior.project(P))
            else: pb = P
            if pa.distance(pb) < .02: continue
            dx, dz = pb.x - pa.x, pb.y - pa.y; L = math.hypot(dx, dz); dx, dz = dx / L, dz / L
            body = LineString([(pa.x - dx * .8, pa.y - dz * .8), (pb.x + dx * .8, pb.y + dz * .8)]).buffer(max(.55, w.wide / 2 - .2), cap_style=2)
            b = body.bounds; pp = prep(body)
            for i in range(math.floor(b[0] / step), math.ceil(b[2] / step) + 1):
                for j in range(math.floor(b[1] / step), math.ceil(b[3] / step) + 1):
                    if pp.contains(Point(i * step, j * step)): put(i, j, w.y, w.tag, 'way')
        return cells
    def walk(s, start, shut=True, step=.5):
        cells = s.nav(step); s.cells = cells
        si, sj = round(start[0] / step), round(start[2] / step)
        best = min(((i, j, k) for (i, j), L in cells.items() for k in range(len(L)) if abs(i - si) < 4 and abs(j - sj) < 4), key=lambda q: abs(q[0] - si) + abs(q[1] - sj) + abs(cells[(q[0], q[1])][q[2]][0] - start[1]))
        block = {w.tag: w.side for w in s.ways if w.kind == 'shortcut'} if shut else {}
        drops = {w.tag for w in s.ways if w.kind == 'drop'}
        jumps = {}
        for id in s.order:
            for d in s.ch[id].decks:
                if d['k'] in ('ladder', 'lift'):
                    ys = [d['y0'], d['y1']] if d['k'] == 'ladder' else list(d['stops'])
                    pts = []
                    for y in ys:
                        cand = [(math.hypot(i * step - d['at'][0], j * step - d['at'][1]), (i, j, k)) for i in range(round(d['at'][0] / step) - 8, round(d['at'][0] / step) + 9) for j in range(round(d['at'][1] / step) - 8, round(d['at'][1] / step) + 9) for k, q in enumerate(cells.get((i, j), [])) if abs(q[0] - y) < .5]
                        if cand: pts.append(min(cand)[1])
                        else: print('   no floor by the', d['k'], 'of', id, 'at', y)
                    for a in pts:
                        for b in pts:
                            if a != b: jumps.setdefault(a, []).append((b, abs(cells[a[:2]][a[2]][0] - cells[b[:2]][b[2]][0]) * (1.4 if d['k'] == 'ladder' else 1)))
        dist = {best: 0}; Q = [(0, best)]; prev = {}
        while Q:
            D, q = heapq.heappop(Q)
            if D > dist[q]: continue
            i, j, k = q; y, c, what = cells[(i, j)][k]
            nb = []
            for di in (-1, 0, 1):
                for dj in (-1, 0, 1):
                    if not (di or dj): continue
                    for kk, (yy, cc, ww) in enumerate(cells.get((i + di, j + dj), [])):
                        if cc in block and c != cc and c != block[cc]: continue
                        lim = .62 if ('spiral' in (what, ww) or 'flight' in (what, ww)) else .5
                        if cc != c and not (cc.startswith('way') or c.startswith('way')): continue
                        down = y - yy
                        if abs(down) <= lim or (0 < down < 8 and (c in drops)): nb.append(((i + di, j + dj, kk), math.hypot(di, dj) * step))
            for kk, (yy, cc, ww) in enumerate(cells[(i, j)]):
                if kk != k and abs(yy - y) <= .5 and (cc not in block or c == cc or c == block[cc]) and (cc.startswith('way') or c.startswith('way') or cc == c): nb.append(((i, j, kk), .01))
            nb += jumps.get(q, [])
            for n, l in nb:
                nd = D + l
                if nd < dist.get(n, 1e9): dist[n] = nd; prev[n] = q; heapq.heappush(Q, (nd, n))
        s.dist = dist; s.prev = prev
        return dist
    def reached(s):
        tot = {}; got = {}; near = {}
        for (i, j), L in s.cells.items():
            for k, (y, c, what) in enumerate(L):
                if c.startswith('way'): continue
                key = (c, what if what != 'floor' else 'floor', round(y) if what in ('floor', 'solid', 'deck') else what)
                tot[key] = tot.get(key, 0) + 1
                d = s.dist.get((i, j, k))
                if d is not None:
                    got[key] = got.get(key, 0) + 1; near[c] = min(near.get(c, 1e9), d)
        return tot, got, near
    def area(s, id): return s.ch[id].poly.area
    # drawings
    def num(s, id): return s.order.index(id) + 1
    def draw(s, y0, y1, sx=1.5, only=None, pad=2):
        if not hasattr(s, 'cells'): s.cells = s.nav()
        cs = [s.ch[i] for i in s.order if (only is None or i in only) and s.ch[i].y <= y1 and s.ch[i].top >= y0]
        hits = {}
        for (i, j), L in s.cells.items():
            for (y, c, what) in L:
                if y0 <= y <= y1: hits.setdefault((i, j), []).append((y, c, what))
        if only: hits = {k: [h for h in v if h[1] in only or h[1].startswith('way')] for k, v in hits.items()}; hits = {k: v for k, v in hits.items() if v}
        xs = [i * .5 for i, j in hits]; zs = [j * .5 for i, j in hits]
        X0, X1, Z0, Z1 = min(xs) - pad, max(xs) + pad, min(zs) - pad, max(zs) + pad
        sz = sx * 2; W = int((X1 - X0) / sx) + 1; H = int((Z1 - Z0) / sz) + 1
        G = [[' '] * W for _ in range(H)]
        mark = {'floor': '.', 'solid': ':', 'deck': '=', 'flight': '/', 'ramp': '/', 'spiral': '@', 'way': '+'}
        rank = {'way': 6, 'spiral': 5, 'flight': 4, 'ramp': 4, 'deck': 3, 'solid': 2, 'floor': 1}
        for r in range(H):
            for c in range(W):
                x, z = X0 + (c + .5) * sx, Z0 + (r + .5) * sz
                best = None
                for i in range(math.ceil((x - sx / 2) / .5), math.floor((x + sx / 2) / .5) + 1):
                    for j in range(math.ceil((z - sz / 2) / .5), math.floor((z + sz / 2) / .5) + 1):
                        for h in hits.get((i, j), []):
                            q = (rank[h[2]], h[0])
                            if best is None or q > best[0]: best = (q, h)
                if best: G[r][c] = mark[best[1][2]]
                else:
                    p = Point(x, z)
                    for ch in cs:
                        if ch.y <= y1 and any(y0 <= sv <= y1 for sv in [ch.y] + [d.get('y', -999) for d in ch.decks]) and ch.poly.distance(p) < .9 * sz:
                            inp = [q for q in ch.pits if q['poly'].contains(p)]
                            G[r][c] = '~' if inp else '#'
                            break
        for ch in cs:
            if not any(h[1] == ch.id for v in hits.values() for h in v): continue
            pts = [(i * .5, j * .5) for (i, j), v in hits.items() if any(h[1] == ch.id for h in v)]
            cx, cz = np.mean([p[0] for p in pts]), np.mean([p[1] for p in pts])
            cx, cz = min(pts, key=lambda p: math.hypot(p[0] - cx, p[1] - cz))
            r, c = int((cz - Z0) / sz), int((cx - X0) / sx); t = str(s.num(ch.id))
            for q, chh in enumerate(t):
                if 0 <= r < H and 0 <= c + q < W: G[r][c + q] = chh
        lines = [''.join(r).rstrip() for r in G]
        while lines and not lines[0].strip(): lines.pop(0)
        while lines and not lines[-1].strip(): lines.pop()
        m = min(len(l) - len(l.lstrip()) for l in lines if l.strip())
        return '\n'.join(l[m:] for l in lines), (X0 + m * sx, Z0)
    def section(s, ids, axis='x', sx=1.5, sy=1.5, flip=False, extra=()):
        ax = 0 if axis == 'x' else 1
        B = []
        for id in ids:
            c = s.ch[id]; b = c.poly.bounds; B.append((b[ax], b[ax + 2], c.y, c.top, c))
        X0, X1 = min(b[0] for b in B) - 1, max(b[1] for b in B) + 1
        Y0, Y1 = min(b[2] for b in B) - 1, max(b[3] for b in B) + 1
        W, H = int((X1 - X0) / sx) + 2, int((Y1 - Y0) / sy) + 2
        G = [[' '] * W for _ in range(H)]
        def cx(x): 
            q = int((x - X0) / sx); return W - 1 - q if flip else q
        def ry(y): return H - 1 - int((y - Y0) / sy)
        def setc(r, c, ch):
            if 0 <= r < H and 0 <= c < W: G[r][c] = ch
        for x0, x1, y0, y1, c in B:
            a, b = sorted((cx(x0), cx(x1))); lo, hi = ry(y0), ry(y1)
            if hi >= lo: hi = lo - 1
            for r in range(hi, lo + 1):
                for q in range(a, b + 1): G[r][q] = ' '
                setc(r, a, '|'); setc(r, b, '|')
            for q in range(a, b + 1):
                setc(lo, q, '_')
                if c.roof[0] != 'sky': setc(hi, q, '-')
            for d in c.decks:
                if d['k'] in ('floor', 'ring'):
                    if d['k'] == 'floor':
                        bb = d['poly'].bounds; e0, e1 = sorted((cx(bb[ax]), cx(bb[ax + 2])))
                        for q in range(max(a, e0), min(b, e1) + 1): setc(ry(d['y']), q, '=')
                    else:
                        w = max(1, int(d['inner'] / sx))
                        for q in list(range(a + 1, a + 1 + w)) + list(range(b - w, b)): setc(ry(d['y']), q, '=')
                if d['k'] == 'flight':
                    p0, p1 = d['a'][ax], d['b'][ax]; n = max(1, int(round(abs(p1 - p0) / sx)), int(round(abs(d['y1'] - d['y0']) / sy)))
                    up = (cx(p1) - cx(p0)) * (d['y1'] - d['y0'])
                    for i in range(n + 1): setc(ry(d['y0'] + (d['y1'] - d['y0']) * i / n), cx(p0 + (p1 - p0) * i / n), '/' if up > 0 else '\\' if up < 0 else ':')
                if d['k'] in ('ladder', 'lift'):
                    ys = (d['y0'], d['y1']) if d['k'] == 'ladder' else (min(d['stops']), max(d['stops']))
                    for r in range(ry(max(ys)), ry(min(ys)) + 1): setc(r, cx(d['at'][ax]), 'H' if d['k'] == 'ladder' else 'I')
                if d['k'] == 'spiral':
                    for r in range(ry(max(d['y0'], d['y1'])), ry(min(d['y0'], d['y1'])) + 1): setc(r, cx(d['at'][ax]) - 1, '%'); setc(r, cx(d['at'][ax]) + 1, '%')
        for x0, x1, y0, y1, c in B:
            t = str(s.num(c.id)); m = cx((x0 + x1) / 2); r = ry(y0) - 1
            for q, chh in enumerate(t): setc(r, m + q, chh)
        for (x, y, t) in extra:
            for q, chh in enumerate(t): setc(ry(y), cx(x) + q, chh)
        return '\n'.join(''.join(r).rstrip() for r in G)
    # words
    def measure(s, id):
        c = s.ch[id]; k = c.shape[0]; b = c.poly.bounds
        if k == 'rect':
            f = f'rect {c.shape[1]:g} × {c.shape[2]:g}' + (f', corners cut {c.shape[3]:g}' if len(c.shape) > 3 and c.shape[3] else '')
        elif k == 'round': f = f'round, r {c.shape[1]:g}'
        elif k == 'oval': f = f'oval {c.shape[1]:g} × {c.shape[2]:g}'
        elif k == 'ngon': f = f'{c.shape[1]}-sided, r {c.shape[2]:g}'
        elif k == 'apse': f = f'apse {c.shape[1]:g} × {c.shape[2]:g}'
        else: f = f'{k}, about {b[2]-b[0]:.0f} × {b[3]-b[1]:.0f} (x × z)'
        r = c.roof[0]; rise = c.roof[1] if len(c.roof) > 1 else 0
        t = f'{c.kind}; {f}; high {c.high:g}, roof {r}' + (f' +{rise:g}' if rise else '') + f'; floor {c.y:+g}; middle ({c.at[0]:g}, {c.at[2]:g})' + (f'; turn {c.turn:g}' if c.turn else '')
        return t.replace('+0;', '0;')
    def corners(s, id):
        c = s.ch[id]
        return '; '.join(f'({x:g}, {z:g})' for x, z in list(c.poly.exterior.coords)[:-1])
    def decklines(s, id):
        out = []
        def p(q): return f'({q[0]:g}, {q[1]:g})'
        for d in s.ch[id].decks:
            k = d['k']; nm = d.get('name', '')
            if k == 'floor':
                pg = d['poly']; bb = pg.bounds
                isr = abs(pg.area - (bb[2] - bb[0]) * (bb[3] - bb[1])) < .05
                w = f'x {bb[0]:g} to {bb[2]:g}, z {bb[1]:g} to {bb[3]:g}' if isr else f'curved, within x {bb[0]:.1f} to {bb[2]:.1f}, z {bb[1]:.1f} to {bb[3]:.1f}' if len(pg.exterior.coords) > 13 else 'corners ' + '; '.join(f'({x:g}, {z:g})' for x, z in list(pg.exterior.coords)[:-1])
                out.append(f'floor at {d["y"]:+g} ({"solid under" if d["under"] == "solid" else "open under"}), {w}' + (f': {nm}' if nm else ''))
            elif k == 'ring': out.append(f'gallery at {d["y"]:+g}, {d["inner"]:g} deep' + (f': {nm}' if nm else ''))
            elif k == 'flight': out.append(f'{"ramp" if d["ramp"] else "flight"} {d["wide"]:g} broad from {p(d["a"])} at {d["y0"]:+g} to {p(d["b"])} at {d["y1"]:+g} ({math.degrees(math.atan(abs(d["y1"]-d["y0"])/math.dist(d["a"],d["b"]))):.0f}°)' + (f': {nm}' if nm else ''))
            elif k == 'spiral': out.append(f'spiral about {p(d["at"])}, r {d["r0"]:g} to {d["r1"]:g}, from {d["y0"]:+g} to {d["y1"]:+g}, begins at bearing {d["from"]:g}°, sweeps {d["sweep"]:g}°' + (f': {nm}' if nm else ''))
            elif k == 'ladder': out.append(f'ladder at {p(d["at"])} from {d["y0"]:+g} to {d["y1"]:+g}' + (f': {nm}' if nm else ''))
            elif k == 'lift': out.append(f'lift at {p(d["at"])}, stops ' + ', '.join(f'{y:+g}' for y in d['stops']) + (f': {nm}' if nm else ''))
        return [o.replace('+0,', '0,').replace('+0 ', '0 ').replace('+0:', '0:') for o in out]
    def waytable(s):
        rows = ['| from | to | at (x, z) | sill | broad × high, head | kind and leaf |', '|---|---|---|---|---|---|']
        for w in s.ways:
            k = {'open': '', 'shortcut': 'shortcut', 'drop': 'drop', 'window': 'window', 'balcony': 'balcony'}[w.kind]
            n = '; '.join(q for q in (k, w.leaf, w.note) if q) or 'open'
            y = f'{w.y:+g}' if w.y else '0'
            rows.append(f'| `{w.a}` | {"`"+w.b+"`" if w.b else "the open air"} | ({w.at[0]:g}, {w.at[1]:g}) | {y} | {w.wide:g} × {w.high:g}, {w.head} | {n} |')
        return '\n'.join(rows)
def named(d, name): d['name'] = name; return d

def report(p, start=(0, 0, 0), targets=()):
    b = p.check()
    for q in b: print('  FAULT', q)
    if not b: print('  no fault in volumes, slopes, ways')
    p.walk(start)
    tot, got, near = p.reached()
    miss = [(k, tot[k], got.get(k, 0)) for k in tot if got.get(k, 0) < .6 * tot[k]]
    for m in sorted(miss, key=str): print('  not reached (shortcuts shut)', m)
    print('  walk from the door:', {k: round(v) for k, v in sorted(near.items(), key=lambda q: q[1])})
    shut = dict(near)
    cells = p.cells
    p.walk(start, shut=False); t2, g2, n2 = p.reached()
    print('  with shortcuts open:', {t: (round(shut.get(t, -1)), round(n2.get(t, -1))) for t in targets})
    miss = [(k, t2[k], g2.get(k, 0)) for k in t2 if g2.get(k, 0) < .6 * t2[k]]
    for m in sorted(miss, key=str): print('  NEVER reached', m)
