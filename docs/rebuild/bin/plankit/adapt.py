"""
Turns the plans of the first four designers, who each drew in a tool of their own, into the shared kit's plain data ($S/plans/<id>.json).
usage: python3 adapt.py castles <kit folder> <module> | houses <folder> <module> | hills <hills' plan.py folder> <book.md> <id>
What a tool held only in words (where a flight lies, where a foe stands) is left in `say`, for the hand that builds to place.
"""
import sys, os, json, math, importlib, re
HERE = os.path.dirname(os.path.abspath(__file__)); S = os.path.dirname(os.path.dirname(HERE))
r3 = lambda v: round(float(v), 3)
pts = lambda g: [[r3(x), r3(z)] for x, z in list(g.exterior.coords)[:-1]]

def write(id, chambers, ways, ring=None, **more):
    os.makedirs(f'{S}/plans', exist_ok=True)
    json.dump(dict(id=id, chambers=chambers, ways=ways, ring=ring, **more), open(f'{S}/plans/{id}.json', 'w'), indent=1, ensure_ascii=False)
    print(id, len(chambers), 'chambers', len(ways), 'ways', sum(len(c['decks']) for c in chambers), 'decks', sum(len(c.get('say', [])) for c in chambers), 'left in words')

def castles(folder, mod):
    sys.path.insert(0, folder)
    m = importlib.import_module(mod); p = m.P; p.check(); chs = []; ring = None
    def deck(c, d):
        k = d['k']; o = {q: v for q, v in d.items() if q in ('k', 'y', 'y0', 'y1', 'wide', 'inner', 'r0', 'r1', 'sweep', 'ramp', 'look', 'stops')}
        if d.get('n'): o['name'] = d['n']
        if k in ('floor', 'lift'): o['poly'] = pts(c.region(d))
        if k == 'lift': o['at'] = list(d['at'])
        if k == 'floor': o['under'] = 'solid' if 'solid' in d.get('n', '') else 'open'
        if k == 'flight': o['a'], o['b'] = list(d['a']), list(d['b']); o['under'] = 'solid' if 'solid' in d.get('n', '') else 'open'
        if k == 'spiral': o['at'] = list(d['at']); o['from'] = (d['from'] + 90) % 360     # that tool counts from east, the kit from north; both clockwise
        if k == 'ladder': o['at'] = list(d['at'])
        return o
    for c in p.ch:
        shape = ['poly', pts(c.poly)] if c.world else [c.shape[0]] + ([[list(q) for q in c.shape[1]]] if c.shape[0] in ('poly', 'cave') else list(c.shape[1:]))
        if c.world and c.kind == 'cave': shape[0] = 'cave'
        roof = ['sky', 0] if c.sky else [c.roof, c.rise]
        chs.append(dict(id=c.id, kind=c.kind, at=[r3(q) for q in c.at], turn=0 if c.world else c.turn, shape=shape, poly=pts(c.poly), y=c.y, high=c.high, roof=roof, decks=[deck(c, d) for d in c.decks],
                        pits=[dict(poly=pts(c.region(q)), what=q.get('n', 'pit')) for q in c.pits], note=c.note, say=list(c.foes) + ([f'boss {c.boss}'] if c.boss else [])))
        if c.ring: (rx, rz), r = c.ring; ring = dict(chamber=c.id, x=rx, z=rz, r=r)
    ways = [dict(a=w.a, b=w.b, at=list(w.at), y=w.y if w.y is not None else p.by[w.a].y, wide=w.wide, high=w.high, head=w.head, kind=w.kind, leaf=w.leaf, side=None, note=w.note) for w in p.ways]
    write(p.id, chs, ways, ring)

def houses(folder, mod):
    sys.path.insert(0, folder)
    m = importlib.import_module(mod); P = m.P; chs = []
    for id in P.order:
        c = P.C[id]; xs = [q[0] for q in c['poly']]; zs = [q[1] for q in c['poly']]
        say = [f'a floor at {l:+g}' for l in c['levels'][1:]] + [f'a {"ramp" if len(f) > 2 and f[2] == "ramp" else "flight"} that climbs {f[1]:g} m on a run of {f[0]:g}' for f in c['flights']] + [f'a ladder of {l:g} m' for l in c['ladders']]
        if c['foes']: say.append(f'foes: {c["foes"]}')
        if c.get('deep'): say.append(f'its deepest floor lies {c["deep"]:g} m under {c["y"]:+g}')
        chs.append(dict(id=id, kind=c['kind'], at=[r3((min(xs) + max(xs)) / 2), c['y'], r3((min(zs) + max(zs)) / 2)], turn=0, shape=['cave' if c['kind'] == 'cave' else 'poly', [[r3(a), r3(b)] for a, b in c['poly']]], poly=[[r3(a), r3(b)] for a, b in c['poly']],
                        y=c['y'], high=r3(c['high']), roof=['', c['rise']], decks=[], pits=[dict(poly=[[r3(a), r3(b)] for a, b in q], what='pit') for q in c['pits']], note='', say=say))
    ways = [dict(a=w['a'], b=w['b'], at=list(w['at']), y=w['y'], wide=w['wide'], high=w['high'], head='', kind=w['kind'], leaf='', side=None, note=w['note']) for w in P.W]
    write(P.id, chs, ways)

def hills(folder, book, id):
    sys.path.insert(0, folder)
    import plan as H
    t, ch, W, fl = H.load(book); chs = []
    for c in ch.values():
        cx, cz = c['p'].centroid.x, c['p'].centroid.y
        say = [f'{f[1]} from {f[2]:+g} to {f[3]:+g}' + (f' on a run of {f[4]:g}' if f[4] else '') + (f': {f[5]}' if f[5] else '') for f in fl if f[0] == c['id']]
        if c['foes']: say.append(f'foes: {c["foes"]:g}')
        chs.append(dict(id=c['id'], kind=c['kind'], at=[r3(cx), c['floor'], r3(cz)], turn=0, shape=['cave' if c['shape'].startswith('cave') else 'poly', pts(c['p'])], said=c['shape'], poly=pts(c['p']), y=c['floor'], high=r3(c['spring'] - c['floor']), roof=['', r3(c['top'] - c['spring'])], decks=[], pits=[], note='', say=say))
    air = ('open air', 'the open air', '—', 'air'); ways = []
    for w in W:
        s = w['state']; kind = next((k for k in ('shortcut', 'window', 'balcony', 'drop') if k in s), 'open')
        ways.append(dict(a=w['a'], b=None if w['b'] in air else w['b'], at=list(w['at']), y=w['sill'], wide=w['w'], high=w['h'], head='', kind=kind, leaf='', side=None, note=s))
    write(id, chs, ways)

if __name__ == '__main__': dict(castles=castles, houses=houses, hills=hills)[sys.argv[1]](*sys.argv[2:])
