import sys, json
sys.path[:0]=['/home/user/Seventy_Steps/tools/people','/home/user/Seventy_Steps/tools/creatures']
import numpy as np
from PIL import Image
import mend
from wear_retouch import lab
from source import BUILD, Source
cast=json.loads(open('/home/user/Seventy_Steps/tools/people/sources.json').read())['cast']
cast={c['id']:c for c in cast} if isinstance(cast,list) else cast
b=Source(BUILD/f"{cast['carter']['selected']}.glb")
p=mend.Page(b.P,b.T,b.UV,b.tex)
ok=lab(p.rgb.reshape(-1,3)).reshape(p.rgb.shape)
y=p.at[...,1]; x=p.at[...,0]; z=p.at[...,2]
s=p.body&(y>.80)
L,a,bb=ok[...,0],ok[...,1],ok[...,2]
st=np.hypot(a,bb); hue=np.degrees(np.arctan2(bb,a))
pur=s&(st>.012)&((hue<25)|(hue>330)|(hue<-10))&(L<.5)
hue2=np.where(hue<-180,hue+360,hue)
for lo,hi in ((-90,-45),(-45,-20),(-20,0),(0,20),(20,40),(40,70),(70,110)):
    m=s&(st>.012)&(hue>=lo)&(hue<hi)&(L<.45)
    if m.sum(): print((lo,hi),m.sum(),'y',np.percentile(y[m],[5,50,95]).round(3),'z',np.percentile(z[m],[5,50,95]).round(3),'L',np.percentile(L[m],[5,50,95]).round(2),'rgb',np.median(p.rgb[m],0),'st/L',np.median(st[m]/L[m]).round(3))
