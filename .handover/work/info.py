import sys,io,json
sys.path.insert(0,'/tmp/claude-0/s/094454384426/scratchpad/work')
import numpy as np, glbread
from PIL import Image
for p in sys.argv[1:]:
    js,b=glbread.load(p)
    print(p, js.get('asset'), 'nodes',len(js['nodes']),'meshes',len(js['meshes']),'mats',len(js.get('materials',[])))
    for m in js['meshes']:
        for pr in m['primitives']:
            P=glbread.acc(js,b,pr['attributes']['POSITION']); I=glbread.acc(js,b,pr['indices'])
            print('  prim',{k:js['accessors'][v]['count'] for k,v in pr['attributes'].items()},'tris',len(I)//3,'mat',pr.get('material'), P.min(0),P.max(0))
    for n in js['nodes'][:4]: print('  node',{k:(v if k!='children' else len(v)) for k,v in n.items()})
    print('  mats',json.dumps(js.get('materials'))[:600])
    for mt,name,data in glbread.images(js,b):
        im=Image.open(io.BytesIO(data)); print('  image',mt,name,im.size,im.mode,len(data))
