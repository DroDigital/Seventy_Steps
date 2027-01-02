"""rec.py: builds tools/props/sources/furniture.json from meta.json (what the maker says of each) and the maker's own record of tool calls (words, ids).
   rec.py state  : a line for each id: takes, task, model, export, parts."""
import glob, hashlib, json, os, re, sys
S = '$S'
ROOT = '/root/.claude/projects/-home-user-Seventy-Steps/5b15dc53-1b92-520d-99e8-3aaddad726a3/subagents/workflows'
MARK = 's7-table_refectory_a-t1'


def mine():
    for p in glob.glob(ROOT + '/*/*.jsonl'):
        t = open(p, encoding='utf8', errors='replace').read()
        if 's7-bookcase_oak_low_a-t1' in t and 's7-table_round_a-t1' in t:
            return p
    sys.exit('no record found')


def calls():
    uses, res = {}, {}
    for line in open(mine(), encoding='utf8', errors='replace'):
        try:
            c = (json.loads(line).get('message') or {}).get('content')
        except Exception:
            continue
        for b in c if isinstance(c, list) else []:
            if b.get('type') == 'tool_use' and 'Tripo3d' in b.get('name', ''):
                uses[b['id']] = (b['name'].split('__')[-1], b['input'])
            if b.get('type') == 'tool_result' and b.get('tool_use_id') in uses:
                t = b.get('content')
                if isinstance(t, list):
                    t = ' '.join(x.get('text', '') for x in t if isinstance(x, dict))
                res[b['tool_use_id']] = t or ''
    return [(n, i, res.get(k, '')) for k, (n, i) in uses.items()]


def gather():
    tasks, sub, models, exports, parts = {}, {}, {}, {}, {}
    for n, i, r in calls():
        try:
            o = json.loads(r)
        except Exception:
            continue
        if n == 'tripo_get_model_task':
            t = o.get('task') or o
            tasks[t.get('task_id') or i.get('task_id')] = t
        elif n in ('tripo_text_to_model', 'tripo_segment_model', 'tripo_export_model'):
            t = o.get('task') or o
            if t.get('task_id'):
                sub[i['idempotency_key']] = (n, i, t['task_id'])
        elif n == 'tripo_get_model_asset':
            m = o.get('model') or o
            models[m.get('model_id') or i.get('model_id')] = m
    return tasks, sub, models


def main():
    tasks, sub, models = gather()
    for k, (n, i, tid) in sub.items():
        t = tasks.get(tid, {})
        print(k.ljust(34), tid, t.get('status', '?').ljust(8), (t.get('model_ids') or [''])[0], t.get('export_id') or '')


if __name__ == '__main__' and sys.argv[1:] == ['state']:
    main()
