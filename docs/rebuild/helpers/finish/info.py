import json,struct,sys
for p in sys.argv[1:]:
    f=open(p,'rb');f.seek(12);l,_=struct.unpack('<II',f.read(8));g=json.loads(f.read(l))
    print(p, 'nodes',len(g['nodes']),'meshes',len(g['meshes']),'mats',len(g.get('materials',[])),'images',[(i.get('mimeType'),i.get('name')) for i in g['images']][:6])
    print(json.dumps(g.get('materials',[])[0])[:600])
    for n in g['nodes'][:4]: print(n)
    for m in g['meshes'][:3]:
        for pr in m['primitives']:
            print(pr['attributes'], g['accessors'][pr['indices']]['count']//3, g['accessors'][pr['attributes']['POSITION']]['count'], g['accessors'][pr['attributes']['POSITION']].get('min'),g['accessors'][pr['attributes']['POSITION']].get('max'))
