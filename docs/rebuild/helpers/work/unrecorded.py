"""Which generations ordered by this session's agents (keys s7-...-tN) have no entry in the records?"""
import glob, json, os, re
ROOT = '/root/.claude/projects/-home-user-Seventy-Steps/5b15dc53-1b92-520d-99e8-3aaddad726a3'
SRC = '$S/wt/assets/tools/props/sources/'
text = ''.join(open(f, encoding='utf8').read() for f in glob.glob(SRC + '*.json'))
gens = {}
for f in glob.glob(ROOT + '/**/agent-*.jsonl', recursive=True) + [ROOT + '.jsonl']:
    uses = {}
    with open(f, encoding='utf8', errors='replace') as h:
        for line in h:
            if 'text_to_model' not in line and 'task_id' not in line and 'model_id' not in line:
                continue
            try:
                o = json.loads(line)
            except Exception:
                continue
            c = (o.get('message') or {}).get('content')
            for b in c if isinstance(c, list) else []:
                if not isinstance(b, dict):
                    continue
                if b.get('type') == 'tool_use' and b['name'].endswith('tripo_text_to_model'):
                    uses[b['id']] = (b['input'].get('idempotency_key', '?'), o.get('timestamp', '')[:16])
                if b.get('type') == 'tool_result' and b.get('tool_use_id') in uses:
                    k, t = uses[b['tool_use_id']]
                    s = b['content'] if isinstance(b['content'], str) else ''.join(x.get('text', '') for x in b['content'] if isinstance(x, dict))
                    ids = re.findall(r'"(?:task_id|id)"\s*:\s*"([^"]+)"', s)
                    if ids and not b.get('is_error'):
                        gens.setdefault(k, (t, ids[0]))
print('generations ordered in this session:', len(gens))
miss = {k: v for k, v in gens.items() if v[1] not in text and not re.search(r'"' + re.escape(re.sub(r'^s7-|-t\d+$', '', k)) + r'"', text)}
print('without an entry:', len(miss))
for k, (t, i) in sorted(miss.items(), key=lambda x: x[1]):
    print(' ', t, k, i)
