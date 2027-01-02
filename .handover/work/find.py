"""python3 -I find.py <asset | path.s7m | mend:piece> <y0,y1> <python test of r,g,b (0..255), x,y,z (metres on the model), nx,ny,nz (the way it faces)> [skin]
Where on the body the texels are that answer to the test: for its left (+x) and its right (-x) apart their middle and spread, their median colour, and the ball that
fits them best (its middle and radius: an eyeball's). Works on $S/worn/<asset>.s7m as it is dressed now; its eye anchors are listed last."""
import sys
sys.path[:0]=['/tmp/claude-0/s/094454384426/scratchpad/work','/home/user/Seventy_Steps/tools/creatures']
import numpy as np
from see import thing
name,ys,test=sys.argv[1:4]; y0,y1=map(float,ys.split(','))
P,T,UV,img,marks,height=thing(name+(':'+sys.argv[4] if len(sys.argv)>4 else '')); H,W=img.shape[:2]
rng=np.random.default_rng(1); fn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); A=np.linalg.norm(fn,axis=1); fn/=np.maximum(A[:,None],1e-12)
m=P[T].mean(1)[:,1]; near=(m>y0)&(m<y1); T,UV,A,fn=T[near],UV[near],A[near],fn[near]
who=rng.choice(len(T),400000,p=A/A.sum()); b=rng.dirichlet(np.ones(3),400000)
p=np.einsum('nk,nkd->nd',b,P[T[who]]); q=np.einsum('nk,nkd->nd',b,UV[who])
c=img[np.clip(((1-q[:,1])*H).astype(int),0,H-1),np.clip((q[:,0]*W).astype(int),0,W-1)][:,:3]
r,g,bl=c.T; x,y,z=p.T; nx,ny,nz=fn[who].T; ok=eval(test,{'np':np,'abs':np.abs},dict(r=r,g=g,b=bl,x=x,y=y,z=z,nx=nx,ny=ny,nz=nz))
print('height',round(float(height),3))
for side,s in (('left (+x)',x>0),('right (-x)',x<=0)):
    m=ok&s
    if m.sum()>8:
        v=p[m]; S4=np.linalg.lstsq(np.concatenate([2*v,np.ones((len(v),1))],1),(v**2).sum(1),rcond=None)[0]; rad=np.sqrt(max(S4[3]+(S4[:3]**2).sum(),0))
        print(side,int(m.sum()),'middle',np.round(np.median(v,0),4),'spread',np.round(np.percentile(v,90,axis=0)-np.percentile(v,10,axis=0),4),'colour',np.round(np.median(c[m],0)),'ball',np.round(S4[:3],4),'radius',round(float(rad),4))
print('anchors',{a['name']:a['at'] for a in marks})
