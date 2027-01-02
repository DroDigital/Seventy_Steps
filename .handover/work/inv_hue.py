import sys, json, io; sys.path[:0]=['/home/user/Seventy_Steps/tools/people','/home/user/Seventy_Steps/tools/creatures']
import numpy as np, mend
from PIL import Image
from source import BUILD, Source
from wear_retouch import lab
cast=json.loads((mend.HERE/'sources.json').read_text())['cast']; cast={c['id']:c for c in cast} if isinstance(cast,list) else cast
b=Source(BUILD/f"{cast['investigator']['selected']}.glb"); p=mend.Page(b.P,b.T,b.UV,b.tex)
np.save('/tmp/claude-0/s/094454384426/scratchpad/work/inv_at.npy', p.at); np.save('/tmp/claude-0/s/094454384426/scratchpad/work/inv_way.npy', p.way); np.save('/tmp/claude-0/s/094454384426/scratchpad/work/inv_body.npy', p.body)
ok=lab(p.rgb[p.body]); at=p.at[p.body]; way=p.way[p.body]
yaw=np.degrees(np.arctan2(way[:,0],way[:,2]))
for name,lo,hi in (('hat',.955,1.0),('chest',.68,.80),('skirt',.25,.55),('trousers',.15,.24)):
    for a in range(-180,180,45):
        m=(at[:,1]>lo)&(at[:,1]<hi)&(yaw>=a)&(yaw<a+45)&(np.hypot(ok[:,1],ok[:,2])<0.05)
        if m.sum()<500: continue
        t=ok[m]; print('%-9s %4d  L %s  a/L %6.3f  b/L %s' % (name,a+22,np.percentile(t[:,0],[10,50,90]).round(2),np.median(t[:,1]/t[:,0]),np.percentile(t[:,2]/np.maximum(t[:,0],.05),[10,50,90]).round(3)))
img=np.concatenate([mend.drawn(b.P,b.T,b.UV,b.tex,y,620) for y in (0,45,90,180,270,315)],1); Image.fromarray(img).save('/tmp/claude-0/s/094454384426/scratchpad/shots/inv_round.png'); print(img.shape)
