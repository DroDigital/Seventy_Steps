"""python3 -I check_base.py: for every downloaded GLB, which of its pictures its material wears as colour, and whether the largest is another."""
import json, os, struct, sys, glob, hashlib
from concurrent.futures import ProcessPoolExecutor
S = '/tmp/claude-0/s/094454384426/scratchpad'
def head(path):
    with open(path, 'rb') as f:
        magic, ver, n = struct.unpack('<4sII', f.read(12))
        ln, kind = struct.unpack('<I4s', f.read(8))
        js = json.loads(f.read(ln)); bn, bk = struct.unpack('<I4s', f.read(8)); at = f.tell()
        ims = []
        for im in js.get('images', []):
            v = js['bufferViews'][im['bufferView']]
            f.seek(at + v.get('byteOffset', 0)); b = f.read(v['byteLength'])
            ims.append((im.get('mimeType'), im.get('name'), len(b), hashlib.sha256(b).hexdigest()))
    base = set()
    for m in js.get('materials', []):
        t = m.get('pbrMetallicRoughness', {}).get('baseColorTexture')
        if t is not None:
            tx = js['textures'][t['index']]
            base.add(tx.get('source', next((e['source'] for e in tx.get('extensions', {}).values() if 'source' in e), None)))
    return ims, sorted(b for b in base if b is not None), len(js.get('materials', []))
def one(p):
    try:
        ims, base, mats = head(p)
    except Exception as e:
        return p, 'bad ' + repr(e)[:80], None
    return p, None, (ims, base, mats)
if __name__ == '__main__':
    have = {}
    for f in glob.glob('/home/user/Seventy_Steps/tools/creatures/build/*/original.*'):
        have.setdefault(hashlib.sha256(open(f, 'rb').read()).hexdigest(), []).append(f.split('/')[-2])
    n = 0; odd = 0
    with ProcessPoolExecutor(4) as pool:
        for p, bad, r in pool.map(one, sorted(glob.glob(S + '/tripo/glb/*/model.glb')), chunksize=8):
            n += 1
            if bad: print(p.split('/')[-2], bad); continue
            ims, base, mats = r
            if not ims: print(p.split('/')[-2], 'no pictures', mats, 'materials'); continue
            large = max(range(len(ims)), key=lambda i: ims[i][2])
            used = [have[i[3]] for k, i in enumerate(ims) if i[3] in have and k not in base]
            if base != [large] or used:
                odd += 1
                print(p.split('/')[-2], 'materials', mats, 'base', base, 'largest', large, [(i[0], i[1], i[2]) for i in ims], 'unpacked with a picture that is not its colour:' if used else 'fine', used)
    print(n, 'files,', odd, 'to look at')
