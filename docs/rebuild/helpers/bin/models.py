"""models.py: the makers' helper. It reads what Tripo's tools were asked and answered out of this session's own record, so that no prompt, id or link is copied by hand:
the words, the model's id, its parts and exports go into the family's record (tools/props/sources/<family>.json in the assets' working copy) by themselves.

  models.py status <family> | all              every id of the family's list: what is there, what is still to do
  models.py views  <family> <id> ...           only where you doubt: Tripo's own pictures (call tripo_get_model_asset for them first) on one sheet
  models.py files  <family> <id> ...           fetches the exported models, whole or in parts, whichever tripo_get_model_export has answered for; unpacks them; writes hashes, and
                                               true proportions; draws each from four sides on one sheet (parts coloured apart)
  models.py set    <family> <id> key=json ...  size=[x,y,z] fit="height" turn=-90 page=1024 uses=["rock:boulder"] realms=["hub"] breaks=true moves={"lid":"..."} notes="..." model="<id of the take kept>"
  models.py what   <family> <id> ...           the record's entry, to read
  models.py row    <family> <row> <id> ...     a ROW: several things made by one generation (key s7-<row>-t1), named from the left as its front shows them. Call it when tripo_get_model_export has answered for
                                               the row (and, if the row was split into parts, for the parts too): fetches it, cuts it into its things, sets each straight, records, measures and draws them
  models.py words  <family> [<id> ...]         what the list asks of each thing still to make, in full: what, size, count, words, not (for the places' own things)

Keys it knows a model by: tripo_text_to_model with idempotency_key s7-<id>-t1 (t2, t3). Everything else is found from the model's id. Run with python -I. It never prints a link."""
import glob, hashlib, json, os, re, subprocess, sys

S = '/tmp/claude-0/s/191717298338/scratchpad'
ROOT = '/root/.claude/projects/-home-user-Seventy-Steps/'
WT = S + '/wt/assets'
SRC = WT + '/tools/props/sources/'
PY = S + '/venv/bin/python'
HOSTS = ('tripo3d.com', 'tripo3d.ai')


def objs(v):
    if isinstance(v, dict):
        yield v
        for x in v.values():
            yield from objs(x)
    elif isinstance(v, list):
        for x in v:
            yield from objs(x)


def read_all():
    gen, seg, exp, task, view, file = {}, [], [], {}, {}, {}
    files = [f for f in glob.glob(ROOT + '**/*.jsonl', recursive=True) if not f.endswith('journal.jsonl')]
    for f in sorted(files, key=os.path.getmtime):
        uses = {}
        with open(f, encoding='utf8', errors='replace') as lines:
            for line in lines:
                if 'tripo' not in line and 'task_id' not in line and 'export_id' not in line and 'model_id' not in line:
                    continue
                try:
                    o = json.loads(line)
                except Exception:
                    continue
                c = (o.get('message') or {}).get('content')
                for b in c if isinstance(c, list) else []:
                    if not isinstance(b, dict):
                        continue
                    if b.get('type') == 'tool_use':
                        uses[b['id']] = (b['name'].split('__')[-1], b['input'])
                    if b.get('type') != 'tool_result' or b.get('is_error'):
                        continue
                    n, i = uses.get(b.get('tool_use_id'), ('?', {}))
                    if not n.startswith('tripo_'):
                        continue
                    t = b['content'] if isinstance(b['content'], str) else ''.join(x.get('text', '') for x in b['content'] if isinstance(x, dict))
                    try:
                        r = json.loads(t)
                    except Exception:
                        continue
                    for x in objs(r):
                        if 'task_id' in x and 'status' in x:
                            k = task.setdefault(x['task_id'], {})
                            k['status'] = x['status']
                            if x.get('model_ids'):
                                k['model'] = x['model_ids'][0]
                            if x.get('export_id'):
                                k['export'] = x['export_id']
                        if x.get('model_id') and x.get('image_url'):
                            view[x['model_id']] = x['image_url']
                        if x.get('export_id') and x.get('download_url'):
                            file[x['export_id']] = x['download_url']
                    tid = (r.get('task') or {}).get('task_id') if isinstance(r, dict) else None
                    if not tid:
                        continue
                    if n == 'tripo_text_to_model' and re.match(r'^s7-.+-(t\d+|tj)$', i.get('idempotency_key', '')):
                        gen[i['idempotency_key']] = dict(task=tid, words=i.get('prompt_text'), no=i.get('negative_prompt'))
                    if n == 'tripo_segment_model':
                        seg.append(dict(task=tid, source=i['source_model_id']))
                    if n == 'tripo_export_model':
                        exp.append(dict(task=tid, source=i['source_model_id'], size=i.get('texture_size')))
    return gen, seg, exp, task, view, file


