"""where the wamp's pared trunk lies far from what is kept of the original (its closed stumps): clusters, their places and sizes"""
import sys
R='/home/user/Seventy_Steps/tools/creatures'
sys.path[:0]=[R,R+'/creatures']
import numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
import wamp_body as w, wamp_wear as wear, wamp_legs as legs
t=wear.trunk()
P,Q=w.pared(); S=w.sling(P)
T=np.concatenate([Q[:,[0,1,2]],Q[:,[0,2,3]]])
from tripo import _closest
tree=cKDTree(t.mid)
d,i=tree.query(S,k=8,workers=-1)
near=np.full(len(S),np.inf)
for j in range(8):
    c=_closest(S,t.tri[i[:,j]].astype(float)); near=np.minimum(near,np.linalg.norm(np.einsum('nk,nkd->nd',c,t.tri[i[:,j]].astype(float))-S,axis=1))
bare=near>0.004
print('points',len(S),'bare',bare.sum(), 'height', S[:,1].max())
e=np.concatenate([Q[:,[0,1]],Q[:,[1,2]],Q[:,[2,3]],Q[:,[3,0]]]); e=e[bare[e].all(1)]
n,l=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(len(S),)*2),directed=False)
for k in np.unique(l[bare]):
    on=(l==k)&bare
    if on.sum()<40: continue
    r=w.raw(P[on]); print(on.sum(),'slung',S[on].mean(0).round(3),'size',np.ptp(S[on],0).round(3),'far',near[on].max().round(3),'raw z',r[:,2].min().round(3),r[:,2].max().round(3),'raw y',r[:,1].min().round(3),r[:,1].max().round(3))
for s in legs.SIDES: print(s, np.round(legs.joints(s)[0],3))
