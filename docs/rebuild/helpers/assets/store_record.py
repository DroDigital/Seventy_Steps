"""Writes tools/props/sources/store.json from store_meta.py (what I judged), the raw files (their hashes, their true proportions) and the words of the takes kept."""
import hashlib, json, os, subprocess, sys
S = '$S'
sys.path.insert(0, S + '/assets')
from store_words import words
from store_meta import MODELS
W = words()


def sha(p):
    return hashlib.sha256(open(p, 'rb').read()).hexdigest() if os.path.exists(p) and os.path.getsize(p) else None


out = []
for m in MODELS:
    if not m.get('model'):
        print('no model yet:', m['id'])
        continue
    key = 's7-%s-t%d' % (m['id'], m.get('kept', m['takes']))
    p, n = W[key]
    raw = S + '/raw/' + m['id'] + '/'
    e = {'id': m['id'], 'what': m['what'], 'size': m['size'], 'fit': m['fit'], 'turn': m.get('turn', -90), 'page': m.get('page', 1024), 'uses': m['uses']}
    if m.get('realms'):
        e['realms'] = m['realms']
    e.update({'breaks': m.get('breaks', False), 'moves': m.get('moves'), 'words': p, 'not': n, 'model': m['model'], 'parts': m.get('parts'), 'takes': m['takes'], 'made': '2026-12-31',
              'sha256': sha(raw + 'whole.glb'), 'partsSha256': sha(raw + 'parts.glb') if m.get('parts') else None, 'notes': m.get('notes', '')})
    if not e['sha256'] or (e['parts'] and not e['partsSha256']):
        print('files missing:', m['id'])
    out.append(e)
p = S + '/wt/assets/tools/props/sources/store.json'
open(p, 'w').write(json.dumps({'family': 'store', 'models': out}, indent=2, ensure_ascii=False) + '\n')
print(p, len(out))