def plan_of(fam):
    got = {}
    p = f'{S}/assets/lists/{fam}.md'
    if fam.startswith('places'):  # what Tripo makes for the dungeons and arenas alone (assets/lists/places.md: rows and solos; the designers' words are in the needs)
        mine = json.load(open(f'{S}/assets/lists/places_hands.json', encoding='utf8')).get(fam)  # (each hand has a record file of its own: places_castles, places_deep ...)
        for f in sorted(glob.glob(f'{S}/assets/needs/*.json')):
            place = os.path.basename(f)[:-5]
            for x in json.load(open(f, encoding='utf8')):
                if x.get('words') and x['id'] in (mine or ()):
                    e = got.setdefault(x['id'], dict(what=x['what'], size=x['size'], uses=[], B=False, M=False, rest=x['words'], need=x))
                    e['uses'].append(f'place:{place}'); e['B'] |= bool(x['breaks']); e['M'] |= bool(x['moves'])
        return got
    if not os.path.exists(p):
        return got
    for line in open(p, encoding='utf8'):
        if not line.startswith('- '):
            continue
        q = [x.strip() for x in line[2:].split(' — ')]
        first = q[0].split()[0].strip('`')
        if re.fullmatch(r'[a-z0-9_]+', first) and len(q) > 1:
            m = re.search(r'([\d.]+)\s*×\s*([\d.]+)\s*×\s*([\d.]+)', line)
            uses, kind = [], ''
            for w in re.split(r'[,;]\s*', q[3] if len(q) > 3 else ''):
                k = re.match(r'^(?:([a-z]+):)?([a-z0-9_]+)$', w.strip())
                if k:
                    kind = k.group(1) or kind
                    uses.append(f'{kind}:{k.group(2)}' if kind else k.group(2))
            rest = ' — '.join(q[3:])
            got[first] = dict(what=q[1], size=[float(v) for v in m.groups()] if m else None, uses=uses, B=bool(re.search(r'(?:^|— |\s)B\b', rest)), M=bool(re.search(r'— M\b|^M\b', rest)), rest=rest)
        else:
            for w in re.findall(r'\b[a-z]+_[a-z0-9_]*_[a-z]\b', line):
                got.setdefault(w, dict(what='', size=None, uses=[], B=False, M=False, rest=''))
    return got


def load(fam):
    p = SRC + fam + '.json'
    return json.load(open(p, encoding='utf8')) if os.path.exists(p) else dict(family=fam, models=[])


def save(fam, d):
    p = SRC + fam + '.json'
    open(p + '.tmp', 'w', encoding='utf8').write(json.dumps(d, indent=2, ensure_ascii=False) + '\n')
    os.replace(p + '.tmp', p)


def home(i, fam):  # the first nine things have a record of their own
    return 'first' if fam != 'first' and any(m['id'] == i for m in load('first')['models']) else fam


def sync(fam, seen):
    gen, seg, exp, task, view, file = seen
    plan = plan_of(fam)
    d = load(fam)
    by = {m['id']: m for m in d['models']}
    takes = {}
    for key, g in gen.items():
        i, t = re.match(r'^s7-(.+)-(t\d+|tj)$', key).groups()
        if (i in plan or i in by) and home(i, fam) == fam:
            takes.setdefault(i, []).append((9 if t == 'tj' else int(t[1:]), g))
    for i, l in takes.items():
        l.sort(key=lambda x: x[0])
        p = plan.get(i, {})
        e = by.get(i)
        done = [(t, g, task.get(g['task'], {}).get('model')) for t, g in l]
        known = {e.get('model'), *(o['model'] for o in e.get('others', []))} if e else set()
        for t, g, m in done:
            if not m or m in known:
                continue
            if e is None:
                s = p.get('size')
                e = by[i] = dict(id=i, what=p.get('what', ''), size=s, fit=['width', 'height', 'depth'][s.index(max(s))] if s else None, turn=-90, page=1024, uses=p.get('uses', []), breaks=p.get('B', False), moves=None, words=g['words'], **{'not': g['no']}, model=m, parts=None, takes=1, made='2026-12-31', sha256=None, partsSha256=None, notes='')
                d['models'].append(e)
            else:  # a later take stands in the place of the one before, which is kept by its id
                e.setdefault('others', []).append(dict(take=e['takes'], model=e['model'], words=e['words']))
                e.update(words=g['words'], model=m, parts=None, sha256=None, partsSha256=None, takes=e['takes'] + 1)
                e['not'] = g['no']
            known.add(m)
    for g in seg:
        m = task.get(g['task'], {}).get('model')
        for e in d['models']:
            if m and e['model'] == g['source'] and e.get('parts') != m:
                e['parts'], e['partsSha256'] = m, None
    save(fam, d)
    return d, plan


