import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/tmp/claude-0/s/094454384426/scratchpad/work']
import numpy as np
from view import pages_of, model
meta,blob,l=model('/tmp/claude-0/s/094454384426/scratchpad/work/try/ephraim_waite.s7m',0)
img=pages_of(meta,blob,'base')[...,:3].astype(np.float32); img=img/255 if img.max()>2 else img
P,T,UV=l['pos'],l['tris'],l['uv']; H,W=img.shape[:2]
b=np.array([[1/3,1/3,1/3],[.6,.2,.2],[.2,.6,.2],[.2,.2,.6]])
p=np.einsum('sk,tkc->tsc',b,P[T]).reshape(-1,3); u=np.einsum('sk,tkc->tsc',b,UV[T]).reshape(-1,2)
c=img[np.clip(((1-u[:,1])*H).astype(int),0,H-1),np.clip((u[:,0]*W).astype(int),0,W-1)]
lum=c@[.299,.587,.114]; red=(c[:,0]-c[:,2])/(c.mean(-1)+.05); y,z=p[:,1],p[:,2]
print('height',meta['height'],P[:,1].max())
def q(n,m): print(n,m.sum(),'luma',np.round(np.percentile(lum[m],[5,25,50,75,95]),2),'red',np.round(np.percentile(red[m],[5,25,50,75,95]),2))
top=P[:,1].max()
q('hair back',(y>top-.22)&(z<-0.02)); q('hair top',(y>top-.05)); q('face',(y<top-.11)&(y>top-.22)&(z>.07)&(np.abs(p[:,0])<.05))
q('coat',(y<1.2)&(y>.4)); q('hairline',(y>top-.09)&(y<top-.05)&(z>.05)&(np.abs(p[:,0])<.07))
m=(y>top-.24)&(red>.55); print('very red',m.sum(), 'z>0.03 share',(z[m]>.03).mean(), 'luma',np.round(np.percentile(lum[m],[5,50,95]),2)); m2=m&(z<0); print('  of it behind',m2.sum())
