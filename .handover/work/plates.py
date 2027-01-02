import sys; S='/tmp/claude-0/s/094454384426/scratchpad'; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures',S+'/work']
import numpy as np
from PIL import Image
import wear_retouch as R
from wear_sheet import original
p=R.Picture('gug', original('gug')); v=p.plain(0.012); np.save(S+'/work/plain_gug.npy',v.astype(np.float16))
q,n=p.at; print([np.percentile(v[p.laid],k).round(2) for k in (1,2,5,10,25,50,75)])
for c in ([10.9,1426],[108.8,1957],[512.7,480],[268,1346],[1463.5,115.7]):
    x,y=map(int,c); print(c,'plain',v[y,x].round(2),[v[max(y-d,0):y+d,max(x-d,0):x+d].min().round(2) for d in (4,10)])
a=np.clip(p.rgb()*1.9,0,255).astype(np.uint8); m=np.clip((0.55-v)/0.3,0,1)[...,None]; b=(a*(1-.7*m)+np.array([255,0,0])*.7*m).astype(np.uint8)
Image.fromarray(np.concatenate([a[900:1700,0:1100],b[900:1700,0:1100]],1)).save(S+'/shots/plates.png')
