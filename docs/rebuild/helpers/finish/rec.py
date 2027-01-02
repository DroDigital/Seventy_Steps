"""rec.py <id>[,<id>...] key=<json or word> ... : sets fields of models' records (a key with nothing after the = is taken out)."""
import glob, json, sys
ids = sys.argv[1].split(',')
pairs = [a.split('=', 1) for a in sys.argv[2:]]
done = set()
for f in sorted(glob.glob('$S/wt/finish/tools/props/sources/*.json')):
    d = json.load(open(f))
    hit = False
    for m in d['models']:
        if m['id'] not in ids:
            continue
        done.add(m['id'])
        for k, v in pairs:
            hit = True
            if v == '':
                m.pop(k, None)
                continue
            try:
                v = json.loads(v)
            except ValueError:
                pass
            m[k] = v
    if hit:
        open(f, 'w', encoding='utf8').write(json.dumps(d, indent=2, ensure_ascii=False) + '\n')
print('set', sorted(done), 'unknown', sorted(set(ids) - done))
