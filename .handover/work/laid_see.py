"""python3 -I laid_see.py <out.png> <creature> [views] [box]: a creature's own `laid` body (its first source alone), unlit, before it is dressed"""
import sys, importlib
S='/tmp/claude-0/s/094454384426/scratchpad'; sys.path.insert(0,S+'/work')
import see, numpy as np
from PIL import Image
import wear_source, wear_sheet, wear_bodies
from types import SimpleNamespace
out, who = sys.argv[1:3]; views=(sys.argv[3] if len(sys.argv)>3 else 'front,q').split(','); box=[float(v) for v in sys.argv[4].split(',')] if len(sys.argv)>4 else None
mod=importlib.import_module(who); w=importlib.import_module(who+'_wear')
b=w.laid(mod, mod.skeleton()); print(type(b), [k for k in vars(b)][:12])
src=b.laid.all if hasattr(b.laid,'all') else (b.laid.sources if hasattr(b.laid,'sources') else b.laid)
s=list(src)[0]
tri=np.asarray(s.tri,float); P=tri.reshape(-1,3); T=np.arange(len(P)).reshape(-1,3); UV=np.asarray(s.UV,float).reshape(-1,3,2)
img=np.asarray(wear_sheet.original(s.sheet)); img=np.concatenate([img[...,:3],np.zeros((*img.shape[:2],1),np.uint8)],-1).astype(np.float32)
ims=[see.shot(P,T,UV,img,see.YAW[v] if v in see.YAW else float(v),box,760,None,mod.HEIGHT,False) for v in views]
W=Image.new('RGB',(sum(i.width+6 for i in ims),760)); x=0
for i in ims: W.paste(i,(x,0)); x+=i.width+6
W.save(out); print(out,W.size)
