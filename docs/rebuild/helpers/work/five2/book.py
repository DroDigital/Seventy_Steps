"""Fills a book's template from its plan, and checks what it says: quotes against the tales, foes and things against the floors."""
import os, sys, re, json, importlib
from plan import *
S = '$S'
PLANS = f'{S}/plans'
def norm(t):
    t = t.replace('’', "'").replace('‘', "'").replace('“', '"').replace('”', '"').replace('—', '-').replace('–', '-').replace('\xa0', ' ')
    return re.sub(r'\s+', ' ', t)
def tales(codes):
    return norm(' '.join(open(f'{S}/dl/tales_ab/{c}.txt').read() for c in codes))
def stand(p, cid, x, z, y, r=.5):
    c = p.ch[cid]
    q = Point(x, z)
    if not c.poly.buffer(-r).contains(q): return f'{cid}: ({x}, {z}) is outside or nearer than {r} to a wall'
    ok = False
    for pg, h, what in c.surfaces():
        if pg == 'spiral': continue
        if pg.buffer(.05).contains(q) and abs(h(x, z) - y) < .5: ok = True
    if not ok: return f'{cid}: nothing to stand on at ({x}, {z}) y {y}: ' + str([round(v, 2) for v in p.levels(c, x, z)])
def dump(m):
    """the plan as plain data, for the hand that builds: $S/plans/<id>.json, all places (x, z) in the plan's own frame"""
    p = m.P; ring = getattr(m, 'RING', None)
    pts = lambda g: [[round(x, 3), round(z, 3)] for x, z in list(g.exterior.coords)[:-1]]
    def deck(d):
        o = {k: v for k, v in d.items() if k not in ('poly', 'holes', 'gap', 'deg')}
        if 'poly' in d: o['poly'] = pts(d['poly'])
        if d.get('holes'): o['holes'] = [pts(h) for h in d['holes']]
        if d.get('gap'): o['gap'] = [pts(h) for h in d['gap']]
        return o
    chs = [dict(id=c.id, kind=c.kind, at=list(c.at), turn=c.turn, shape=[c.shape[0]] + ([[list(q) for q in c.shape[1]]] if c.shape[0] in ('poly', 'cave') else list(c.shape[1:])), poly=pts(c.poly), y=c.y, high=c.high, roof=list(c.roof), decks=[deck(d) for d in c.decks],
                pits=[dict(poly=pts(q['poly']), what=q['what'], **{k: v for k, v in q.items() if k not in ('poly', 'what')}) for q in c.pits], note=c.note) for c in (p.ch[i] for i in p.order)]
    ways = [{k: getattr(w, k) for k in ('a', 'b', 'at', 'y', 'wide', 'high', 'head', 'kind', 'leaf', 'side', 'note')} for w in p.ways]
    rows = lambda L: [dict(chamber=r[0], id=r[1], x=r[2], z=r[3], y=r[4], note=r[5] if len(r) > 5 else '') for r in L]
    os.makedirs(PLANS, exist_ok=True)
    json.dump(dict(id=p.id, chambers=chs, ways=ways, ring=ring, foes=rows(getattr(m, 'FOES', [])), finds=rows(getattr(m, 'FINDS', [])), things=rows(getattr(m, 'THINGS', []))), open(f'{PLANS}/{p.id}.json', 'w'), indent=1)
