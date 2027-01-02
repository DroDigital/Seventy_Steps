import sys, io, json
sys.path[:0]=['/home/user/Seventy_Steps/tools/people','/home/user/Seventy_Steps/tools/creatures']
import numpy as np
from PIL import Image
import mend
from source import BUILD, Source
name=sys.argv[1]; out=sys.argv[2]; yaws=[float(a) for a in sys.argv[3].split(',')]; low,high=[float(a) for a in sys.argv[4].split(',')]
cast=json.loads(open('/home/user/Seventy_Steps/tools/people/sources.json').read())['cast']
cast={c['id']:c for c in cast} if isinstance(cast,list) else cast
b=Source(BUILD/f"{cast[name]['selected']}.glb")
now=np.asarray(Image.open(io.BytesIO(mend.mended(name,b.P,b.T,b.UV,b.tex,b.picture))).convert('RGB'))
rows=[]
for t in (b.tex,now):
    rows.append(np.concatenate([mend.drawn(b.P,b.T,b.UV,t,y,900,low,high)for y in yaws],1))
im=np.concatenate(rows,0)
Image.fromarray(im).save(out); print(im.shape)
