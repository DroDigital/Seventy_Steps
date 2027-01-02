"""python3 -I kurdiag.py: the triangles of Kuranes' back whose colour stands out from what is about them, and what of the picture they show"""
import sys; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/tmp/claude-0/s/094454384426/scratchpad/work']
import numpy as np
from scipy.spatial import cKDTree
from view import pages_of, model
meta,blob,l=model('/home/user/Seventy_Steps/public/people/kuranes.s7m',0); img=pages_of(meta,blob,'base')[...,:3].astype(float); H=meta['height']
P,T,UV=l['pos'],l['tris'],l['uv']; h,w=img.shape[:2]
r=np.random.default_rng(1); b=r.dirichlet([1,1,1],24)
uv=np.einsum('kc,tcd->tkd',b,UV[T]); c=img[np.clip(((1-uv[...,1])*h).astype(int),0,h-1),np.clip((uv[...,0]*w).astype(int),0,w-1)].mean(1)
mid=P[T].mean(1); a=.5*np.linalg.norm(np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]),axis=1)
far,near=cKDTree(mid).query(mid,k=40); lum=c@[.299,.587,.114]
g=a[near]; med=np.array([np.median(v) for v in lum[near]])
back=(mid[:,2]<0)&(mid[:,1]/H>.12)&(mid[:,1]/H<.62)&(np.abs(mid[:,0])/H<.12)
odd=np.flatnonzero(back&(np.abs(lum-med)>28))
for t in odd[np.argsort(-a[odd])][:26]:
    e=np.linalg.norm(P[T[t]]-P[np.roll(T[t],1)],axis=1); s=np.ptp(UV[T[t]]*[w,h],axis=0)
    print('at %.3f %.3f'%(mid[t,0]/H,mid[t,1]/H),'area %.1f mm2'%(a[t]*1e6),'longest %.0f mm, thin %.1f mm'%(e.max()*1e3,2*a[t]/e.max()*1e3),'light %.0f about %.0f'%(lum[t],med[t]),'uv span %d x %d px'%tuple(s),'at px',np.round(UV[T[t]].mean(0)*[w,h]).astype(int), 'normal z %.2f'%l['nrm'][T[t]].mean(0)[2])
print(len(odd),'of',int(back.sum()))
