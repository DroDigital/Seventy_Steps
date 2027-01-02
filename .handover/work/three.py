"""three.py <out.png> <light> <spec> [x0,x1,y0,y1]: one view from ahead: the old body, the new, and the new with its high lights opened (gleam/new), enlarged; prints their light."""
import sys, os, numpy as np
from PIL import Image
S='/tmp/claude-0/s/094454384426/scratchpad/'; out,light,spec=sys.argv[1:4]; n=spec.replace(':','-')
b=tuple(int(v) for v in sys.argv[4].split(',')) if len(sys.argv)>4 else (200,440,0,360)
ims=[]
for d in ('gal2/old','gal2/new','gleam/new'):
    f=f'{S}{d}/{n}_{light}_front.png'
    i=Image.open(f).convert('RGB').crop((b[0],b[2],b[1],b[3])) if os.path.exists(f) else Image.new('RGB',(b[1]-b[0],b[3]-b[2]))
    a=np.asarray(i).astype(float)@[.2126,.7152,.0722]; print(d,np.percentile(a,[50,75,90,95,99]).round())
    ims.append(i)
k=max(1,int(660/(b[1]-b[0]))); w=(b[1]-b[0])*k
o=Image.new('RGB',(3*w+20,(b[3]-b[2])*k))
for j,i in enumerate(ims): o.paste(i.resize((w,(b[3]-b[2])*k),0),(j*(w+10),0))
o.save(out); print(o.size)
