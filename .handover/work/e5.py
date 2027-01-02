# the leaves of the first body, each apart: grown over its own triangles from a seed, cut at its stem
import numpy as np, sys
sys.path.insert(0,'.')
import near, splat
from PIL import Image
S='../shots/'
P,T,UV,tex=near.body('elder_thing_a1')
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
mid=P[T].mean(1); r=np.hypot(mid[:,0],mid[:,2])
# weld
_,at=np.unique(np.round(P,5),axis=0,return_inverse=True); at=at.ravel()
t=at[T]
on=(np.abs(mid[:,0])>0.60)&(mid[:,1]>0.9)
tt=t[on]
n=at.max()+1
g=coo_matrix((np.ones(len(tt)*2,np.int8),(np.concatenate([tt[:,0],tt[:,1]]),np.concatenate([tt[:,1],tt[:,2]]))),shape=(n,n))
_,lab=connected_components(g,directed=False)
l=lab[tt[:,0]]; u,c=np.unique(l,return_counts=True)
o=np.argsort(-c)[:12]
for k in o: 
    q=mid[on][l==u[k]]; print(c[k], q.min(0).round(3), q.max(0).round(3))
