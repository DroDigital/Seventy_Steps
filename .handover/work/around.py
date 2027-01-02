import json, sys, glob
S = sys.argv[1]
def show(o):
    return {k: (v if not isinstance(v, str) else v[:300]) for k, v in o.items() if isinstance(v, (str, int, float, bool, list)) and not (isinstance(v, str) and 'http' in v)}
for f in ('assets', 'tasks', 'exports', 'fetched'):
    d = json.load(open(f'{S}/{f}.json'))
    print('==', f, type(d).__name__, len(d))
    items = d.items() if isinstance(d, dict) else enumerate(d)
    n = 0
    for k, o in items:
        text = json.dumps(o)
        if '01a2801' in text or '01a2802' in text or '2026-12-16T18:' in text:
            n += 1
            print(k, json.dumps(show(o))[:700] if isinstance(o, dict) else str(o)[:200])
    print(n, 'near')
