import sys
T='/home/user/Seventy_Steps/tools/creatures'; W='/tmp/claude-0/s/094454384426/scratchpad/work'
sys.path[:0]=[T, T+'/creatures', W]
import bpy, numpy as np
from PIL import Image
import splat, high_priest_eldritch_body as hill, high_priest_eldritch_wear as w
from wear_sheet import original
P,F=hill.skin()
s=w.skin(); tex=original(hill.WORK)
r=np.random.default_rng(1); c=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); a=np.linalg.norm(c,axis=1); n=c/np.maximum(a,1e-12)[:,None]
t=r.choice(len(F),140000,p=a/a.sum()); b=r.dirichlet([1,1,1],len(t)); Q=np.einsum('nk,nkd->nd',b,P[F[t]]); N=n[t]
far,isl,uv,run,per=s.asked(Q,N)
print('far', np.percentile(far,[50,90,99]))
C=tex[np.clip(((1-uv[:,1])*2048).astype(int),0,2047),np.clip((uv[:,0]*2048).astype(int),0,2047)]
Image.fromarray(splat.row(*[splat.draw(Q,C,v,420,N=N,dot=2) for v in ('front','back','left','right')])).save(sys.argv[1])