def render(mod, codes):
    m = importlib.import_module(mod); p = m.P; foes = getattr(m, 'FOES', []); finds = getattr(m, 'FINDS', []); things = getattr(m, 'THINGS', [])
    t = open(f'{mod}.md').read(); bad = p.check()
    p.walk((0, 0, 0))
    for (c, id, x, z, y, *_) in foes:
        b = stand(p, c, x, z, y, .9)
        if b: bad.append('foe ' + id + ' ' + b)
    for (c, id, x, z, y, *_) in finds + things:
        b = stand(p, c, x, z, y, .05)
        if b: bad.append('thing ' + id + ' ' + b)
    def g(n): return f'{n:g}'
    def rep(mm):
        a = mm.group(1).split(':')
        if a[0] == 'm':
            o = f'*{p.measure(a[1])}.*'
            if p.ch[a[1]].shape[0] in ('poly', 'cave'): o += f' Corners (x, z): {p.corners(a[1])}.'
            d = p.decklines(a[1])
            if d: o += ' Decks: ' + '; '.join(d) + '.'
            for q in p.ch[a[1]].pits: 
                b = q['poly'].bounds; o += f' {q["what"][0].upper() + q["what"][1:]}: about x {b[0]:.1f} to {b[2]:.1f}, z {b[1]:.1f} to {b[3]:.1f}.'
            return o
        if a[0] == 'f':
            L = [f for f in foes if f[0] == a[1]]
            return ' '.join(f'`{f[1]}` at ({g(f[2])}, {g(f[3])}, y {f[4]:g}): {f[5]}.' for f in L) if L else 'none.'
        if a[0] == 'i':
            L = [f for f in finds if f[0] == a[1]]
            return ' '.join(f'{f[1]} at ({g(f[2])}, {g(f[3])}, y {f[4]:g}){": " + f[5] if len(f) > 5 and f[5] else ""}.' for f in L) if L else 'none.'
        if a[0] == 't':
            L = [f for f in things if f[0] == a[1]]
            return ' '.join(f'`{f[1]}` at ({g(f[2])}, {g(f[3])}, y {f[4]:g}){", " + f[5] if len(f) > 5 and f[5] else ""}.' for f in L) if L else ''
        if a[0] == 'ways': return p.waytable()
        if a[0] == 'draw': return p.draw(float(a[1]), float(a[2]), float(a[3]))[0]
        if a[0] == 'section':
            return p.section(a[1].split(','), a[2], float(a[3]), float(a[4]))
        if a[0] == 'key': return ', '.join(f'{p.num(i)} `{i}`' for i in p.order)
        if a[0] == 'nfoes': return str(len(foes))
        if a[0] == 'nch': return str(len(p.order))
        if a[0] == 'walk':
            _, _, near = p.reached(); return f'{near[a[1]]:.0f}'
        raise ValueError(mm.group(0))
    out = re.sub(r'\[\[([^\]]+)\]\]', rep, t)
    out = re.sub(r'\*\*Foes\*\*: none\. (none|nothing|nobody)', r'**Foes**: \1', out)
    out = re.sub(r'\*\*Foes\*\*: none\. (a quiet room)', r'**Foes**: none: \1', out)
    out = re.sub(r'(?<=\S)  +(?=\*\*)', ' ', out)
    nd_ = json.load(open(f'{S}/assets/needs/{mod}.json'))
    own_ = [n for n in nd_ if 'words' in n]; lib_ = [n for n in nd_ if 'words' not in n]
    T = ['### The things', 'This place\'s own, to be made (broad × high × deep, m):', '', '| thing | what | size | how many | where |', '|---|---|---|---|---|']
    for n in own_:
        T.append(f'| `{n["id"]}` | {n["what"]}{", breaks" if n["breaks"] else ""} | {" × ".join(f"{v:g}" for v in n["size"])} | {n["count"]} | {n["where"]} |')
    T += ['', 'From the common library: ' + '; '.join(f'`{n["id"]}` {n["count"]} ({n["where"]})' for n in lib_) + '.', '']
    out = out.replace('\n## 4.', '\n' + '\n'.join(T) + '\n## 4.', 1)
    tt = tales(codes)
    sec = out[out.index('## 1.'):out.index('## 2.')]
    for q in re.findall(r'"([^"]+)"', sec):
        for part in re.split(r'\s*(?:\[\.\.\.\]|…)\s*', q):
            n = norm(part).strip(' .,;')
            if len(n) > 3 and n not in tt: bad.append('quote not in the tale: ' + part)
    needs = json.load(open(f'{S}/assets/needs/{mod}.json')) if __import__('os').path.exists(f'{S}/assets/needs/{mod}.json') else []
    lib = set(re.findall(r'\b[a-z]+(?:_[a-z0-9]+)+\b', ' '.join(open(f'{S}/assets/lists/{f}.md').read() for f in ['built','dead','furniture','land','store','yard','loot','curios'])))
    own = {n['id'] for n in needs if 'words' in n}
    for n in needs:
        if 'words' not in n and n['id'] not in lib: bad.append('no such thing in the library: ' + n['id'])
        if 'words' in n:
            if n['id'] in lib: bad.append('own id is the library\'s: ' + n['id'])
            if not (150 <= len(n['words']) <= 2000): bad.append(f'{n["id"]}: {len(n["words"])} letters')
            for k in ('what','not','size','count','where','breaks','moves','weight'):
                if k not in n: bad.append(n['id'] + ' lacks ' + k)
    for (c, id, *_) in things:
        if needs and id not in {n['id'] for n in needs}: bad.append('thing not asked for: ' + id)
    for f in foes:
        n = sum(1 for g_ in foes if g_[0] == f[0]); lim = 3 if p.ch[f[0]].kind in ('hall', 'court', 'cave') else 2
        if n > lim: bad.append(f'{f[0]} holds {n} foes')
    roster = open(f'{S}/wt/design/src/data/roster.ts').read()
    for f in foes:
        if f"'{f[1]}'" not in roster: bad.append('no such foe ' + f[1])
    for b in dict.fromkeys(bad): print('  FAULT', b)
    _, _, near = p.reached(); 
    miss = [i for i in p.order if i not in near]
    print(mod, 'lines', out.count('\n') + 1, 'chambers', len(p.order), 'foes', len(foes), 'own', len(own), 'library', len(needs) - len(own), 'not reached with shortcuts shut:', miss)
    open(f'{S}/wt/design/docs/places/{mod}.md', 'w').write(out); dump(m)
if __name__ == '__main__': render(sys.argv[1], sys.argv[2].split(','))
