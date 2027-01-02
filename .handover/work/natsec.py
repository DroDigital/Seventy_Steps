import sys, json
sys.path[:0]=['/home/user/Seventy_Steps/tools/people','/home/user/Seventy_Steps/tools/creatures']
import numpy as np
from PIL import Image
import mend
from source import BUILD, Source
cast=json.loads(open('/home/user/Seventy_Steps/tools/people/sources.json').read())['cast']
cast={c['id']:c for c in cast} if isinstance(cast,list) else cast
b=Source(BUILD/f"{cast['nathaniel']['selected']}.glb")
p=mend.Page(b.P,b.T,b.UV,b.tex)
out=[]
for y in (0.28,0.34,0.40,0.46,0.52,0.56,0.60):
    on=p.on&(np.abs(p.at[...,1]-y)<0.0015)
    a=p.at[on]; c=p.rgb[on].astype(np.uint8)
    im=np.full((420,620,3),255,np.uint8)
    u=np.round((a[:,0]+0.155)*2000).astype(int); v=np.round((a[:,2]+0.105)*2000).astype(int)
    ok=(u>=0)&(u<620)&(v>=0)&(v<420)
    for du in (0,1):
        for dv in (0,1):
            im[np.clip(v[ok]+dv,0,419),np.clip(u[ok]+du,0,619)]=np.clip(c[ok].astype(int)*2,0,255)
    im[0]=0; im[:,0]=0
    out.append(im)
im=np.concatenate([np.concatenate(out[:4],1),np.concatenate(out[4:]+[np.full_like(out[0],200)],1)],0)
Image.fromarray(im).save(sys.argv[1]); print(im.shape)
