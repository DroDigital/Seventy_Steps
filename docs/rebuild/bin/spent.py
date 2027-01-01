#!/usr/bin/env python3
"""spent.py [hours]: what the hands of this job have used in the last hours, each message counted once (numbers only: no text is read out)."""
import glob, json, os, sys, time, datetime, collections
H = float(sys.argv[1]) if len(sys.argv) > 1 else 5
base = '/root/.claude/projects/-home-user-Seventy-Steps/5b15dc53-1b92-520d-99e8-3aaddad726a3'
since = time.time() - H * 3600
files = [f for f in glob.glob(base + '/subagents/**/*.jsonl', recursive=True) + [base + '.jsonl'] if os.path.getmtime(f) > since]
per = collections.defaultdict(lambda: [0, 0, 0, 0, 0]); hour = collections.Counter()
for f in files:
    seen = {}
    for l in open(f, errors='replace'):
        try:
            d = json.loads(l)
        except ValueError:
            continue
        m = d.get('message')
        if d.get('type') != 'assistant' or not isinstance(m, dict) or not m.get('usage'):
            continue
        t = datetime.datetime.fromisoformat(d['timestamp'].replace('Z', '+00:00')).timestamp()
        if t >= since:
            seen[m.get('id')] = (t, m['usage'])
    name = 'the lead' if f == base + '.jsonl' else None
    if name is None:
        try:
            name = json.load(open(f[:-6] + '.meta.json')).get('description') or '?'
        except OSError:
            name = '?'
        name = os.path.basename(os.path.dirname(f))[-3:] + ' ' + name
    for t, u in seen.values():
        p = per[name]
        p[0] += 1; p[1] += u.get('output_tokens', 0); p[2] += u.get('cache_creation_input_tokens', 0); p[3] += u.get('cache_read_input_tokens', 0); p[4] += u.get('input_tokens', 0)
        hour[time.strftime('%H:%M', time.gmtime(t // 1800 * 1800))] += u.get('output_tokens', 0) * 5 + u.get('cache_creation_input_tokens', 0) * 2 + u.get('cache_read_input_tokens', 0) * .1 + u.get('input_tokens', 0)
print(f'{"":44} turns  written k  new k  again M   weight M (written x5, new x2, again x.1)')
tot = [0] * 5
for n, p in sorted(per.items(), key=lambda x: -(x[1][1] * 5 + x[1][2] * 2 + x[1][3] * .1)):
    w = (p[1] * 5 + p[2] * 2 + p[3] * .1 + p[4]) / 1e6
    print(f'{n[:44]:44} {p[0]:5} {p[1] / 1e3:9.0f} {p[2] / 1e3:8.0f} {p[3] / 1e6:7.1f} {w:9.2f}')
    tot = [a + b for a, b in zip(tot, p)]
print(f'{"all":44} {tot[0]:5} {tot[1] / 1e3:9.0f} {tot[2] / 1e3:8.0f} {tot[3] / 1e6:7.1f} {(tot[1] * 5 + tot[2] * 2 + tot[3] * .1 + tot[4]) / 1e6:9.2f}')
print('weight by half hour:', ', '.join(f'{k} {v / 1e6:.1f}' for k, v in sorted(hour.items())))
