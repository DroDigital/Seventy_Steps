"""The whole laid body in its originals' colours: e20.py <out.png> [level]"""
import sys, time
import numpy as np
R='/home/user/Seventy_Steps/tools/creatures'
sys.path[:0]=[R,R+'/creatures','.']
import bpy, splat
from PIL import Image
import elder_thing_whole as whole
import elder_thing_parts as parts
import elder_thing_paint as painter
from scipy.spatial import cKDTree
t0=time.time()
out=sys.argv[1]; lv=sys.argv[2] if len(sys.argv)>2 else 'full'
Ps,Cs=[],[]
rng=np.random.default_rng(0)
only=sys.argv[3].split(',') if len(sys.argv)>3 else None
def spread(P,T,n):
    a=np.linalg.norm(np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]),axis=1)
    if a.sum()==0: return np.zeros((0,3)),np.zeros((0,3))
    w=rng.choice(len(T),n,p=a/a.sum()); s=rng.dirichlet(np.ones(3),n)
    nrm=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])[w]
    return np.einsum('nk,nkd->nd',s,P[T[w]]), nrm/np.maximum(np.linalg.norm(nrm,axis=1,keepdims=True),1e-12)
Ns=[]
for s in whole.SHELLS:
    if only and s.kind not in only: continue
    P,T=(whole.PIECES.whole(s.kind) if lv=='full' else whole.PIECES.mesh(s.kind,int(lv)))
    L=s.place(np.asarray(P)); T=np.asarray(T)
    area=np.linalg.norm(np.cross(L[T[:,1]]-L[T[:,0]],L[T[:,2]]-L[T[:,0]]),axis=1).sum()/2
    n=int(min(400000,max(3000,area*420000)))
    p,nn=spread(L,T,n)
    c=painter._cilia(p) if s.kind=='cilia' else whole.colour(s,p)
    Ps.append(p); Cs.append(c); Ns.append(nn)
P=np.concatenate(Ps); C=np.clip(np.concatenate(Cs)*255,0,255).astype(np.uint8); N=np.concatenate(Ns)
np.savez('/tmp/claude-0/s/094454384426/scratchpad/work/e20.npz',P=P,C=C,N=N)
print(len(P),P.min(0).round(3),P.max(0).round(3),f'{time.time()-t0:.0f} s')
v=[splat.draw(P,C,view,900,w=860,mid=(0,1.2) if view!='top' else (0,0),k=2.6,dot=2) for view in ('front','three','left','back')]
Image.fromarray(np.concatenate([splat.row(*v[:2]),splat.row(*v[2:])])).save(out)
