# Where a .cpuprofile's time went. usage: python3 prof.py <file> [--from ms --to ms] [--top n] [--tree depth]
import json, sys, collections
a = sys.argv[1:]
def flag(n, d):
    return type(d)(a[a.index(n) + 1]) if n in a else d
p = json.load(open(a[0]))
nodes = {n['id']: n for n in p['nodes']}
parent = {}
for n in p['nodes']:
    for c in n.get('children', []):
        parent[c] = n['id']
t = p['startTime']
lo, hi = flag('--from', 0.0), flag('--to', 1e12)
self_t = collections.Counter()
for s, d in zip(p['samples'], p['timeDeltas']):
    t += d
    ms = (t - p['startTime']) / 1000
    if lo <= ms <= hi:
        self_t[s] += d / 1000
def name(n):
    f = n['callFrame']
    u = f['url'].split('?')[0].split('/')
    return f"{f['functionName'] or '(anon)'} {'/'.join(u[-2:])}:{f['lineNumber'] + 1}"
total = collections.Counter(); own = collections.Counter(); byfile = collections.Counter()
for i, ms in self_t.items():
    own[name(nodes[i])] += ms
    byfile['/'.join(nodes[i]['callFrame']['url'].split('?')[0].split('/')[-2:]) or nodes[i]['callFrame']['functionName']] += ms
    seen = set(); j = i
    while j is not None:
        k = name(nodes[j])
        if k not in seen:
            seen.add(k); total[k] += ms
        j = parent.get(j)
print('all', round(sum(self_t.values())), 'ms')
top = flag('--top', 40)
print('--- by file (own time)')
for k, v in byfile.most_common(top): print(f'{v:8.0f}  {k}')
print('--- with what it calls')
for k, v in total.most_common(top * 2): print(f'{v:8.0f}  {k}')
