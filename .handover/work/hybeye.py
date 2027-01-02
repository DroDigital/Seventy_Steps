import sys; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, s7m
import innsmouth_hybrid as mod, tripo_paint as tp
from paint_surface import Surface
import wear
S='/tmp/claude-0/s/094454384426/scratchpad'
meta,blob=s7m.unpack(open(f'{S}/bare/innsmouth_hybrid.s7m','rb').read())
shift=np.asarray(getattr(mod,'SHIFT',(0,0,0)),float)
l=wear.level(meta,blob,0,shift)
surf=Surface(l,2048); body=mod.made()
for k in ('eyeL','eyeR'):
    a=np.array(mod.ANCHORS[k][1]); print(k,a)
    d=np.linalg.norm(surf.pos-a,axis=-1); near=surf.mask&(d<0.05)&(surf.nrm[...,2]>0)
    p=surf.pos[near]; c=body.colour(p); e=(c[:,0]<=c[:,2]+0.03)
    print('texels',near.sum())
    for r0,r1 in ((0,.005),(.005,.01),(.01,.015),(.015,.02),(.02,.025),(.025,.03),(.03,.04)):
        m=(np.linalg.norm(p-a,axis=1)>=r0)&(np.linalg.norm(p-a,axis=1)<r1); print(r0,r1,m.sum(),'eye share %.2f'%e[m].mean() if m.any() else '', c[m].mean(0).round(2) if m.any() else '')
    q=p[e]-a; print('extent of the eye about its anchor', np.percentile(q,3,axis=0).round(4), np.percentile(q,97,axis=0).round(4), 'mean', q.mean(0).round(4))
