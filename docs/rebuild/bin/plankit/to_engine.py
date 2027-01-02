"""
A plan's plain data ($S/plans/<id>.json) as the first draft of the engine's own plan file (src/data/plans/<id>.ts): every chamber, deck, pit, way, creature, find and
thing at the exact place its designer drew it, in the engine's frames (data/chambers.ts). What the data does not hold stands as a comment for the hand that builds:
the skins, the lamps, the ways things face, which roof a phrase means, and whatever a designer left in words only.
usage: python3 to_engine.py <id> [<id> ...] [--to <folder>] [--types <module path>]
"""
import sys, os, json, math, re
HERE = os.path.dirname(os.path.abspath(__file__)); S = os.path.dirname(os.path.dirname(HERE))

def n(v, d=2):
    v = round(float(v), d); return str(int(v)) if v == int(v) else f'{v:g}'
def q(s): return "'" + str(s).replace('\\', '\\\\').replace("'", "\\'") + "'"
def words(s): return re.sub(r'\s+', ' ', str(s or '')).strip()

class Frame:
    def __init__(f, at, turn): f.x, f.z, f.t = at[0], at[2], math.radians(turn or 0)
    def uv(f, x, z):
        dx, dz = x - f.x, z - f.z
        return dx * math.cos(f.t) + dz * math.sin(f.t), dx * math.sin(f.t) - dz * math.cos(f.t)
    def at(f, p): u, v = f.uv(*p); return f'[{n(u)}, {n(v)}]'
    def poly(f, pts): return [f.uv(*p) for p in pts]

def points(P): return '[' + ', '.join(f'[{n(u)}, {n(v)}]' for u, v in P) + ']'
def upright(P):
    """the two corners of a rectangle that stands square in the frame, or None"""
    if len(P) != 4: return None
    us, vs = sorted({round(p[0], 2) for p in P}), sorted({round(p[1], 2) for p in P})
    return (us[0], vs[0], us[1], vs[1]) if len(us) == 2 and len(vs) == 2 else None

def shape(c, f):
    s = c['shape']; k = s[0]
    if k == 'rect': return f"{{ kind: 'rect', wide: {n(s[1])}, long: {n(s[2])}" + (f', cut: {n(s[3])}' if len(s) > 3 and s[3] else '') + ' }'
    if k == 'round': return f"{{ kind: 'round', r: {n(s[1])} }}"
    if k == 'oval': return f"{{ kind: 'oval', wide: {n(s[1])}, long: {n(s[2])} }}"
    if k == 'ngon': return f"{{ kind: 'ngon', n: {n(s[1])}, r: {n(s[2] * math.cos(math.pi / s[1]))} }}"        # (the kit measures to a corner, the engine to the middle of a side)
    if k == 'apse': return f"{{ kind: 'apse', wide: {n(s[1])}, long: {n(s[2])} }}"
    return f"{{ kind: '{'cave' if k == 'cave' else 'poly'}', points: {points(f.poly(s[1]))} }}"

