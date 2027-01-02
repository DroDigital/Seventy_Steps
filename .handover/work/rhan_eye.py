import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, wear_source, rhan_tegoth_pieces as p, rhan_tegoth_rig as r
from wear_laid import original
s=original('rhan_head'); P=s.mid.astype(float)
for c,R in p.EYES:
    d=np.linalg.norm(P-np.asarray(c),axis=1)/R; here=(d>0.85)&(d<1.15)
    off=(P[here]-np.asarray(c)); q=off/np.linalg.norm(off,axis=1)[:,None]
    # least squares sphere on bright texels' places facing out
    N=s.N[here]; out=(N*q).sum(1)>0.97
    A=np.c_[2*P[here][out],np.ones(out.sum())]; b=(P[here][out]**2).sum(1); x=np.linalg.lstsq(A,b,rcond=None)[0]
    rad=np.sqrt(x[3]+(x[:3]**2).sum()); print(c,R,'->',x[:3].round(4),round(float(rad),4), out.sum(), np.percentile(np.abs(np.linalg.norm(P[here][out]-x[:3],axis=1)/rad-1),[50,90,99]).round(4))
print('K',r.HEAD_K, [p.head_place(np.asarray(c)[None])[0].round(3) for c,_ in p.EYES])
