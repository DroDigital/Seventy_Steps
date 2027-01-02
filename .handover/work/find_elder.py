import json, sys, re, glob
def walk(o, path=''):
    if isinstance(o, dict):
        yield path, o
        for k, v in o.items():
            yield from walk(v, path + '/' + str(k))
    elif isinstance(o, list):
        for i, v in enumerate(o):
            yield from walk(v, path + '/' + str(i))
seen = set()
for f in sorted(glob.glob(sys.argv[1] + '/*.json')):
    try:
        d = json.load(open(f))
    except Exception as e:
        print(f.split('/')[-1], 'unreadable', type(e).__name__); continue
    for path, o in walk(d):
        text = ' '.join(str(v) for k, v in o.items() if isinstance(v, str) and 'http' not in v)
        if re.search(r'elder|starfish|barrel|pentarad|crinoid|five-pointed|old one', text, re.I):
            show = {k: (v if not isinstance(v, str) else v[:260]) for k, v in o.items() if isinstance(v, (str, int, float, bool)) and not (isinstance(v, str) and 'http' in v)}
            key = json.dumps(show, sort_keys=True)
            if key in seen:
                continue
            seen.add(key)
            print(f.split('/')[-1], path, key[:900])
