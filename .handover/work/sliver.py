import sys
S='/tmp/claude-0/s/094454384426/scratchpad'; sys.path[:0]=[S+'/work','/home/user/Seventy_Steps/tools/creatures']
import numpy as np
from see import thing
P,T,UV,img,marks,h=thing('kn_yan_dweller'); T=T.astype(int); H,W=img.shape[:2]
r=np.random.default_rng(1).random((24,2)); s=np.sqrt(r[:,0]); w=np.stack([1-s,s*(1-r[:,1]),s*r[:,1]],1)
q=np.einsum('kc,tcd->tkd',w,UV); c=img[np.clip(((1-q[...,1])*H).astype(int),0,H-1),np.clip((q[...,0]*W).astype(int),0,W-1)][...,:3]
m=P[T].mean(1); 
near=(np.abs(m[:,0]/h+0.05)<0.05)&(np.abs(m[:,1]/h-0.71)<0.06)&(m[:,2]>0)
red=(c[...,0]>c[...,2]+30).mean(1)
for i in np.flatnonzero(near&(red>0.3)): print(i, 'mid',np.round(m[i],3),'corners',np.round(P[T[i]],3).tolist(),'uv px',np.round(UV[i]*[W,H]).astype(int).tolist(),'red',round(float(red[i]),2), 'mean',c[i].mean(0).astype(int).tolist())
