"""The families' records out of what was recovered: records.py <recovered.json> <main transcript> <lists dir> <raw dir> <sources dir>"""
import hashlib, json, os, re, sys
rec, main, lists, raw, out = sys.argv[1:6]
r = json.load(open(rec))
task = r['task']


def objs(v):
    if isinstance(v, dict):
        yield v
        for x in v.values(): yield from objs(x)
    elif isinstance(v, list):
        for x in v: yield from objs(x)


for line in open(main, encoding='utf8'):  # the listing of the account's tasks, asked for afterwards
    if '"task_id' not in line and 'task_id' not in line: continue
    try: o = json.loads(line)
    except Exception: continue
    c = (o.get('message') or {}).get('content')
    for b in c if isinstance(c, list) else []:
        if not isinstance(b, dict) or b.get('type') != 'tool_result': continue
        t = b['content'] if isinstance(b['content'], str) else ''.join(x.get('text', '') for x in b['content'] if isinstance(x, dict))
        try: j = json.loads(t)
        except Exception: continue
        for x in objs(j):
            if 'task_id' in x and x.get('model_ids'): task.setdefault(x['task_id'], {}).update(model=x['model_ids'][0], status=x.get('status'))

plan = {}
for f in sorted(os.listdir(lists)):
    if f == 'README.md' or not f.endswith('.md'): continue
    for line in open(os.path.join(lists, f), encoding='utf8'):
        if not line.startswith('- '): continue
        p = [q.strip() for q in line[2:].split(' — ')]
        plan[p[0].split()[0]] = dict(family=f[:-3], what=p[1] if len(p) > 1 else '', size=p[2] if len(p) > 2 else '', uses=p[3] if len(p) > 3 else '', rest=' — '.join(p[4:]))


def size(t):
    m = re.search(r'([\d.]+)\s*×\s*([\d.]+)\s*×\s*([\d.]+)', t)
    return [float(v) for v in m.groups()] if m else None


def uses(t):
    got, kind = [], ''
    for w in re.split(r'[,;]\s*', t):
        m = re.match(r'^(?:([a-z]+):)?([a-z0-9_]+)$', w.strip())
        if not m: continue
        kind = m.group(1) or kind
        got.append(f'{kind}:{m.group(2)}' if kind else m.group(2))
    return got


sha = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest() if os.path.exists(p) and os.path.getsize(p) else None
fams = {}
for key, g in sorted(r['gen'].items(), key=lambda kv: task.get(kv[1]['task'], {}).get('create_time', '')):
    i, take = re.match(r'^s7-(.+?)-(t\d+|tj)$', key).groups()
    p = plan.get(i, {})
    d = os.path.join(raw, i)
    e = dict(id=i, what=p.get('what', ''), size=size(p.get('size', '')), fit=None, turn=-90, page=1024, uses=uses(p.get('uses', '')), breaks='B' in re.findall(r'\b[BM]\b', p.get('rest', '')), moves=None,
             words=g['words'], **{'not': g['no']}, model=task[g['task']].get('model'), parts=None, takes=1, made='2026-12-31', sha256=sha(d + '/whole.glb'), partsSha256=sha(d + '/parts.glb'),
             notes='Recovered from the maker\'s run, which was cut off: its picture has still to be judged, and size, fit, uses and turn to be looked over.' + (f" The list says of its parts: {p['rest']}." if p.get('rest') else '') + (f" The list says of its use: {p['uses']}." if p.get('uses') else ''))
    s = e['size']
    if s: e['fit'] = ['width', 'height', 'depth'][s.index(max(s))]
    if g['params'].get('model_version') != 'v3.5-20261108' or g['params'].get('texture_quality') != 'standard': e['notes'] += ' Made with: ' + json.dumps(g['params'])
    fam = fams.setdefault(p.get('family') or r['families'][g['who']], [])
    old = next((x for x in fam if x['id'] == i), None)
    if old: old['notes'] += f" Take {take}: {e['model']}, with other words."; old['takes'] += 1; old.setdefault('others', []).append(dict(take=take, model=e['model'], words=e['words'])); continue
    fam.append(e)
first = json.load(open(os.path.join(out, 'first.json'), encoding='utf8'))
every = {m['id']: m for m in first['models']}
for l in fams.values(): every.update({m['id']: m for m in l})
by_model = {m['model']: m for m in every.values()}
for key, g in r['seg'].items():
    m = by_model.get(g['source'])
    if not m: print('parts of an unknown model', key); continue
    m['parts'] = task[g['task']].get('model')
    m['breaks'] = m['breaks'] or not m['moves']
for m in every.values():
    d = os.path.join(raw, m['id'])
    m['sha256'] = m.get('sha256') or sha(d + '/whole.glb')
    m['partsSha256'] = m.get('partsSha256') or sha(d + '/parts.glb')
    if m['parts'] and 'parts still to be made' in (m['notes'] or ''): m['notes'] = m['notes'].replace('parts still to be made', '').strip()
    if m['turn'] == 0: m['turn'] = -90; m['notes'] = (m['notes'] + ' ' if m['notes'] else '') + "Tripo's front is on +x: turned to +z."
for fam, l in {**fams, 'first': first['models']}.items():
    p = os.path.join(out, fam + '.json')
    if fam != 'first' and os.path.exists(p): print('kept', p); continue
    open(p + '.tmp', 'w', encoding='utf8').write(json.dumps(dict(family=fam, models=l), indent=2, ensure_ascii=False) + '\n')
    os.replace(p + '.tmp', p)
    print(fam, len(l), 'without model:', [m['id'] for m in l if not m['model']], 'without size:', [m['id'] for m in l if not m['size']], 'parts:', [m['id'] for m in l if m['parts']])