def roof(c, wide, long):
    r = c['roof']; w = words(r[0]).lower(); rise = float(r[1]) if len(r) > 1 and r[1] else 0
    plain = w in ('flat', 'beams', 'truss', 'barrel', 'groin', 'dome', 'corbel', 'slabs', 'cave', 'slant', 'night', 'sky')
    has = lambda *k: any(x in w for x in k)
    across = max(1, round(wide / 7.5)); along = max(1, round(long / (wide / across)))
    if w == 'sky' or (not plain and has('sky', 'open to')): t = "{ kind: 'sky' }"
    elif has('night', 'never seen', 'the dark'): t = "{ kind: 'night' }"
    elif w == 'cave' or has('rock', 'roots', 'earth'): t = f"{{ kind: 'cave', rise: {n(rise or 1)} }}"
    elif w == 'slant' or has('slop'): t = f"{{ kind: 'slant', low: {n(max(2.3, c['high'] - rise))}, toward: 'v+' }}"
    elif has('groin', 'gothic', 'rib', 'umbrella'): t = f"{{ kind: 'groin', bays: [{across}, {along}], rise: {n(rise or wide / across / 2)}" + (', pointed: true' if has('point', 'gothic') else '') + (', ribs: true' if has('rib', 'gothic', 'umbrella') else '') + ' }'
    elif has('barrel', 'vault'): t = f"{{ kind: 'barrel', rise: {n(rise or wide / 2)}" + (', across: true' if wide > long * 1.1 else '') + ' }'
    elif has('dome'): t = f"{{ kind: 'dome', rise: {n(rise or wide / 3)} }}"
    elif has('corbel') and not has('slab'): t = f"{{ kind: 'corbel', rise: {n(rise or 1)} }}"
    elif has('slab'): t = "{ kind: 'slabs' }"
    elif has('truss'): t = f"{{ kind: 'truss', rise: {n(rise or wide / 3)} }}"
    elif has('beam'): t = "{ kind: 'beams' }"
    else: t = "{ kind: 'flat' }"
    ask = '' if plain and w not in ('groin', 'slant') else (f' // "{words(r[0])}"' + (f', {n(rise)} m of rise' if rise else '') if w else f' // not said here: {n(rise)} m of rise')
    if w == 'groin': ask = ' // its bays are my guess'
    if w == 'slant': ask = ' // toward which side: the book'
    return t + ',' + ask

def holes(H, f): return ', holes: [' + ', '.join(f"{{ shape: {{ kind: 'poly', points: {points(f.poly(h))} }} }}" for h in H) + ']' if H else ''

def off_wall(c, x, z):
    """the bearing (degrees clockwise from north) from a place to the nearest wall of its chamber"""
    P = c['poly']; best = (1e9, 0)
    for i, (x0, z0) in enumerate(P):
        x1, z1 = P[(i + 1) % len(P)]; L = (x1 - x0) ** 2 + (z1 - z0) ** 2 or 1
        t = min(1, max(0, ((x - x0) * (x1 - x0) + (z - z0) * (z1 - z0)) / L)); px, pz = x0 + t * (x1 - x0), z0 + t * (z1 - z0); d = math.hypot(px - x, pz - z)
        if d < best[0]: best = (d, math.degrees(math.atan2(px - x, -(pz - z))) % 360)
    return best

