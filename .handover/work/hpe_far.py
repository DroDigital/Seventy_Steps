import sys
T='/home/user/Seventy_Steps/tools/creatures'; W='/tmp/claude-0/s/094454384426/scratchpad/work'
sys.path[:0]=[T, T+'/creatures', W]
import bpy, numpy as np
from PIL import Image
from scipy.spatial import cKDTree
import splat, high_priest_eldritch_body as hill, high_priest_eldritch_wear as w
from wear_bodies import whole
import time; t0=time.time(); P,F=hill.skin(); print("skin",time.time()-t0,flush=True); hide=hill.hide(); known=cKDTree(hide.P[np.unique(hide.T)])
r=np.random.default_rng(1); a=np.linalg.norm(np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]),axis=1)
t=r.choice(len(F),160000,p=a/a.sum()); s=r.dirichlet([1,1,1],len(t)); Q=np.einsum('nk,nkd->nd',s,P[F[t]])
n=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); n/=np.linalg.norm(n,axis=1,keepdims=True); N=n[t]
raw=w._raw(Q); d=known.query(raw,workers=-1)[0]
col=np.zeros((len(Q),3),np.uint8)
g=np.clip(1-d/0.2,0,1); col[:,1]=(g*255).astype(np.uint8); col[d>0.035]=np.stack([255*np.ones(len(Q)),(np.clip(1-d/0.2,0,1)*255),0*d],1)[d>0.035]
C=hide.colour(raw); C=(np.clip(C,0,1)*255).astype(np.uint8) if C.max()<=1.01 else C.astype(np.uint8)
print('far', np.percentile(d,[50,75,90,95,99]), (d>0.035).mean())
top=splat.row(*[splat.draw(Q,col,v,300,N=N,dot=2) for v in ('front','back','left','right')])
bot=splat.row(*[splat.draw(Q,C,v,300,N=N,dot=2) for v in ('front','back','left','right')])
Image.fromarray(np.concatenate([top,bot])).save(sys.argv[1])
