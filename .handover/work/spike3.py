import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, wear_source, wear_retouch as w, wear_sheet
import shub_niggurath_pieces as pieces, shub_niggurath_whole as whole
from wear_laid import laid_by, original
src=original(pieces.FROM['rope'])
p=w.Picture('shub_niggurath_rope',np.asarray(wear_sheet.original('shub_niggurath_rope'))[...,:3]); q=p.at[0]; H,W=p.L.shape
T=np.array([(-11.63,7.14,6.15),(-11.53,7.23,6.13),(-11.69,7.35,6.17),(-11.43,7.05,6.04),(-11.37,6.76,5.86),(-11.07,6.56,5.64)]); N=np.tile([0.4,-.3,.85],(len(T),1)); N/=np.linalg.norm(N[0])
for k,(_,kind,place,_2) in enumerate(whole.laid()):
    if kind!='rope': continue
    c=laid_by(src,lambda p,place=place: place(pieces._faced('rope',p)))
    for sgn in (1,-1):
        far,isl,at,mp,per=c.asked(T,N*sgn)[:5]
        if far.min()<.6:
            x=(at[:,0]%1*W).astype(int).clip(0,W-1); y=((1-at[:,1]%1)*H).astype(int).clip(0,H-1)
            for i in range(len(T)): print(k,sgn,'far',far[i].round(2),'isl',isl[i],'uv',at[i].round(3),'q',q[y[i],x[i]].round(3),'L',p.L[y[i],x[i]].round(2))
