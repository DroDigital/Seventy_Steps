"""gen.py <key> <id> <tale text>: makes the kit's template out of draft/<key>.src.md, then lets the kit fill and check it."""
import sys, re, importlib, subprocess, os
key, id, tale = sys.argv[1:4]
sys.path.insert(0, os.getcwd())
import kitload
m = importlib.import_module(id); T = {}
for (c, i, x, z, y, *n) in m.THINGS: T.setdefault(c, {}).setdefault((i, n[0] if n else ''), []).append((x, z, y))
f = lambda v: f'{v:g}'.replace('-', '−')
def things(c):
    out = []
    for (i, note), at in T.get(c, {}).items():
        ys = {q[2] for q in at}; p = lambda q: f'({f(q[0])}, {f(q[1])}' + ('' if len(ys) == 1 else f', y {f(q[2])}') + ')'
        L = [p(q) for q in at] if len(at) <= 6 else [p(at[0]), p(at[1]), '…', p(at[-1])]
        out.append(f'`{i}`' + (f' × {len(at)}' if len(at) > 1 else '') + ' at ' + ', '.join(L) + (f', y {f(at[0][2])}' if len(ys) == 1 and at[0][2] != m.P.ch[c].y else '') + (f': {note}' if note else ''))
    return '; '.join(out)
import json, collections
NP = f'$S/assets/needs/{id}.json'; needs = json.load(open(NP, encoding='utf8')); have = collections.Counter(q[1] for q in m.THINGS); moved = []
for q in needs:
    if have[q['id']] != q['count']: moved.append(f"{q['id']} {q['count']}>{have[q['id']]}"); q['count'] = have[q['id']]
if moved: print('counts set by the plan:', ', '.join(moved)); json.dump(needs, open(NP, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
t = open(f'draft/{key}.src.md', encoding='utf8').read()
a, b = t.index('## 3. The chambers'), t.index('## 4. The ways'); sec = t[a:b]
sec = sec.replace('{{TABLE}}\n\n', '')
parts = re.split(r'(?m)^(?=- \*\*`)', sec); seen = []
for n, p in enumerate(parts):
    q = re.match(r'- \*\*`(\w+)`\*\*( \([^\n]*?\))?: ?', p)
    if not q: continue
    c = q.group(1); seen.append(c); tail = ''
    body = p[q.end():].rstrip('\n'); rest = ''
    if '\n\n' in body: body, rest = body.split('\n\n', 1); rest = '\n' + rest
    add = []
    if things(c): add.append('*Stands*: ' + things(c) + '.')
    if any(z[0] == c for z in m.FOES): add.append(f'*Foes*: [[f:{c}]]')
    if any(z[0] == c for z in m.FINDS): add.append(f'*Finds*: [[i:{c}]]')
    parts[n] = f'- **`{c}`**{q.group(2) or ""} [[m:{c}]]\n  {body}\n' + ''.join('  ' + s + '\n' for s in add) + rest
miss = [c for c in m.P.order if c not in seen]
if miss: print('NO WORDS FOR', miss)
t = t[:a] + ''.join(parts) + t[b:]
t = t.replace('{{WAYS}}', '[[ways]]').replace('\n{{CLIMBS}}\n', '')
assert '{{' not in t, re.findall(r'\{\{.*', t)[:3]
open(f'{id}.md', 'w', encoding='utf8').write(t)
# my own proof of every curly quotation in the whole book, against the tale
norm = lambda s: re.sub(r'\s+', ' ', s.replace('’', "'").replace('‘', "'").replace('—', '-').replace('–', '-').replace('“', '"').replace('”', '"'))
src = norm(open(tale, encoding='utf8').read())
for q in re.findall(r'“([^”]+)”', t):
    for part in q.split('…'):
        s = norm(part).strip(' .,;:')
        if s and s not in src: print('NOT IN THE TALE:', part)
r = subprocess.run([sys.executable, '$S/bin/plankit/book.py', id, tale], capture_output=True, text=True); print(r.stdout[-6000:], r.stderr[-3000:])