def deck(d, c, f, i):
    k = d['k']; say = words(d.get('name')); note = f' // {say}' if say else ''
    if k == 'floor':
        P = f.poly(d['poly']); r = upright(P); more = []
        if d.get('under') == 'solid' or d['y'] - c['y'] > 1.2: more.append(f"under: '{d.get('under', 'open')}'") if (d.get('under') == 'solid') != (d['y'] - c['y'] <= 1.2) else None
        h = holes(d.get('holes'), f)
        if r: return f"slab({n(r[0])}, {n(r[1])}, {n(r[2])}, {n(r[3])}, {n(d['y'])}" + (', { ' + ', '.join(more + ([h[2:]] if h else [])) + ' }' if more or h else '') + '),' + note
        return f"{{ kind: 'floor', at: [0, 0], shape: {{ kind: 'poly', points: {points(P)} }}, y: {n(d['y'])}" + (', ' + ', '.join(more) if more else '') + h + ' },' + note
    if k == 'flight':
        more = ([f"under: '{d['under']}'"] if d.get('under') else []) + (['ramp: true'] if d.get('ramp') else [])
        return f"flight({f.at(d['a'])}, {f.at(d['b'])}, {n(d['y0'])}, {n(d['y1'])}, {n(d['wide'])}" + (', { ' + ', '.join(more) + ' }' if more else '') + '),' + note
    if k == 'ring':
        gaps = []
        for g in d.get('gap') or []:                                                              # (the kit cuts a gap out as a polygon: here, the angles it spans about the chamber's middle)
            m = (sum(p[0] for p in g) / len(g), sum(p[1] for p in g) / len(g)); mu, mv = f.uv(*m); mid = math.degrees(math.atan2(mu, mv))
            dev = [((math.degrees(math.atan2(*f.uv(*p))) - mid + 180) % 360) - 180 for p in g]
            gaps.append(f'[{n((mid + min(dev)) % 360, 0)}, {n((mid + max(dev)) % 360, 0)}]')
        return f"{{ kind: 'ring', inner: {n(d['inner'])}, y: {n(d['y'])}" + (f", gap: [{', '.join(gaps)}]" if gaps else '') + ' },' + note
    if k == 'spiral':
        return f"{{ kind: 'spiral', at: {f.at(d['at'])}, r0: {n(d['r0'])}, r1: {n(d['r1'])}, y0: {n(d['y0'])}, y1: {n(d['y1'])}, from: {n((d['from'] - (c.get('turn') or 0)) % 360, 1)}, sweep: {n(d['sweep'], 1)}" + (', ramp: true' if d.get('ramp') else '') + ' },' + note
    if k == 'ladder':
        far, bearing = off_wall(c, *d['at'])
        look = words(d.get('look')).lower(); known = next((q_ for q_ in ('iron', 'rope', 'holds', 'wood') if q_ in look), None)
        return f"{{ kind: 'ladder', at: {f.at(d['at'])}, face: {n((bearing - (c.get('turn') or 0)) % 360, 0)}, y0: {n(d['y0'])}, y1: {n(d['y1'])}" + (f", look: '{known}'" if known else '') + ' },' + (note or ' //') + (f' (it faces the nearest wall, {n(far, 1)} m off: see the book)' if far > .4 else '')
    if k == 'lift':
        s = f"{{ kind: 'round', r: {n(d['r'])} }}" if 'r' in d else f"{{ kind: 'poly', points: {points([(a - f.uv(*d['at'])[0], b - f.uv(*d['at'])[1]) for a, b in f.poly(d['poly'])])} }}"
        return f"{{ kind: 'lift', id: '{c['id']}_lift{'' if i == 0 else i}', at: {f.at(d['at'])}, shape: {s}, stops: [{', '.join(n(y) for y in d['stops'])}], look: {q(words(d.get('look')) or 'cage')} }}," + note
    return f'// {k}: {json.dumps(d)}'

def pit(p, c, f):
    w = words(p.get('what')).lower(); P = points(f.poly(p['poly'])); y = p.get('y')
    head = f"at: [0, 0], shape: {{ kind: 'poly', points: {P} }}"
    if any(k in w for k in ('water', 'pool', 'ooze', 'pond', 'brine', 'lake', 'slime', 'tank', 'cistern')): return f"{{ kind: 'pool', {head}, y: {n(y if y is not None else c['y'] - 1.6)}, water: {n(p.get('water', c['y'] - .25))} }}, // {w}: how deep, the book"
    if y is not None: return f"{{ kind: 'basin', {head}, y: {n(y)} }}, // {w}"
    return f"{{ kind: 'chasm', {head} }}, // {w}"

def put(o, f, extra=''): return f"at: {f.at((o['x'], o['z']))}{extra}"

