# each piece of the new Elder Thing alone: its mesh, coloured by the nearest coloured point of its original
import sys, time, os
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures','.']
import bpy  # noqa
import numpy as np
from scipy.spatial import cKDTree
from PIL import Image
import elder_thing_pieces as e, near, splat
kinds=sys.argv[1:] or [k for k in e.PIECES.of if k!='cilia']
def sampled(P,T,R,many=260000):
    a=np.linalg.norm(np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]),axis=1); r=np.random.default_rng(1)
    k=r.choice(len(T),many,p=a/a.sum()); w=r.dirichlet(np.ones(3),many)[...,None]
    return (P[T[k]]*w).sum(1),(R[T[k]]*w).sum(1)
for k in kinds:
    t0=time.time(); p=e.PIECES.of[k]
    if p.made: P,T,R=e.PIECES.drawn(k); W,_=e.PIECES.whole(k); n=len(_)
    else: P,T=e.PIECES.whole(k); P=P*e.HIGH; R=P; n=len(T)
    q,raw=sampled(P,T,R)
    lo,hi=R.min(0)-.03,R.max(0)+.03
    cp,cc=near.of(p.source,lambda m:((m>lo)&(m<hi)).all(1),700000)
    d,i=cKDTree(cp).query(raw,workers=2)
    c=cc[i]
    print(k,'triangles',n,'size',np.ptp(P,0).round(3),'lo',P.min(0).round(3),'hi',P.max(0).round(3),f'off the original {np.percentile(d,50)*1000:.1f} / {np.percentile(d,98)*1000:.1f} mm; {time.time()-t0:.0f} s',flush=True)
    h=max(np.ptp(P,0))*1.05
    Image.fromarray(splat.row(*[splat.draw(q,c,v,480,w=440,k=h,dot=2) for v in ('front','back','left','top')])).save(f'../shots/e10_{k}.png')
