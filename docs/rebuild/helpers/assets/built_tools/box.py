"""box.py whole_plain.glb ...: the model's true proportions (x, y, z), scaled to 1 high; its faces. Run with python -I."""
import json, struct, sys
for p in sys.argv[1:]:
    d = open(p, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; g = json.loads(d[20:20+n])
    lo, hi, f = [9e9]*3, [-9e9]*3, 0
    for m in g['meshes']:
        for q in m['primitives']:
            a = g['accessors'][q['attributes']['POSITION']]
            lo = [min(x, y) for x, y in zip(lo, a['min'])]; hi = [max(x, y) for x, y in zip(hi, a['max'])]
            f += g['accessors'][q['indices']]['count'] // 3 if 'indices' in q else 0
    s = [b - a for a, b in zip(lo, hi)]
    nodes = [(x.get('name'), x.get('scale'), x.get('rotation')) for x in g['nodes']][:3]
    print(p.split('/')[-2], 'meshes', len(g['meshes']), 'xyz', [round(v, 3) for v in s], 'per height', [round(v/s[1], 3) for v in s], 'tris', f, 'y0', round(lo[1], 3), nodes if any(x[1] or x[2] for x in nodes) else '')