def draft(id, types):
    d = json.load(open(f'{S}/plans/{id}.json')); L = []; W = L.append; by = {}
    for k in ('foes', 'finds', 'things'):
        for o in d.get(k) or []: by.setdefault((k, o['chamber']), []).append(o)
    W(f'// The first draft of {id}, written from its designer\'s own data by plankit/to_engine.py: every measure is the plan\'s. To be finished by hand from docs/places/{id}.md')
    W(f"import {{ flight, slab, way, type ChamberDef, type WayDef }} from '{types}';\n")
    W("const skin = '' as ChamberDef['skin']; // each chamber gets its own (data/skins.ts), from the book's section on it\n")
    W('export const chambers: readonly ChamberDef[] = ['); ring = d.get('ring')
    for c in d['chambers']:
        f = Frame(c['at'], c['turn']); us = [p[0] for p in f.poly(c['poly'])]; vs = [p[1] for p in f.poly(c['poly'])]
        if words(c.get('note')): W(f"  // {words(c['note'])}")
        W('  {'); W(f"    id: '{c['id']}',"); W(f"    kind: '{c['kind']}',"); W(f"    at: [{', '.join(n(v) for v in c['at'])}],")
        if c.get('turn'): W(f"    turn: {n(c['turn'])},")
        W(f'    shape: {shape(c, f)},'); W(f"    high: {n(c['high'])},"); W(f'    roof: {roof(c, max(us) - min(us), max(vs) - min(vs))}'); W('    skin,')
        for s in c.get('say') or []: W(f'    // still to be placed: {words(s)}')
        if c['decks']:
            W('    decks: ['); [W('      ' + deck(q_, c, f, i)) for i, q_ in enumerate(c['decks'])]; W('    ],')
        if c['pits']:
            W('    pits: ['); [W('      ' + pit(q_, c, f)) for q_ in c['pits']]; W('    ],')
        if ring and ring.get('chamber') == c['id']: W(f"    ring: {{ at: {f.at((ring['x'], ring['z']))}, r: {n(ring['r'])} }},")
        level = lambda o: '' if abs(o['y'] - c['y']) < .02 else f", y: {n(o['y'])}"
        foes = by.pop(('foes', c['id']), [])
        if foes:
            W('    foes: ['); [W(f"      {{ id: '{o['id']}', {put(o, f, level(o))} }}, // {words(o['note'])}") for o in foes]; W('    ],')
        done = set()
        for o in by.pop(('finds', c['id']), []):
            w = o['id'].lower(); key = 'cache' if 'casket' in w else 'box' if 'cartridge' in w else None
            if key and key not in done: W(f"    {key}: {f.at((o['x'], o['z']))}, // {o['id']}, y {n(o['y'])}: {words(o['note'])}"); done.add(key)
            else: W(f"    // {o['id']} at {f.at((o['x'], o['z']))}, y {n(o['y'])}: {words(o['note'])}")
        things = by.pop(('things', c['id']), [])
        if things:
            W('    set: ['); [W(f"      {{ id: '{o['id']}', {put(o, f, level(o))} }}, // {words(o['note'])}") for o in things]; W('    ],')
        W('  },')
    W('];\n'); W('export const ways: readonly WayDef[] = [')
    floors = {c['id']: c['y'] for c in d['chambers']}
    for w in d['ways']:
        a, b = w['a'], w['b']; ask = ''
        if w['kind'] in ('shortcut', 'drop') and w.get('side') and w['side'] == b: a, b = b, a      # the engine's `a` is the side it is opened from
        if w['kind'] == 'shortcut' and not w.get('side'): ask = ' (which side opens it: the book)'
        more = [f"at: [{n(w['at'][0])}, {n(w['at'][1])}]"] if w.get('at') else []
        more += [f"y: {n(w['y'])}", f"wide: {n(w['wide'])}", f"high: {n(w['high'])}"]
        if w.get('head') and w['head'] != 'flat': more.append(f"head: '{w['head']}'")
        if w['kind'] != 'open': more.append(f"kind: '{w['kind']}'")
        say = '; '.join(x for x in (words(w.get('leaf')), words(w.get('note'))) if x)
        W(f"  way('{a}', {q(b) if b else 'null'}, {{ {', '.join(more)} }})," + (f' // {say}{ask}' if say or ask else ''))
    W('];')
    if by: W('\n// Said of chambers this plan does not have: ' + '; '.join(f'{k[0]} in {k[1]}' for k in by))
    return '\n'.join(L) + '\n'

if __name__ == '__main__':
    A = sys.argv[1:]; to, types = f'{S}/plans/ts', '../chambers'
    for k in ('--to', '--types'):
        if k in A:
            i = A.index(k); v = A[i + 1]; del A[i:i + 2]
            if k == '--to': to = v
            else: types = v
    os.makedirs(to, exist_ok=True)
    for id in A or sorted(p[:-5] for p in os.listdir(f'{S}/plans') if p.endswith('.json')):
        t = draft(id, types); open(f'{to}/{id}.ts', 'w').write(t); print(id, t.count('\n'), 'lines')
