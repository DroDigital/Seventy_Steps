"""oldgrain.py <id>...: on the page a body was built with (bare), connected charts of level 0 by shared uv corners: the grain of each, and how uneven within."""
import sys; S='/tmp/claude-0/s/094454384426/scratchpad'; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures',S+'/work']
import numpy as np, s7m, wear
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
for name in sys.argv[1:]:
    meta,blob=s7m.unpack(open(f'{S}/bare/{name}.s7m','rb').read())
    for k in (0,1):
        lv=wear.level(meta,blob,k,0.0); uv=lv['uv'].astype(float); T=np.asarray(lv['tris'],int); P=np.asarray(lv['pos'],float)
        _,w=np.unique(np.round(uv*16384).astype(int)@[1,100000],return_inverse=True); W=w.reshape(-1)[T]; n=W.max()+1
        _,c=connected_components(coo_matrix((np.ones(3*len(T)),(W.ravel(),W[:,[1,2,0]].ravel())),shape=(n,n)),False); c=np.unique(c[W[:,0]],return_inverse=True)[1]
        e,f=P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]; A=np.linalg.norm(np.cross(e,f),axis=1)/2; u=uv[T]; a,b=u[:,1]-u[:,0],u[:,2]-u[:,0]; U=np.abs(a[:,0]*b[:,1]-a[:,1]*b[:,0])/2
        g=np.sqrt(U/np.maximum(A,1e-12)); G=np.sqrt(np.bincount(c,U)/np.maximum(np.bincount(c,A),1e-12)); whole=np.sqrt(U.sum()/A.sum())
        r=g/G[c]; o=np.argsort(np.bincount(c,A))[::-1][:6]
        print(name,'level',k,'charts',c.max()+1,'whole',round(whole*1000,1),'| area with chart grain under .5/.7 of the whole:',[round(100*A[G[c]<v*whole].sum()/A.sum(),1) for v in (.5,.7)],'| within its chart under .5/.7:',[round(100*A[r<v].sum()/A.sum(),1) for v in (.5,.7)],'| largest charts',[(round(np.bincount(c,A)[i],2),round(G[i]/whole,2)) for i in o])
