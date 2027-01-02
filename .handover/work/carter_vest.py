import sys,json; R='/home/user/Seventy_Steps/tools/'
sys.path[:0]=[R+'people',R+'creatures',R+'player/body']
import wear_source, numpy as np, mend
from PIL import Image
from source import BUILD, Source
from wear_retouch import lab
cast=json.load(open(R+'people/sources.json'))['cast']; cast={c['id']:c for c in cast} if isinstance(cast,list) else cast
b=Source(BUILD/f"{cast['carter']['selected']}.glb"); p=mend.Page(b.P,b.T,b.UV,b.tex); was=p.rgb.copy()
y=p.at[...,1]; v=p.body&(y>.66)&(y<.72)&(abs(p.at[...,0])<.03)&(p.at[...,2]>0); ok=lab(was[v]); print('vest Oklab',np.median(ok,0).round(3),'tint',np.median(ok[:,1:]/ok[:,:1],0).round(3),'rgb',np.median(was[v],0))
mend.combed(p); print('changed',(np.abs(p.rgb-was).max(-1)>1)[p.body].mean().round(4)); print('vest now',np.median(p.rgb[v],0))
rows=[np.hstack([mend.drawn(b.P,b.T,b.UV,t,a,600,0.3,1.0) for a in (0,40,-40,180)]) for t in (was,p.rgb)]
Image.fromarray(np.clip(np.hstack(rows),0,255).astype(np.uint8)).save(sys.argv[1])
