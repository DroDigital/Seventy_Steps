"""python3 go.py <id> [...]: fills the books of the five old houses from their plans (bin/plankit/book.py) and checks what that tool does not: the ring's floor, every wanted thing placed, the masses in the data"""
import sys, os, json, re
import hk
from hk import S, Point
import book, importlib
T = dict(witch_house=['dwh1'], deserted_house=['u'], shunned_cellar=['sh1'], waite_house=['td1'], old_man_house=['tom', 'shh1'])
for id in sys.argv[1:]:
    files = [f'{S}/tales_houses/{f}.txt' for f in T[id]]
    book.render(id, files)
    m = importlib.import_module(id); p = m.P
    f = f'{S}/plans/{id}.json'; d = json.load(open(f))
    for c in d['chambers']:
        ms = getattr(p.ch[c['id']], 'masses', [])
        if ms: c['masses'] = [dict(poly=[[round(x, 3), round(z, 3)] for x, z in list(q['poly'].exterior.coords)[:-1]], y0=q['y0'], y1=q['y1'], look=q['look'], what=q['what']) for q in ms]
    d['still'] = getattr(m, 'STILL', [])
    json.dump(d, open(f, 'w'), indent=1, ensure_ascii=False)
    R = m.RING; c = p.ch[R['chamber']]; disc = Point(R['x'], R['z']).buffer(R['r'])
    if not c.poly.contains(disc): print('  FAULT the ring leaves its room by', round(disc.difference(c.poly).area, 1))
    for q in getattr(c, 'masses', []):
        if q['poly'].intersects(disc) and q['y0'] < c.y + 3: print('  FAULT in the ring:', q['what'])
    for t in m.THINGS:
        if t[0] == R['chamber'] and disc.contains(Point(t[2], t[3])): print('  in the ring:', t[1], t[2:4])
    needs = json.load(open(f'{S}/assets/needs/{id}.json')); placed = {t[1] for t in m.THINGS}
    print('  asked for and not placed:', [n['id'] for n in needs if n['id'] not in placed])
    txt = open(f'{id}.md').read(); print('  no measures for:', [i for i in p.order if f'[[m:{i}' not in txt])
    _, _, near = p.reached(); print('  on foot, shortcuts shut:', {k: round(v) for k, v in sorted(near.items(), key=lambda q: q[1])})
    p.walk((0, 0, 0), shut=False); _, _, n2 = p.reached(); print('  boss with shortcuts open:', round(n2.get(R['chamber'], -1)), 'never:', [i for i in p.order if i not in n2])
    out = open(f'{S}/wt/design/docs/places/{id}.md').read()
    long = [i + 1 for i, l in enumerate(out.split('\n')) if len(l) > 1200]
    if long: print('  long lines:', len(long))