def fetch(url, out):
    host = re.match(r'https://([^/]+)/', url or '')
    if not host or not host.group(1).endswith(HOSTS):
        return 'refused: not a link of Tripo\'s'
    os.makedirs(os.path.dirname(out), exist_ok=True)
    r = subprocess.run(['curl', '-sS', '--fail', '-m', '300', '--retry', '3', '-o', out, '--config', '-'], input='url = "' + url + '"\n', text=True, capture_output=True)
    return 'download failed: ' + re.sub(r'https://\S+', '<link>', r.stderr.strip()) + ' (ask the tool again: the link is old)' if r.returncode else None


def export_of(model, seen):
    gen, seg, exp, task, view, file = seen
    got = [task.get(x['task'], {}).get('export') for x in exp if x['source'] == model]
    got = [x for x in got if x]
    return next((x for x in reversed(got) if x in file), None), bool(got), any(x['source'] == model for x in exp)


def sizes(said, by):
    """What each thing measures, true to the one size it is scaled by. Tripo's x is the depth and its z the breadth, for its front looks along +x."""
    for line in said.splitlines():
        q = re.match(r'(\S+) .*?x ([\d.]+) y ([\d.]+) z ([\d.]+)', line)
        if not q:
            continue
        m = by[q.group(1)]
        x, y, z = (float(v) for v in q.groups()[1:])
        box = [z, y, x] if abs(m['turn']) == 90 else [x, y, z]
        if m['size'] and m['fit']:
            k = ['width', 'height', 'depth'].index(m['fit'])
            s = m['size'][k] / box[k]
            true = [round(v * s, 3) for v in box]
            off = [t / w for t, w in zip(true, m['size'])]
            print(f"  {m['id']}: true to {m['fit']} it is {true}, asked {m['size']}" + ('' if all(.7 < o < 1.4 for o in off) else '   <-- LOOK: another proportion than asked: set size (and fit, turn) to what is right'))
        else:
            print(f"  {m['id']}: no size on record: proportions {[round(v / max(box), 3) for v in box]}: set size and fit")


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    cmd, fam, ids = sys.argv[1], sys.argv[2], sys.argv[3:]
    word = S + '/notes/NEWEST_WORD.txt'  # the lead's, for hands already at work
    if cmd in ('status', 'files') and os.path.exists(word):
        print(open(word).read().strip() + '\n')
    seen = read_all()
    gen, seg, exp, task, view, file = seen
    if cmd == 'status':
        print(f"generations so far, all families together: {sum(1 for g in gen.values() if task.get(g['task'], {}).get('model'))} of the 300 the author allows")
        fams = [fam] if fam != 'all' else sorted({os.path.basename(f)[:-3] for f in glob.glob(S + '/assets/lists/*.md')} - {'README'})
        for f in fams:
            d, plan = sync(f, seen)
            by = {**{m['id']: m for m in load('first')['models']}, **{m['id']: m for m in d['models']}}
            todo = {}
            for i in list(plan) + [m['id'] for m in d['models'] if m['id'] not in plan]:
                m, p = by.get(i), plan.get(i, {})
                r = f'{S}/raw/{i}/'
                asked = [k for k in gen if re.match(rf'^s7-{i}-(t\d+|tj)$', k)]
                if not m:
                    s = 'RUNNING' if asked else 'to make'
                elif m.get('row'):
                    s = 'done' if os.path.exists(r + 'whole_plain.glb') and (m['parts'] or not (p.get('B') or p.get('M') or m['breaks'] or m['moves'])) else 'split its row into parts'
                elif not m['sha256'] or not os.path.exists(r + 'whole_plain.glb'):
                    s = 'export the whole' if not export_of(m['model'], seen)[2] else 'fetch the whole'
                elif (p.get('B') or p.get('M') or m['breaks'] or m['moves']) and not m['parts']:
                    s = 'split into parts'
                elif m['parts'] and (not m['partsSha256'] or not os.path.exists(r + 'parts_plain.glb')):
                    s = 'export the parts' if not export_of(m['parts'], seen)[2] else 'fetch the parts'
                else:
                    s = 'done'
                todo.setdefault(s, []).append(i)
            print(f'{f}: ' + ', '.join(f'{len(v)} {k}' for k, v in todo.items()))
            if fam != 'all':
                for k, v in todo.items():
                    print(f'  {k}: ' + ' '.join(v))
        return
    d, plan = sync(fam, seen)
    first = load('first')
    by = {m['id']: m for m in d['models']}
    by.update({m['id']: m for m in first['models'] if m['id'] not in by})
    if cmd == 'words':
        for i, p in plan.items():
            if (i in ids) if ids else i not in by:
                x = p.get('need') or {}
                print(f"{i} [weight {x.get('weight', '-')}{', breaks' if p['B'] else ''}{', moves: ' + str(x.get('moves') or '') if p['M'] else ''}] {p['what']}; size {p['size']}; x{x.get('count', '-')}; {x.get('where', '')}\n    {p['rest']}\n    NOT {x.get('not', '-')}")
        return
    if cmd == 'row':
        name, ids = ids[0], ids[1:]
        made = sorted(((int(k.rsplit('-t', 1)[1]), g) for k, g in gen.items() if re.match(rf'^s7-{re.escape(name)}-t\d+$', k)), key=lambda x: x[0])
        made = [(n, g, task.get(g['task'], {}).get('model')) for n, g in made if task.get(g['task'], {}).get('model')]
        if not made:
            sys.exit(f'{name}: no finished generation with the key s7-{name}-t1')
        n, g, model = made[-1]
        parts = next((task.get(x['task'], {}).get('model') for x in reversed(seg) if x['source'] == model and task.get(x['task'], {}).get('model')), None)
        here = f'{S}/raw/{name}'
        for kind, m in (('whole', model), ('parts', parts)):
            if not m:
                if os.path.exists(f'{here}/{kind}_plain.glb'):
                    os.remove(f'{here}/{kind}_plain.glb')
                continue
            e, ready, asked = export_of(m, seen)
            stamp = f'{here}/{kind}.of'
            if os.path.exists(f'{here}/{kind}_plain.glb') and os.path.exists(stamp) and open(stamp).read() == m:
                continue
            if not e:
                print(name, kind, 'call tripo_get_model_export first' if ready else 'its export is not ready' if asked else 'not exported yet', '(model ' + m + ')')
                if kind == 'whole':
                    return
                parts = None
                continue
            bad = fetch(file[e], f'{here}/{kind}.glb')
            if bad:
                sys.exit(f'{name} {kind} {bad}')
            r = subprocess.run(['node', 'tools/creatures/glb_plain.mjs', f'{here}/{kind}.glb', f'{here}/{kind}_plain.glb'], cwd=WT, capture_output=True, text=True)
            if r.returncode:
                sys.exit(f'{name} {kind} could not be unpacked: {r.stderr[-300:]}')
            open(stamp, 'w').write(m)
        r = subprocess.run([PY, '-I', S + '/bin/split_row.py', here, S + '/raw', *ids], capture_output=True, text=True)
        print(r.stdout.strip() or r.stderr[-600:])
        if r.returncode:
            return
        rows = d.setdefault('rows', [])
        rows[:] = [x for x in rows if x['name'] != name] + [dict(name=name, things=ids, words=g['words'], model=model, parts=parts, takes=len(made))]
        rows[-1]['not'] = g['no']
        for i in ids:
            p = plan.get(i, {})
            m = by.get(i)
            if m is None:
                s = p.get('size')
                m = by[i] = dict(id=i, what=p.get('what', ''), size=s, fit=['width', 'height', 'depth'][s.index(max(s))] if s else None, turn=-90, page=1024, uses=p.get('uses', []), breaks=p.get('B', False), moves=None, notes='')
                d['models'].append(m)
            elif m.get('model') and not m.get('row'):
                m.setdefault('others', []).append(dict(take=m.get('takes', 1), model=m['model'], words=m.get('words')))
            has = os.path.exists(f'{S}/raw/{i}/parts_plain.glb') and bool(parts)
            m.update(row=name, model=model, parts=parts if has else None, takes=len(made), made=m.get('made') or __import__('time').strftime('%Y-%m-%d', __import__('time').gmtime()), words=f'(one of a row: {name})',
                     sha256=hashlib.sha256(open(f'{S}/raw/{i}/whole_plain.glb', 'rb').read()).hexdigest(), partsSha256=hashlib.sha256(open(f'{S}/raw/{i}/parts_plain.glb', 'rb').read()).hexdigest() if has else None)
        save(fam, d)
        for flag, kind in (([], 'whole'), (['--parts'], 'parts')):
            if kind == 'parts' and not parts:
                continue
            n = len(glob.glob(f'{S}/assets/sheets/{fam}_s*.png')) + 1
            r = subprocess.run([PY, '-I', S + '/assets/store_look.py', f'{S}/assets/sheets/{fam}_s{n}.png', *flag, *(f'{i}={S}/raw/{i}/{kind}_plain.glb' for i in ids)], capture_output=True, text=True)
            print('sheet', f'{S}/assets/sheets/{fam}_s{n}.png', r.stderr[-300:])
            if kind == 'whole':
                sizes(r.stdout, by)
        return
    if cmd == 'what':
        for i in ids:
            print(json.dumps(by.get(i), indent=1, ensure_ascii=False))
        return
    if cmd == 'set':
        m = by[ids[0]]
        for kv in ids[1:]:
            k, v = kv.split('=', 1)
            try:
                v = json.loads(v)
            except Exception:
                pass
            if k == 'model' and v != m['model']:  # an earlier take after all: it changes places with the one that stands
                o = next(x for x in m['others'] if x['model'] == v)
                m['others'][m['others'].index(o)] = dict(take=m['takes'], model=m['model'], words=m['words'])
                m.update(words=o['words'], parts=None, sha256=None, partsSha256=None)
            m[k] = v
        save(fam, d)
        save('first', first)
        print(ids[0], 'set', ', '.join(x.split('=')[0] for x in ids[1:]))
        return
    if cmd == 'views':
        sheet = []
        for i in ids:
            m = by.get(i)
            if not m:
                print(i, 'has no model yet')
                continue
            bad = fetch(view.get(m['model']), f'{S}/raw/{i}/view.webp') if view.get(m['model']) else 'call tripo_get_model_asset for ' + m['model'] + ' first'
            print(i, bad or 'ok')
            if not bad:
                sheet.append(f'{i}={S}/raw/{i}/view.webp')
        n = len(glob.glob(f'{S}/assets/sheets/{fam}_v*.png'))
        if sheet:
            print(subprocess.run([PY, '-I', S + '/bin/sheet.py', f'{S}/assets/sheets/{fam}_v{n + 1}.png', *sheet], capture_output=True, text=True).stdout.strip())
        return
    if cmd == 'files':
        look = []
        for i in ids:
            m = by.get(i)
            for kind, model, key in (('whole', m['model'], 'sha256'), ('parts', m['parts'], 'partsSha256')):
                raw, plain = f'{S}/raw/{i}/{kind}.glb', f'{S}/raw/{i}/{kind}_plain.glb'
                if not model or (m[key] and os.path.exists(plain)):
                    continue
                e, ready, asked = export_of(model, seen)
                if not e:
                    if kind == 'whole' or asked:
                        print(i, kind, 'call tripo_get_model_export first' if ready else 'its export is not ready' if asked else 'not exported yet')
                    continue
                bad = fetch(file[e], raw)
                if bad:
                    print(i, kind, bad)
                    continue
                r = subprocess.run(['node', 'tools/creatures/glb_plain.mjs', raw, plain], cwd=WT, capture_output=True, text=True)
                if r.returncode or not os.path.exists(plain) or os.path.getsize(plain) < 2000:
                    print(i, kind, 'could not be unpacked:', r.stderr[-300:])
                    continue
                m[key] = hashlib.sha256(open(raw, 'rb').read()).hexdigest()
                look.append((i, kind, plain))
        save(fam, d)
        save('first', first)
        n = len(glob.glob(f'{S}/assets/sheets/{fam}_s*.png'))
        for kind, flag in (('whole', []), ('parts', ['--parts'])):
            l = [f'{i}={p}' for i, k, p in look if k == kind]
            if not l:
                continue
            n += 1
            r = subprocess.run([PY, '-I', S + '/assets/store_look.py', f'{S}/assets/sheets/{fam}_s{n}.png', *flag, *l], capture_output=True, text=True)
            print(r.stdout.strip() or r.stderr[-400:])
            print('sheet', f'{S}/assets/sheets/{fam}_s{n}.png')
            if kind == 'whole':
                sizes(r.stdout, by)
        return
    sys.exit(__doc__)


main()
