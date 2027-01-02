# the game's Nathaniel | what of him shows a texel that is not the coat's outside (red: the generator's lining or trousers; blue: laid anew)
import sys, json, os
sys.path[:0]=['/tmp/claude-0/s/094454384426/scratchpad/work','/home/user/Seventy_Steps/tools/people','/home/user/Seventy_Steps/tools/creatures']
import numpy as np
from PIL import Image
import see, mend, s7m
from source import BUILD, Source
S='/tmp/claude-0/s/094454384426/scratchpad'
path,out=sys.argv[1:3]
P,T,UV,img,marks,height=see.thing(path)
cast=json.loads(open('/home/user/Seventy_Steps/tools/people/sources.json').read())['cast']
cast={c['id']:c for c in cast} if isinstance(cast,list) else cast
b=Source(BUILD/f"{cast['nathaniel']['selected']}.glb")
p=mend.Page(b.P,b.T,b.UV,b.tex)
at,way=p.at,p.way
# the outermost at its height and angle
a=np.arctan2(at[...,0],at[...,2]); r=np.hypot(at[...,0],at[...,2])
ia=np.nan_to_num((a+np.pi)/(2*np.pi)*180).astype(int).clip(0,179); iy=np.nan_to_num(at[...,1]*200).astype(int).clip(0,200)
most=np.zeros((201,180)); np.maximum.at(most,(iy[p.on],ia[p.on]),r[p.on])
inner=p.on&(r<most[iy,ia]*0.93)
code=np.zeros((*p.on.shape,3),np.float32); code[p.on]=np.clip(p.rgb[p.on]*1.6,0,255); code[inner]=(255,0,0); code[~p.on]=(255,255,0)
c2=img.copy(); H,W=img.shape[:2]
code=np.asarray(Image.fromarray(code.astype(np.uint8)).resize((2048,2048),0),np.float32)
c2[:2048,:2048,:3]=code; c2[2048:,:,:3]=(0,0,255)
box=[float(q) for q in sys.argv[3].split(',')]
ims=[see.shot(P,T,UV,i,y,box,900,None,height,False) for y in (180,0) for i in (img,c2)]
o=Image.new('RGB',(sum(i.width+4 for i in ims),900)); x=0
for i in ims: o.paste(i,(x,0)); x+=i.width+4
o.save(out); print(o.size)
