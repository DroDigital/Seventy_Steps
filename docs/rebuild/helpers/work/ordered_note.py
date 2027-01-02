import glob, json, os, re
ROOT = '/root/.claude/projects/-home-user-Seventy-Steps/5b15dc53-1b92-520d-99e8-3aaddad726a3'
S = '$S'
SRC = S + '/wt/assets/tools/props/sources/'
text = ''.join(open(f, encoding='utf8').read() for f in glob.glob(SRC + '*.json'))
who = {'agent-a91890c96f45cdaf9': 'places_castles', 'agent-abae21861b1e59493': 'curios', 'agent-a3903fada49fc2a52': 'places_deep', 'agent-a5e6bf74f499320d0': 'places_tales'}
rows, ids, failed = [], set(), 0
for f in glob.glob(ROOT + '/**/agent-*.jsonl', recursive=True) + [ROOT + '.jsonl']:
    uses = {}
    with open(f, encoding='utf8', errors='replace') as h:
        for line in h:
            if 'text_to_model' not in line and 'task_id' not in line:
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
                    m = re.findall(r'"(?:task_id|id)"\s*:\s*"([^"]+)"', s)
                    if m and not b.get('is_error'):
                        if m[0] in ids:
                            continue
                        ids.add(m[0])
                        name = re.sub(r'^s7-|-t\d+$', '', k)
                        if m[0] not in text and '"' + name + '"' not in text and not k.startswith('s7-prop-'):
                            rows.append((who.get(os.path.basename(f)[:-6], os.path.basename(f)[:-6]), t, k, m[0]))
by = {}
for w, t, k, i in sorted(rows):
    by.setdefault(w, []).append(f'- `{k}`: task {i} (ordered {t} UTC)')
out = f'''# Models: where they stood at the pause (2027-01-02, 00:27 UTC)

Generations ordered in all, trials and retries counted: **{len(ids)} of the 300 the author allows** (counted from the orders themselves; `models.py status` counts only what has been recorded).

The four makers (run wf_fe440e71-bd1: places:castles a91890c96f45cdaf9, rows:curios abae21861b1e59493, places:deep a3903fada49fc2a52, places:tales a5e6bf74f499320d0) were stopped between two steps. Their records
(`tools/props/sources/*.json`) are committed. **Ordered and paid for, but not yet recorded, looked at or cut apart** (do not order them again: fetch them with tripo_get_model_task_by_idempotency_key, tool tripo_text_to_model):

''' + ''.join(f'## {w}\n' + '\n'.join(l) + '\n\n' for w, l in by.items()) + '''Then: the rest of each family as `models.py status <family>` lists it; the lanes still to begin are furniture, loot, built and places_land (docs/rebuild/runs/models-d.js).
'''
os.makedirs(S + '/wt/assets/docs/rebuild/progress', exist_ok=True)
open(S + '/wt/assets/docs/rebuild/progress/assets.md', 'w', encoding='utf8').write(out)
print(out)
