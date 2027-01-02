"""Writes a plan of the first designer's kit (work/d5/plans/<mod>.py) down as source of the shared kit, once; from then on the written file is edited by hand."""
import sys, math, importlib
sys.path.insert(0, '$S/work/d5/plans')
mod, out = sys.argv[1], sys.argv[2]
m = importlib.import_module(mod); P = m.P
g = lambda v: f'{round(float(v), 2):g}'
def pt(p): return f'({g(p[0])}, {g(p[1])})'
def pts(L): return '[' + ', '.join(pt(p) for p in L) + ']'
def pol(poly): return pts(list(poly.exterior.coords)[:-1])
def nm(s, d): return f"named({s}, {d['n']!r})" if d.get('n') else s
def deck(c, d):
    k = d['k']
    if k == 'floor':
        w = d.get('world') or list(c.region(d).exterior.coords)[:-1]
        return nm(f"floor({pts(w)}, {g(d['y'])}{', ' + repr('solid') if 'solid' in d.get('n', '') else ''})", d)
    if k == 'flight': return nm(f"flight({pt(d['a'])}, {pt(d['b'])}, {g(d['y0'])}, {g(d['y1'])}, {g(d['wide'])}{', ramp=True' if d['ramp'] else ''})", d)
    if k == 'ring': return nm(f"ring({g(d['inner'])}, {g(d['y'])})", d)
    if k == 'spiral': return nm(f"spiral({pt(d['at'])}, {g(d['r0'])}, {g(d['r1'])}, {g(d['y0'])}, {g(d['y1'])}, {g((d['from'] + 90) % 360)}, {g(d['sweep'])})", d)
    if k == 'ladder': return nm(f"ladder({pt(d['at'])}, {g(min(d['y0'], d['y1']))}, {g(max(d['y0'], d['y1']))})", d)
    if k == 'lift': return nm(f"lift({pt(d['at'])}, {g(d['shape'][1])}, {tuple(d['stops'])})", d)
L = ["from five import *", "", "ch = ["]
for c in P.ch:
    sh = f"('{'cave' if c.kind == 'cave' else 'poly'}', {pts(c.world)})" if c.world else repr(tuple(c.shape))
    at = f'({g(c.at[0])}, {g(c.at[1])}, {g(c.at[2])})'
    roof = "('sky', 0)" if c.sky else f"({c.roof!r}, {g(c.rise)})"
    L.append(f" Ch('{c.id}', '{c.kind}', {at}, {sh}, {g(c.high)}, {roof}{f', turn={g(c.turn)}' if c.turn else ''}, decks=[")
    for d in c.decks: L.append(f"   {deck(c, d)},")
    L.append(' ]' + (', pits=[' + ', '.join(f"pit({pol(c.region(q))}, {q.get('n', 'pit')!r})" for q in c.pits) + ']' if c.pits else '') + (f', note={c.note!r}' if c.note else '') + '),' + (f'  # {"; ".join(c.foes)}' if c.foes else ''))
L += [']', 'ways = [']
for w in P.ways:
    L.append(f" Way({w.a!r}, {w.b!r}, {pt(w.at)}, {g(w.y)}, {g(w.wide)}, {g(w.high)}, {w.head!r}" + (f', kind={w.kind!r}' if w.kind != 'open' else '') + (f', leaf={w.leaf!r}' if w.leaf else '') + f', note={w.note!r}' + (', side=' + repr(w.a) if w.kind == 'shortcut' else '') + '),')
L += [']', f"P = Five({P.id!r}, ch, ways, limits={P.below!r}, foot={P.foot!r})"]
for c in P.ch:
    if c.ring: L.append(f"RING = dict(chamber={c.id!r}, x={c.ring[0][0]}, z={c.ring[0][1]}, r={c.ring[1]})")
L += ['FOES = [', ']', 'FINDS = [', ']', 'THINGS = [', ']', "if __name__ == '__main__': report(P)", '']
open(out, 'w').write('\n'.join(L))
