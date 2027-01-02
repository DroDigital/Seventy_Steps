"""Rebuild the makers' records from their transcripts: words, task ids, model ids, parts, exports. Prints no links. recover.py <transcripts dir> <lists dir> <out.json>"""
import collections, glob, json, os, re, sys
D, lists, out = sys.argv[1:4]
FAM = {}
gen, seg, exp, task, asset = {}, {}, {}, {}, {}
said = collections.defaultdict(list)


def objs(v):
    if isinstance(v, dict):
        yield v
        for x in v.values(): yield from objs(x)
    elif isinstance(v, list):
        for x in v: yield from objs(x)


for f in sorted(glob.glob(D + '/agent-*.jsonl')):
    who = os.path.basename(f)[6:-6]
    head = open(f, encoding='utf8').read(12000)
    m = re.search(r'common library with Tripo: \*\*([a-z]+)', head)
    FAM[who] = m.group(1) if m else '?'
    uses = {}
    for line in open(f, encoding='utf8'):
        try: o = json.loads(line)
        except Exception: continue
        c = (o.get('message') or {}).get('content')
        if not isinstance(c, list): continue
        for b in c:
            if not isinstance(b, dict): continue
            if b.get('type') == 'text' and o.get('type') == 'assistant': said[who].append(b['text'])
            if b.get('type') == 'tool_use': uses[b['id']] = (b['name'].split('__')[-1], b['input'])
            if b.get('type') != 'tool_result' or b.get('is_error'): continue
            n, i = uses.get(b['tool_use_id'], ('?', {}))
            if not n.startswith('tripo_'): continue
            t = b['content'] if isinstance(b['content'], str) else ''.join(x.get('text', '') for x in b['content'] if isinstance(x, dict))
            try: r = json.loads(t)
            except Exception: continue
            for x in objs(r):
                if 'task_id' in x and 'status' in x:
                    k = task.setdefault(x['task_id'], {})
                    k.update({a: x[a] for a in ('status', 'task_type', 'create_time') if a in x})
                    if x.get('model_ids'): k['model'] = x['model_ids'][0]
                    if x.get('export_id'): k['export'] = x['export_id']
                if 'model_id' in x and 'source_task_id' in x:
                    asset[x['model_id']] = x['source_task_id']
                    task.setdefault(x['source_task_id'], {})['model'] = x['model_id']
                    task[x['source_task_id']].setdefault('status', 'success')
            tid = (r.get('task') or {}).get('task_id') if isinstance(r, dict) else None
            if not tid: continue
            if n == 'tripo_text_to_model': gen[i['idempotency_key']] = dict(who=who, task=tid, words=i.get('prompt_text'), no=i.get('negative_prompt'), params={k: v for k, v in i.items() if k not in ('prompt_text', 'negative_prompt', 'idempotency_key')})
            if n == 'tripo_segment_model': seg[i['idempotency_key']] = dict(who=who, task=tid, source=i['source_model_id'], params={k: v for k, v in i.items() if k not in ('idempotency_key', 'source_model_id')})
            if n == 'tripo_export_model': exp[i['idempotency_key']] = dict(who=who, task=tid, source=i['source_model_id'], name=i.get('name'))
json.dump(dict(families=FAM, gen=gen, seg=seg, exp=exp, task=task), open(out, 'w'), indent=1)
by = collections.Counter(FAM[g['who']] for g in gen.values())
print('generations', len(gen), dict(by))
print('with a model id', sum(1 for g in gen.values() if task.get(g['task'], {}).get('model')), 'parts', len(seg), 'with id', sum(1 for g in seg.values() if task.get(g['task'], {}).get('model')), 'exports', len(exp))
print('without a model id yet:', [k for k, g in gen.items() if not task.get(g['task'], {}).get('model')][:80])
