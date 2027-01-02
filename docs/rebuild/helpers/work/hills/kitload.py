"""The five places' tables (draft/<key>_tables.md, _ways.md) read into the shared kit's Ch and Way; decks, pits, roofs, foes and things are given by each <id>.py."""
import sys, re, math
sys.path.insert(0, '$S/bin/plankit')
from plan import *
from shapely.geometry import Polygon
def num(s): return float(s.replace('−', '-'))
def rows(f):
    for l in open(f, encoding='utf8'):
        if l.startswith('| `'): yield [c.strip() for c in l.strip().strip('|').split('|')]
def corners(s): return [tuple(num(q) for q in p.split(',')) for p in s.split()]
def circle(x, z, r, n=16): return [(round(x + r * math.sin(2 * math.pi * i / n), 2), round(z - r * math.cos(2 * math.pi * i / n), 2)) for i in range(n)]
def oval(x, z, w, l, n=20): return [(x + w / 2 * math.sin(2 * math.pi * i / n), z - l / 2 * math.cos(2 * math.pi * i / n)) for i in range(n)]
def sector(x, z, r0, r1, b0, b1, n=0):
    n = n or max(1, round((b1 - b0) / 11))
    at = lambda r, b: (round(x + r * math.sin(math.radians(b)), 2), round(z - r * math.cos(math.radians(b)), 2))
    return [at(r1, b0 + (b1 - b0) * i / n) for i in range(n + 1)] + [at(r0, b1 - (b1 - b0) * i / n) for i in range(n + 1)]
def load(key, roofs={}, decks={}, pits={}, sides={}):
    D = f'$S/work/hills/draft/{key}'; chs = []; ways = []
    for r in rows(D + '_tables.md'):
        id = r[0].strip('`'); kind = r[1]; o = r[2]; y, sp, top = num(r[5]), num(r[6]), num(r[7]); turn = num(r[4] or '0')
        k, _, rest = o.partition(' ')
        if k in ('poly', 'cave'):
            pts = corners(rest); g = Polygon(pts); mid = (round(g.centroid.x, 1), round(g.centroid.y, 1)); shape = (k, pts)
        else:
            mid = corners(r[3].replace(', ', ','))[0]; v = [num(q) for q in rest.split(' × ')]; shape = (k, *v)
        roof = 'sky' if kind == 'court' else roofs.get(id, 'cave' if kind == 'cave' else 'flat')
        chs.append(Ch(id, kind, (mid[0], y, mid[1]), shape, round(sp - y, 2), (roof, round(top - sp, 2)), turn=turn, decks=decks.get(id, []), pits=pits.get(id, [])))
    for r in rows(D + '_ways.md'):
        a, b = r[0].strip('`'), r[1].strip('`'); b = None if 'open air' in b else b
        at = corners(r[2].replace(', ', ','))[0]; size, _, head = r[4].partition(', '); w, h = [num(q) for q in size.split(' × ')]
        s = r[5]; kind = next((q for q in ('shortcut', 'window', 'balcony', 'drop') if q in s), 'open'); note = r[6]
        if 'hidden' in s: note = s + ('; ' + note if note else '')
        if 'mist' in s: note = 'the mist' + ('; ' + note if note else '')
        ways.append(Way(a, b, at, num(r[3]), w, h, head or 'flat', kind, note=note, side=(sides.get((a, b), a) if kind == 'shortcut' else None)))
    return chs, ways
def line(c, id, a, b, n, y, note='', first=''):
    """n of a thing from a to b, evenly"""
    return [(c, id, round(a[0] + (b[0] - a[0]) * (i / (n - 1) if n > 1 else .5), 2), round(a[1] + (b[1] - a[1]) * (i / (n - 1) if n > 1 else .5), 2), y, note) for i in range(n)]
def about(c, id, x, z, r, bearings, y, note=''):
    return [(c, id, round(x + r * math.sin(math.radians(b)), 2), round(z - r * math.cos(math.radians(b)), 2), y, note) for b in bearings]
def put(c, id, y, note, *at): return [(c, id, x, z, y, note) for x, z in at]

def ladder_of(at, y0, y1, look):
    d = ladder(at, y0, y1); d['look'] = look; return d
def say(P, **notes):
    """what the plan's data has no other place for (traps, water, which way a roof slopes): it goes with the chamber to the builder"""
    for k, v in notes.items(): P.ch[k].note = v
