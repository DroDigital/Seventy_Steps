"""said.py: from this session's own record, what was asked of tripo_text_to_model (words, not) and the ids answered, by idempotency key. Prints id, take, task, models, status.
Used by record.py; never prints a link."""
import glob, json, os, re, sys
ROOT = '/root/.claude/projects/-home-user-Seventy-Steps'

def read(ids):
    asks, res = {}, {}
    for path in glob.glob(ROOT + '/**/*.jsonl', recursive=True):
        with open(path, encoding='utf8', errors='replace') as f:
            txt = f.read()
        if 'tripo_' not in txt:
            continue
        for l in txt.splitlines():
            if 'tool_use' not in l and 'tool_result' not in l:
                continue
            try:
                c = (json.loads(l).get('message') or {}).get('content')
            except Exception:
                continue
            for b in c if isinstance(c, list) else []:
                if b.get('type') == 'tool_use' and 'tripo_' in b.get('name', ''):
                    k = (b.get('input') or {}).get('idempotency_key')
                    if k and any(k.startswith('s7-' + i + '-') for i in ids):
                        asks[k] = (b['name'].split('__')[-1], b['input'], b['id'])
                elif b.get('type') == 'tool_result':
                    t = b.get('content')
                    if isinstance(t, list):
                        t = ' '.join(x.get('text', '') for x in t if isinstance(x, dict))
                    if isinstance(t, str) and 'task' in t:
                        res[b.get('tool_use_id')] = t
    return asks, res
